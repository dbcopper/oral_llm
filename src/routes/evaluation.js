const express = require('express');
const multer = require('multer');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 配置文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/audio/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + '.wav');
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 限制10MB
  },
  fileFilter: function (req, file, cb) {
    // 只允许音频文件
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传音频文件'), false);
    }
  }
});

// 发音评估接口
router.post('/pronunciation', authenticateToken, upload.single('audio'), async (req, res) => {
  try {
    const { target_text, lesson_id } = req.body;
    const userId = req.user.userId;
    
    if (!req.file || !target_text) {
      return res.status(400).json({
        error: '参数错误',
        message: '音频文件和目标文本是必需的'
      });
    }

    const audioUrl = req.file.path;
    
    // 模拟发音评估（实际项目中会接入真实的ASR和评分服务）
    const evaluationResult = await mockPronunciationEvaluation(target_text, audioUrl);
    
    // 保存评估结果到数据库
    const db = getDatabase();
    
    db.run(
      'INSERT INTO evaluations (user_id, lesson_id, target_text, user_audio_url, user_transcript, score, error_words, feedback) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        userId,
        lesson_id || null,
        target_text,
        audioUrl,
        evaluationResult.transcript,
        evaluationResult.score,
        JSON.stringify(evaluationResult.errorWords),
        evaluationResult.feedback
      ],
      function(err) {
        if (err) {
          console.error('保存评估结果失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '保存评估结果失败'
          });
        }

        // 如果有错误单词，保存到错词本
        if (evaluationResult.errorWords && evaluationResult.errorWords.length > 0) {
          evaluationResult.errorWords.forEach(word => {
            db.run(
              'INSERT OR REPLACE INTO vocabulary_errors (user_id, word, correct_pronunciation, user_pronunciation, error_count, last_error_at) VALUES (?, ?, ?, ?, COALESCE((SELECT error_count + 1 FROM vocabulary_errors WHERE user_id = ? AND word = ?), 1), CURRENT_TIMESTAMP)',
              [userId, word, word, word, userId, word]
            );
          });
        }

        res.json({
          message: '发音评估完成',
          evaluation: {
            id: this.lastID,
            score: evaluationResult.score,
            transcript: evaluationResult.transcript,
            error_words: evaluationResult.errorWords,
            feedback: evaluationResult.feedback,
            target_text: target_text
          }
        });
      }
    );
  } catch (error) {
    console.error('发音评估错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '发音评估失败，请稍后再试'
    });
  }
});

// 获取用户的评估历史
router.get('/history', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const db = getDatabase();
    
    // 获取总数
    db.get(
      'SELECT COUNT(*) as total FROM evaluations WHERE user_id = ?',
      [userId],
      (err, countResult) => {
        if (err) {
          console.error('获取评估总数失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取评估历史失败'
          });
        }

        const total = countResult.total;
        
        // 获取评估列表
        db.all(
          'SELECT * FROM evaluations WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
          [userId, parseInt(limit), offset],
          (err, evaluations) => {
            if (err) {
              console.error('获取评估列表失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取评估历史失败'
              });
            }

            res.json({
              evaluations: evaluations || [],
              pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('获取评估历史错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取评估历史失败'
    });
  }
});

// 获取错词本
router.get('/vocabulary-errors', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const db = getDatabase();
    
    db.all(
      'SELECT * FROM vocabulary_errors WHERE user_id = ? ORDER BY error_count DESC, last_error_at DESC',
      [userId],
      (err, errors) => {
        if (err) {
          console.error('获取错词本失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取错词本失败'
          });
        }

        res.json({
          vocabulary_errors: errors || []
        });
      }
    );
  } catch (error) {
    console.error('获取错词本错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取错词本失败'
    });
  }
});

// 模拟发音评估函数
async function mockPronunciationEvaluation(targetText, audioUrl) {
  // 模拟处理延迟
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 模拟识别结果
  const mockTranscripts = [
    targetText,
    targetText.replace(/[aeiou]/g, 'a'), // 模拟发音错误
    targetText.toLowerCase(),
    targetText.split(' ').slice(0, -1).join(' ') // 模拟漏词
  ];
  
  const transcript = mockTranscripts[Math.floor(Math.random() * mockTranscripts.length)];
  
  // 计算分数（基于相似度）
  const similarity = calculateSimilarity(targetText.toLowerCase(), transcript.toLowerCase());
  const score = Math.max(0, Math.min(100, similarity * 100));
  
  // 识别错误单词
  const errorWords = [];
  const targetWords = targetText.toLowerCase().split(' ');
  const transcriptWords = transcript.toLowerCase().split(' ');
  
  targetWords.forEach((word, index) => {
    if (index >= transcriptWords.length || word !== transcriptWords[index]) {
      errorWords.push(word);
    }
  });
  
  // 生成反馈
  let feedback = '';
  if (score >= 90) {
    feedback = '发音非常准确，继续保持！';
  } else if (score >= 80) {
    feedback = '发音良好，注意一些细节的改进。';
  } else if (score >= 70) {
    feedback = '发音基本正确，需要多加练习。';
  } else {
    feedback = '发音需要改进，建议重复练习目标句子。';
  }
  
  return {
    transcript,
    score: Math.round(score),
    errorWords,
    feedback
  };
}

// 计算文本相似度
function calculateSimilarity(text1, text2) {
  const words1 = text1.split(' ');
  const words2 = text2.split(' ');
  
  let matches = 0;
  words1.forEach(word => {
    if (words2.includes(word)) {
      matches++;
    }
  });
  
  return matches / Math.max(words1.length, words2.length);
}

module.exports = router; 
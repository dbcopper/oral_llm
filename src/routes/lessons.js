const express = require('express');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 获取课程列表
router.get('/', authenticateToken, (req, res) => {
  try {
    const { difficulty, category, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const db = getDatabase();
    
    let whereClause = 'WHERE 1=1';
    let params = [];
    
    if (difficulty) {
      whereClause += ' AND difficulty = ?';
      params.push(difficulty);
    }
    
    if (category) {
      whereClause += ' AND category = ?';
      params.push(category);
    }
    
    // 获取总数
    db.get(
      `SELECT COUNT(*) as total FROM lessons ${whereClause}`,
      params,
      (err, countResult) => {
        if (err) {
          console.error('获取课程总数失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取课程列表失败'
          });
        }

        const total = countResult.total;
        
        // 获取课程列表
        db.all(
          `SELECT * FROM lessons ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
          [...params, parseInt(limit), offset],
          (err, lessons) => {
            if (err) {
              console.error('获取课程列表失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取课程列表失败'
              });
            }

            res.json({
              lessons: lessons || [],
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
    console.error('获取课程列表错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取课程列表失败'
    });
  }
});

// 获取课程详情
router.get('/:lessonId', authenticateToken, (req, res) => {
  try {
    const { lessonId } = req.params;
    const db = getDatabase();
    
    db.get(
      'SELECT * FROM lessons WHERE id = ?',
      [lessonId],
      (err, lesson) => {
        if (err) {
          console.error('获取课程详情失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取课程详情失败'
          });
        }

        if (!lesson) {
          return res.status(404).json({
            error: '课程不存在',
            message: '找不到指定的课程'
          });
        }

        res.json({
          lesson
        });
      }
    );
  } catch (error) {
    console.error('获取课程详情错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取课程详情失败'
    });
  }
});

// 获取课程分类
router.get('/categories/all', authenticateToken, (req, res) => {
  try {
    const db = getDatabase();
    
    db.all(
      'SELECT DISTINCT category FROM lessons WHERE category IS NOT NULL ORDER BY category',
      [],
      (err, categories) => {
        if (err) {
          console.error('获取课程分类失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取课程分类失败'
          });
        }

        res.json({
          categories: categories.map(c => c.category)
        });
      }
    );
  } catch (error) {
    console.error('获取课程分类错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取课程分类失败'
    });
  }
});

// 获取难度级别
router.get('/difficulties/all', authenticateToken, (req, res) => {
  try {
    const db = getDatabase();
    
    db.all(
      'SELECT DISTINCT difficulty FROM lessons WHERE difficulty IS NOT NULL ORDER BY difficulty',
      [],
      (err, difficulties) => {
        if (err) {
          console.error('获取难度级别失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取难度级别失败'
          });
        }

        res.json({
          difficulties: difficulties.map(d => d.difficulty)
        });
      }
    );
  } catch (error) {
    console.error('获取难度级别错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取难度级别失败'
    });
  }
});

// 获取推荐课程
router.get('/recommendations', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 5 } = req.query;
    const db = getDatabase();
    
    // 基于用户的学习历史和错词本推荐课程
    db.all(
      `SELECT l.*, 
              COUNT(e.id) as practice_count,
              AVG(e.score) as avg_score
       FROM lessons l
       LEFT JOIN evaluations e ON l.id = e.lesson_id AND e.user_id = ?
       GROUP BY l.id
       ORDER BY practice_count ASC, avg_score ASC, l.created_at DESC
       LIMIT ?`,
      [userId, parseInt(limit)],
      (err, lessons) => {
        if (err) {
          console.error('获取推荐课程失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取推荐课程失败'
          });
        }

        res.json({
          lessons: lessons || []
        });
      }
    );
  } catch (error) {
    console.error('获取推荐课程错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取推荐课程失败'
    });
  }
});

// 获取今日任务
router.get('/today-tasks', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const db = getDatabase();
    
    // 获取用户今天的学习记录
    const today = new Date().toISOString().split('T')[0];
    
    db.get(
      'SELECT COUNT(*) as completed_lessons FROM evaluations WHERE user_id = ? AND DATE(created_at) = ?',
      [userId, today],
      (err, result) => {
        if (err) {
          console.error('获取今日任务失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取今日任务失败'
          });
        }

        const completedLessons = result.completed_lessons;
        const dailyGoal = 3; // 每日目标：完成3个课程
        
        // 获取推荐的今日课程
        db.all(
          'SELECT * FROM lessons ORDER BY RANDOM() LIMIT ?',
          [Math.max(1, dailyGoal - completedLessons)],
          (err, recommendedLessons) => {
            if (err) {
              console.error('获取推荐课程失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取今日任务失败'
              });
            }

            res.json({
              today_tasks: {
                completed: completedLessons,
                goal: dailyGoal,
                remaining: Math.max(0, dailyGoal - completedLessons),
                progress: Math.min(100, (completedLessons / dailyGoal) * 100)
              },
              recommended_lessons: recommendedLessons || []
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('获取今日任务错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取今日任务失败'
    });
  }
});

// 上报课程进度
router.post('/:lessonId/progress', authenticateToken, (req, res) => {
  try {
    const { lessonId } = req.params;
    const { score, completed } = req.body;
    const userId = req.user.userId;
    const db = getDatabase();
    
    if (completed === undefined) {
      return res.status(400).json({
        error: '参数错误',
        message: '完成状态是必需的'
      });
    }

    // 这里可以添加更复杂的进度跟踪逻辑
    // 比如记录学习时长、完成次数等
    
    res.json({
      message: '进度上报成功',
      lesson_id: lessonId,
      progress: {
        completed,
        score: score || null,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('上报课程进度错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '上报进度失败'
    });
  }
});

module.exports = router; 
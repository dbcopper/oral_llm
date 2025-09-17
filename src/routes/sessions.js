const express = require('express');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 创建新会话
router.post('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const db = getDatabase();
    
    // 生成WebSocket URL
    const wsUrl = `ws://localhost:3000/ws/${userId}/${Date.now()}`;
    
    // 创建新会话
    db.run(
      'INSERT INTO sessions (user_id, ws_url, status) VALUES (?, ?, ?)',
      [userId, wsUrl, 'active'],
      function(err) {
        if (err) {
          console.error('创建会话失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '创建会话失败，请稍后再试'
          });
        }

        const sessionId = this.lastID;
        
        res.status(201).json({
          message: '会话创建成功',
          session: {
            id: sessionId,
            ws_url: wsUrl,
            status: 'active',
            start_time: new Date().toISOString()
          }
        });
      }
    );
  } catch (error) {
    console.error('创建会话错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '创建会话失败，请稍后再试'
    });
  }
});

// 获取用户的所有会话
router.get('/', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const db = getDatabase();
    
    db.all(
      'SELECT * FROM sessions WHERE user_id = ? ORDER BY created_at DESC',
      [userId],
      (err, sessions) => {
        if (err) {
          console.error('获取会话列表失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取会话列表失败'
          });
        }

        res.json({
          sessions: sessions || []
        });
      }
    );
  } catch (error) {
    console.error('获取会话列表错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取会话列表失败'
    });
  }
});

// 获取特定会话详情
router.get('/:sessionId', authenticateToken, (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.userId;
    const db = getDatabase();
    
    db.get(
      'SELECT * FROM sessions WHERE id = ? AND user_id = ?',
      [sessionId, userId],
      (err, session) => {
        if (err) {
          console.error('获取会话详情失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取会话详情失败'
          });
        }

        if (!session) {
          return res.status(404).json({
            error: '会话不存在',
            message: '找不到指定的会话'
          });
        }

        // 获取会话中的语音记录
        db.all(
          'SELECT * FROM utterances WHERE session_id = ? ORDER BY timestamp ASC',
          [sessionId],
          (err, utterances) => {
            if (err) {
              console.error('获取语音记录失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取语音记录失败'
              });
            }

            res.json({
              session: {
                ...session,
                utterances: utterances || []
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('获取会话详情错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取会话详情失败'
    });
  }
});

// 结束会话
router.put('/:sessionId/end', authenticateToken, (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.userId;
    const db = getDatabase();
    
    // 计算会话时长
    db.get(
      'SELECT start_time FROM sessions WHERE id = ? AND user_id = ?',
      [sessionId, userId],
      (err, session) => {
        if (err) {
          console.error('获取会话信息失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '结束会话失败'
          });
        }

        if (!session) {
          return res.status(404).json({
            error: '会话不存在',
            message: '找不到指定的会话'
          });
        }

        const startTime = new Date(session.start_time);
        const endTime = new Date();
        const durationMinutes = Math.ceil((endTime - startTime) / (1000 * 60));

        // 更新会话状态和结束时间
        db.run(
          'UPDATE sessions SET status = ?, end_time = ?, duration_minutes = ? WHERE id = ?',
          ['ended', endTime.toISOString(), durationMinutes, sessionId],
          function(err) {
            if (err) {
              console.error('更新会话失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '结束会话失败'
              });
            }

            // 更新用户学习时长
            db.run(
              'UPDATE users SET learning_time = learning_time + ? WHERE id = ?',
              [durationMinutes, userId],
              (err) => {
                if (err) {
                  console.error('更新学习时长失败:', err);
                }
              }
            );

            res.json({
              message: '会话已结束',
              session: {
                id: sessionId,
                status: 'ended',
                end_time: endTime.toISOString(),
                duration_minutes: durationMinutes
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('结束会话错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '结束会话失败'
    });
  }
});

// 删除会话
router.delete('/:sessionId', authenticateToken, (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.userId;
    const db = getDatabase();
    
    // 删除会话相关的语音记录
    db.run(
      'DELETE FROM utterances WHERE session_id = ?',
      [sessionId],
      (err) => {
        if (err) {
          console.error('删除语音记录失败:', err);
        }
      }
    );

    // 删除会话
    db.run(
      'DELETE FROM sessions WHERE id = ? AND user_id = ?',
      [sessionId, userId],
      function(err) {
        if (err) {
          console.error('删除会话失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '删除会话失败'
          });
        }

        if (this.changes === 0) {
          return res.status(404).json({
            error: '会话不存在',
            message: '找不到指定的会话'
          });
        }

        res.json({
          message: '会话删除成功'
        });
      }
    );
  } catch (error) {
    console.error('删除会话错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '删除会话失败'
    });
  }
});

module.exports = router; 
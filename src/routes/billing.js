const express = require('express');
const { getDatabase } = require('../database/init');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// 获取用户余额（剩余分钟数）
router.get('/balance', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const db = getDatabase();
    
    // 获取用户的学习时长和消费记录
    db.get(
      'SELECT learning_time FROM users WHERE id = ?',
      [userId],
      (err, user) => {
        if (err) {
          console.error('获取用户信息失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取余额失败'
          });
        }

        // 获取最近的消费记录
        db.get(
          'SELECT remaining_minutes FROM consumptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
          [userId],
          (err, consumption) => {
            if (err) {
              console.error('获取消费记录失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取余额失败'
              });
            }

            const remainingMinutes = consumption ? consumption.remaining_minutes : 100; // 默认100分钟
            
            res.json({
              balance: {
                remaining_minutes: remainingMinutes,
                learning_time: user.learning_time || 0,
                total_consumed: Math.max(0, 100 - remainingMinutes) // 假设初始100分钟
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('获取余额错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取余额失败'
    });
  }
});

// 消费分钟数（会话结束后调用）
router.post('/consume', authenticateToken, (req, res) => {
  try {
    const { session_id, minutes_consumed } = req.body;
    const userId = req.user.userId;
    
    if (!minutes_consumed || minutes_consumed <= 0) {
      return res.status(400).json({
        error: '参数错误',
        message: '消费分钟数必须大于0'
      });
    }

    const db = getDatabase();
    
    // 获取当前余额
    db.get(
      'SELECT remaining_minutes FROM consumptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1',
      [userId],
      (err, consumption) => {
        if (err) {
          console.error('获取消费记录失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '消费失败'
          });
        }

        const currentBalance = consumption ? consumption.remaining_minutes : 100;
        
        if (currentBalance < minutes_consumed) {
          return res.status(400).json({
            error: '余额不足',
            message: `余额不足，当前余额: ${currentBalance}分钟，需要: ${minutes_consumed}分钟`
          });
        }

        const newBalance = currentBalance - minutes_consumed;
        
        // 记录消费
        db.run(
          'INSERT INTO consumptions (user_id, session_id, minutes_consumed, remaining_minutes) VALUES (?, ?, ?, ?)',
          [userId, session_id, minutes_consumed, newBalance],
          function(err) {
            if (err) {
              console.error('记录消费失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '消费失败'
              });
            }

            res.json({
              message: '消费成功',
              consumption: {
                id: this.lastID,
                minutes_consumed: minutes_consumed,
                remaining_minutes: newBalance,
                timestamp: new Date().toISOString()
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('消费错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '消费失败'
    });
  }
});

// 获取消费记录
router.get('/consumptions', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    const db = getDatabase();
    
    // 获取总数
    db.get(
      'SELECT COUNT(*) as total FROM consumptions WHERE user_id = ?',
      [userId],
      (err, countResult) => {
        if (err) {
          console.error('获取消费记录总数失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取消费记录失败'
          });
        }

        const total = countResult.total;
        
        // 获取消费记录列表
        db.all(
          'SELECT * FROM consumptions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
          [userId, parseInt(limit), offset],
          (err, consumptions) => {
            if (err) {
              console.error('获取消费记录列表失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取消费记录失败'
              });
            }

            res.json({
              consumptions: consumptions || [],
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
    console.error('获取消费记录错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取消费记录失败'
    });
  }
});

// 创建订单
router.post('/orders', authenticateToken, (req, res) => {
  try {
    const { amount, payment_method, package_type } = req.body;
    const userId = req.user.userId;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({
        error: '参数错误',
        message: '订单金额必须大于0'
      });
    }

    const db = getDatabase();
    
    // 创建订单
    db.run(
      'INSERT INTO orders (user_id, amount, payment_method, status) VALUES (?, ?, ?, ?)',
      [userId, amount, payment_method || 'wechat', 'pending'],
      function(err) {
        if (err) {
          console.error('创建订单失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '创建订单失败'
          });
        }

        const orderId = this.lastID;
        
        res.status(201).json({
          message: '订单创建成功',
          order: {
            id: orderId,
            amount: amount,
            payment_method: payment_method || 'wechat',
            status: 'pending',
            created_at: new Date().toISOString()
          }
        });
      }
    );
  } catch (error) {
    console.error('创建订单错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '创建订单失败'
    });
  }
});

// 获取订单列表
router.get('/orders', authenticateToken, (req, res) => {
  try {
    const userId = req.user.userId;
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    const db = getDatabase();
    
    let whereClause = 'WHERE user_id = ?';
    let params = [userId];
    
    if (status) {
      whereClause += ' AND status = ?';
      params.push(status);
    }
    
    // 获取总数
    db.get(
      `SELECT COUNT(*) as total FROM orders ${whereClause}`,
      params,
      (err, countResult) => {
        if (err) {
          console.error('获取订单总数失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取订单列表失败'
          });
        }

        const total = countResult.total;
        
        // 获取订单列表
        db.all(
          `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
          [...params, parseInt(limit), offset],
          (err, orders) => {
            if (err) {
              console.error('获取订单列表失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '获取订单列表失败'
              });
            }

            res.json({
              orders: orders || [],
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
    console.error('获取订单列表错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取订单列表失败'
    });
  }
});

// 获取订单详情
router.get('/orders/:orderId', authenticateToken, (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.userId;
    const db = getDatabase();
    
    db.get(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [orderId, userId],
      (err, order) => {
        if (err) {
          console.error('获取订单详情失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取订单详情失败'
          });
        }

        if (!order) {
          return res.status(404).json({
            error: '订单不存在',
            message: '找不到指定的订单'
          });
        }

        res.json({
          order
        });
      }
    );
  } catch (error) {
    console.error('获取订单详情错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取订单详情失败'
    });
  }
});

// 支付回调（模拟）
router.post('/payment/callback', (req, res) => {
  try {
    const { order_id, payment_status, transaction_id } = req.body;
    
    if (!order_id || !payment_status) {
      return res.status(400).json({
        error: '参数错误',
        message: '订单ID和支付状态是必需的'
      });
    }

    const db = getDatabase();
    
    if (payment_status === 'success') {
      // 支付成功，更新订单状态
      db.run(
        'UPDATE orders SET status = ?, paid_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['paid', order_id],
        function(err) {
          if (err) {
            console.error('更新订单状态失败:', err);
            return res.status(500).json({
              error: '服务器错误',
              message: '支付回调处理失败'
            });
          }

          // 获取订单信息
          db.get(
            'SELECT user_id, amount FROM orders WHERE id = ?',
            [order_id],
            (err, order) => {
              if (err || !order) {
                console.error('获取订单信息失败:', err);
                return;
              }

              // 根据金额计算赠送的分钟数
              const minutesToAdd = Math.floor(order.amount * 10); // 假设1元=10分钟
              
              // 更新用户余额
              db.run(
                'INSERT INTO consumptions (user_id, minutes_consumed, remaining_minutes) VALUES (?, ?, ?)',
                [order.user_id, -minutesToAdd, minutesToAdd], // 负数表示增加
                (err) => {
                  if (err) {
                    console.error('更新用户余额失败:', err);
                  }
                }
              );
            }
          );

          res.json({
            message: '支付回调处理成功',
            order_id: order_id,
            status: 'paid'
          });
        }
      );
    } else {
      // 支付失败，更新订单状态
      db.run(
        'UPDATE orders SET status = ? WHERE id = ?',
        ['failed', order_id],
        function(err) {
          if (err) {
            console.error('更新订单状态失败:', err);
            return res.status(500).json({
              error: '服务器错误',
              message: '支付回调处理失败'
            });
          }

          res.json({
            message: '支付回调处理成功',
            order_id: order_id,
            status: 'failed'
          });
        }
      );
    }
  } catch (error) {
    console.error('支付回调处理错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '支付回调处理失败'
    });
  }
});

// 获取套餐信息
router.get('/packages', authenticateToken, (req, res) => {
  try {
    // 模拟套餐数据
    const packages = [
      {
        id: 1,
        name: '基础套餐',
        minutes: 100,
        price: 9.9,
        description: '适合初学者，100分钟学习时长'
      },
      {
        id: 2,
        name: '进阶套餐',
        minutes: 300,
        price: 29.9,
        description: '适合进阶学习者，300分钟学习时长'
      },
      {
        id: 3,
        name: '专业套餐',
        minutes: 1000,
        price: 99.9,
        description: '适合专业学习者，1000分钟学习时长'
      }
    ];

    res.json({
      packages
    });
  } catch (error) {
    console.error('获取套餐信息错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取套餐信息失败'
    });
  }
});

module.exports = router; 
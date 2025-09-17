const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDatabase } = require('../database/init');

const router = express.Router();

// JWT密钥
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { phone, email, password, nickname } = req.body;
    
    if (!password || (!phone && !email)) {
      return res.status(400).json({
        error: '参数错误',
        message: '密码和手机号或邮箱是必需的'
      });
    }

    const db = getDatabase();
    
    // 检查用户是否已存在
    db.get(
      'SELECT id FROM users WHERE phone = ? OR email = ?',
      [phone || null, email || null],
      async (err, row) => {
        if (err) {
          console.error('数据库查询错误:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '注册失败，请稍后再试'
          });
        }

        if (row) {
          return res.status(400).json({
            error: '用户已存在',
            message: '该手机号或邮箱已被注册'
          });
        }

        // 加密密码
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // 插入新用户
        db.run(
          'INSERT INTO users (phone, email, password_hash, nickname) VALUES (?, ?, ?, ?)',
          [phone || null, email || null, passwordHash, nickname || null],
          function(err) {
            if (err) {
              console.error('插入用户失败:', err);
              return res.status(500).json({
                error: '服务器错误',
                message: '注册失败，请稍后再试'
              });
            }

            // 生成JWT token
            const token = jwt.sign(
              { userId: this.lastID, phone, email },
              JWT_SECRET,
              { expiresIn: '7d' }
            );

            res.status(201).json({
              message: '注册成功',
              token,
              user: {
                id: this.lastID,
                phone,
                email,
                nickname
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '注册失败，请稍后再试'
    });
  }
});

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { phone, email, password } = req.body;
    
    if (!password || (!phone && !email)) {
      return res.status(400).json({
        error: '参数错误',
        message: '密码和手机号或邮箱是必需的'
      });
    }

    const db = getDatabase();
    
    // 查找用户
    db.get(
      'SELECT * FROM users WHERE phone = ? OR email = ?',
      [phone || null, email || null],
      async (err, user) => {
        if (err) {
          console.error('数据库查询错误:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '登录失败，请稍后再试'
          });
        }

        if (!user) {
          return res.status(401).json({
            error: '认证失败',
            message: '用户不存在或密码错误'
          });
        }

        // 验证密码
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
          return res.status(401).json({
            error: '认证失败',
            message: '用户不存在或密码错误'
          });
        }

        // 生成JWT token
        const token = jwt.sign(
          { userId: user.id, phone: user.phone, email: user.email },
          JWT_SECRET,
          { expiresIn: '7d' }
        );

        // 更新最后登录时间
        db.run(
          'UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = ?',
          [user.id]
        );

        res.json({
          message: '登录成功',
          token,
          user: {
            id: user.id,
            phone: user.phone,
            email: user.email,
            nickname: user.nickname,
            avatar_url: user.avatar_url,
            learning_time: user.learning_time
          }
        });
      }
    );
  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '登录失败，请稍后再试'
    });
  }
});

// 获取用户信息
router.get('/profile', authenticateToken, (req, res) => {
  try {
    const db = getDatabase();
    
    db.get(
      'SELECT id, phone, email, nickname, avatar_url, learning_time, created_at FROM users WHERE id = ?',
      [req.user.userId],
      (err, user) => {
        if (err) {
          console.error('获取用户信息失败:', err);
          return res.status(500).json({
            error: '服务器错误',
            message: '获取用户信息失败'
          });
        }

        if (!user) {
          return res.status(404).json({
            error: '用户不存在',
            message: '用户信息不存在'
          });
        }

        res.json({
          user
        });
      }
    );
  } catch (error) {
    console.error('获取用户信息错误:', error);
    res.status(500).json({
      error: '服务器错误',
      message: '获取用户信息失败'
    });
  }
});

// JWT认证中间件
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: '未授权',
      message: '请提供有效的认证token'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        error: 'token无效',
        message: '认证token已过期或无效'
      });
    }

    req.user = user;
    next();
  });
}

module.exports = router; 
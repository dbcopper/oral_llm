const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 数据库文件路径
const dbPath = path.join(__dirname, '../../data/oral_llm.db');

// 创建数据库连接
const db = new sqlite3.Database(dbPath);

// 初始化数据库表
async function initDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // 用户表
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          phone TEXT UNIQUE,
          email TEXT UNIQUE,
          password_hash TEXT NOT NULL,
          nickname TEXT,
          avatar_url TEXT,
          learning_time INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // 会话表
      db.run(`
        CREATE TABLE IF NOT EXISTS sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          ws_url TEXT NOT NULL,
          status TEXT DEFAULT 'active',
          start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
          end_time DATETIME,
          duration_minutes INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // 语音记录表
      db.run(`
        CREATE TABLE IF NOT EXISTS utterances (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          session_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          audio_url TEXT,
          transcript TEXT,
          confidence REAL,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (session_id) REFERENCES sessions (id),
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // 跟读评估表
      db.run(`
        CREATE TABLE IF NOT EXISTS evaluations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          lesson_id INTEGER,
          target_text TEXT NOT NULL,
          user_audio_url TEXT NOT NULL,
          user_transcript TEXT,
          score REAL,
          error_words TEXT,
          feedback TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // 课程表
      db.run(`
        CREATE TABLE IF NOT EXISTS lessons (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT,
          difficulty TEXT DEFAULT 'beginner',
          target_text TEXT NOT NULL,
          audio_url TEXT,
          category TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // 订单表
      db.run(`
        CREATE TABLE IF NOT EXISTS orders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          amount REAL NOT NULL,
          currency TEXT DEFAULT 'CNY',
          payment_method TEXT,
          status TEXT DEFAULT 'pending',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          paid_at DATETIME,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // 消费记录表
      db.run(`
        CREATE TABLE IF NOT EXISTS consumptions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          session_id INTEGER,
          minutes_consumed INTEGER NOT NULL,
          remaining_minutes INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (session_id) REFERENCES sessions (id)
        )
      `);

      // 错词本表
      db.run(`
        CREATE TABLE IF NOT EXISTS vocabulary_errors (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          word TEXT NOT NULL,
          correct_pronunciation TEXT,
          user_pronunciation TEXT,
          error_count INTEGER DEFAULT 1,
          last_error_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )
      `);

      // 插入一些示例课程数据
      db.run(`
        INSERT OR IGNORE INTO lessons (title, description, difficulty, target_text, category) VALUES
        ('基础问候', '学习基本的英语问候语', 'beginner', 'Hello, how are you today?', 'greetings'),
        ('自我介绍', '学习如何用英语介绍自己', 'beginner', 'My name is John. I am a student.', 'introduction'),
        ('日常对话', '学习日常生活中的常用对话', 'intermediate', 'What would you like to eat for dinner?', 'daily_conversation')
      `);

      // 创建索引
      db.run('CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone)');
      db.run('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
      db.run('CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_utterances_session_id ON utterances(session_id)');
      db.run('CREATE INDEX IF NOT EXISTS idx_evaluations_user_id ON evaluations(user_id)');

      console.log('数据库表创建完成');
      resolve();
    });
  });
}

// 获取数据库连接
function getDatabase() {
  return db;
}

// 关闭数据库连接
function closeDatabase() {
  db.close((err) => {
    if (err) {
      console.error('关闭数据库失败:', err);
    } else {
      console.log('数据库连接已关闭');
    }
  });
}

module.exports = {
  initDatabase,
  getDatabase,
  closeDatabase
}; 
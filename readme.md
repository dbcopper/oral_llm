# 互动英语学习平台

一个基于Flutter Web和Node.js的互动英语学习平台，支持实时语音对话、发音评估、课程学习等功能。

## 功能特性

- 🎤 **实时语音对话**: 基于WebSocket的AI语音对话
- 🎯 **发音评估**: 跟读练习和发音打分
- 📚 **课程学习**: 系统化的英语学习课程
- 📊 **学习统计**: 学习时长、进度跟踪
- 💰 **计费系统**: 按使用时长计费
- 🔐 **用户认证**: JWT认证和用户管理

## 技术架构

### 后端 (Node.js)
- **框架**: Express.js
- **数据库**: SQLite (开发环境) / PostgreSQL (生产环境)
- **WebSocket**: ws库
- **认证**: JWT
- **文件上传**: Multer
- **日志**: Winston

### 前端 (Flutter Web)
- **框架**: Flutter 3.10+
- **状态管理**: Provider
- **路由**: GoRouter
- **HTTP**: http库
- **WebSocket**: web_socket_channel
- **音频**: record, audioplayers

## 快速开始

### 环境要求

- Node.js 18+
- Flutter 3.10+
- SQLite3

### 1. 克隆项目

```bash
git clone <repository-url>
cd oral_llm
```

### 2. 安装后端依赖

```bash
npm install
```

### 3. 配置环境变量

复制环境变量示例文件：

```bash
cp env.example .env
```

编辑 `.env` 文件，配置必要的环境变量：

```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key
```

### 4. 启动后端服务

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

后端服务将在 `http://localhost:3000` 启动。

### 5. 安装前端依赖

```bash
cd web
flutter pub get
```

### 6. 启动前端服务

```bash
# 开发模式
flutter run -d chrome

# 构建Web版本
flutter build web
```

前端应用将在浏览器中打开。

## 项目结构

```
oral_llm/
├── src/                    # 后端源码
│   ├── app.js             # 主应用文件
│   ├── database/          # 数据库相关
│   ├── routes/            # API路由
│   ├── middleware/        # 中间件
│   └── websocket/         # WebSocket处理
├── web/                   # Flutter Web前端
│   ├── lib/
│   │   ├── main.dart      # 主应用
│   │   ├── screens/       # 页面
│   │   ├── widgets/       # 组件
│   │   ├── providers/     # 状态管理
│   │   ├── routes/        # 路由配置
│   │   └── theme/         # 主题配置
│   └── pubspec.yaml       # 依赖配置
├── data/                  # 数据库文件
├── uploads/               # 文件上传目录
├── logs/                  # 日志文件
├── package.json           # 后端依赖
└── README.md              # 项目说明
```

## API接口

### 认证接口
- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `GET /api/v1/auth/profile` - 获取用户信息

### 会话接口
- `POST /api/v1/sessions` - 创建会话
- `GET /api/v1/sessions` - 获取会话列表
- `GET /api/v1/sessions/:id` - 获取会话详情
- `PUT /api/v1/sessions/:id/end` - 结束会话

### 评估接口
- `POST /api/v1/eval/pronunciation` - 发音评估
- `GET /api/v1/eval/history` - 评估历史
- `GET /api/v1/eval/vocabulary-errors` - 错词本

### 课程接口
- `GET /api/v1/lessons` - 获取课程列表
- `GET /api/v1/lessons/:id` - 获取课程详情
- `GET /api/v1/lessons/today-tasks` - 今日任务
- `GET /api/v1/lessons/recommendations` - 推荐课程

### 计费接口
- `GET /api/v1/billing/balance` - 获取余额
- `POST /api/v1/billing/consume` - 消费记录
- `GET /api/v1/billing/consumptions` - 消费历史
- `POST /api/v1/billing/orders` - 创建订单

## WebSocket协议

### 消息类型

- `connection_established` - 连接建立
- `audio_chunk` - 音频数据
- `partial_transcript` - 部分识别结果
- `final_transcript` - 最终识别结果
- `llm_response` - AI回复
- `tts_start` - TTS开始
- `conversation_started` - 对话开始
- `conversation_ended` - 对话结束
- `error` - 错误信息

## 开发说明

### 最小闭环测试

按照需求文档，前端和后端要能本地跑通一个最小闭环：

1. 用户点击"开始对话"按钮
2. WebSocket连接建立
3. 输入模拟音频数据
4. 返回字幕和AI文本
5. 显示在前端

### 模拟服务

当前版本使用模拟的ASR、LLM、TTS服务：

- **ASR**: 随机返回预设的识别结果
- **LLM**: 随机返回预设的AI回复
- **TTS**: 模拟音频生成过程

在实际项目中，需要接入真实的第三方服务。

### 数据库

开发环境使用SQLite，生产环境建议使用PostgreSQL。

## 部署说明

### 后端部署

1. 设置生产环境变量
2. 使用PM2或Docker部署
3. 配置反向代理（Nginx）
4. 设置SSL证书

### 前端部署

1. 构建Web版本：`flutter build web`
2. 部署到Web服务器或CDN
3. 配置API地址

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建Pull Request

## 许可证

MIT License

## 联系方式

如有问题或建议，请提交Issue或联系开发团队。
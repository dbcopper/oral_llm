#!/bin/bash

# 设置Flutter环境变量
export PATH="$PATH:$(pwd)/flutter/bin"

echo "🚀 启动互动英语学习平台..."

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到Node.js，请先安装Node.js 18+"
    exit 1
fi

# 检查Flutter是否安装
if ! command -v flutter &> /dev/null; then
    echo "❌ 错误: 未找到Flutter，请先安装Flutter 3.10+"
    exit 1
fi

# 检查Flutter版本
FLUTTER_VERSION=$(flutter --version | grep -o "Flutter [0-9]\+\.[0-9]\+" | head -1)
echo "📱 检测到Flutter版本: $FLUTTER_VERSION"

# 创建必要的目录
echo "📁 创建必要的目录..."
mkdir -p data
mkdir -p uploads/audio
mkdir -p logs

# 安装后端依赖
echo "📦 安装后端依赖..."
npm install

# 检查环境变量文件
if [ ! -f .env ]; then
    echo "⚙️  创建环境变量文件..."
    cp env.example .env
    echo "✅ 环境变量文件已创建，请根据需要编辑 .env 文件"
fi

# 启动后端服务
echo "🔧 启动后端服务..."
npm run dev &
BACKEND_PID=$!

# 等待后端服务启动
echo "⏳ 等待后端服务启动..."
sleep 5

# 检查后端服务是否启动成功
if curl -s http://localhost:3000/health > /dev/null; then
    echo "✅ 后端服务启动成功 (http://localhost:3000)"
else
    echo "❌ 后端服务启动失败"
    kill $BACKEND_PID 2>/dev/null
    exit 1
fi

# 安装前端依赖
echo "📱 安装前端依赖..."
cd web
flutter pub get

# 启动前端服务
echo "🌐 启动前端服务..."
flutter run -d chrome &
FRONTEND_PID=$!

# 等待前端服务启动
echo "⏳ 等待前端服务启动..."
sleep 10

echo ""
echo "🎉 项目启动完成！"
echo ""
echo "📱 前端应用: 浏览器中打开"
echo "🔧 后端API: http://localhost:3000"
echo "📊 健康检查: http://localhost:3000/health"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待用户中断
trap "echo ''; echo '🛑 正在停止服务...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo '✅ 服务已停止'; exit 0" INT

# 保持脚本运行
wait 
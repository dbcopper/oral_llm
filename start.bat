@echo off
chcp 65001 >nul
echo 🚀 启动互动英语学习平台...

REM 检查Node.js是否安装
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 错误: 未找到Node.js，请先安装Node.js 18+
    pause
    exit /b 1
)

REM 检查Flutter是否安装
where flutter >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ 错误: 未找到Flutter，请先安装Flutter 3.10+
    pause
    exit /b 1
)

REM 检查Flutter版本
for /f "tokens=2" %%i in ('flutter --version 2^>nul ^| findstr "Flutter"') do set FLUTTER_VERSION=%%i
echo 📱 检测到Flutter版本: %FLUTTER_VERSION%

REM 创建必要的目录
echo 📁 创建必要的目录...
if not exist "data" mkdir data
if not exist "uploads\audio" mkdir uploads\audio
if not exist "logs" mkdir logs

REM 安装后端依赖
echo 📦 安装后端依赖...
call npm install

REM 检查环境变量文件
if not exist ".env" (
    echo ⚙️  创建环境变量文件...
    copy env.example .env
    echo ✅ 环境变量文件已创建，请根据需要编辑 .env 文件
)

REM 启动后端服务
echo 🔧 启动后端服务...
start "后端服务" cmd /k "npm run dev"

REM 等待后端服务启动
echo ⏳ 等待后端服务启动...
timeout /t 5 /nobreak >nul

REM 检查后端服务是否启动成功
curl -s http://localhost:3000/health >nul 2>nul
if %errorlevel% equ 0 (
    echo ✅ 后端服务启动成功 (http://localhost:3000)
) else (
    echo ❌ 后端服务启动失败
    pause
    exit /b 1
)

REM 安装前端依赖
echo 📱 安装前端依赖...
cd web
call flutter pub get

REM 启动前端服务
echo 🌐 启动前端服务...
start "前端服务" cmd /k "flutter run -d chrome"

REM 等待前端服务启动
echo ⏳ 等待前端服务启动...
timeout /t 10 /nobreak >nul

echo.
echo 🎉 项目启动完成！
echo.
echo 📱 前端应用: 浏览器中打开
echo 🔧 后端API: http://localhost:3000
echo 📊 健康检查: http://localhost:3000/health
echo.
echo 按任意键退出...
pause >nul 
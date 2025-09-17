#!/bin/bash

# Flutter环境变量设置脚本
# 将此脚本内容添加到 ~/.bashrc 或 ~/.zshrc 文件中

# 获取当前项目目录的绝对路径
PROJECT_DIR="/Users/majortom/codebase/oral_llm"

# 检查Flutter目录是否存在
if [ -d "$PROJECT_DIR/flutter/bin" ]; then
    # 将Flutter添加到PATH中（如果还没有添加的话）
    if [[ ":$PATH:" != *":$PROJECT_DIR/flutter/bin:"* ]]; then
        export PATH="$PATH:$PROJECT_DIR/flutter/bin"
        echo "✅ Flutter环境变量已设置"
    else
        echo "ℹ️  Flutter环境变量已存在"
    fi
else
    echo "❌ 未找到Flutter目录: $PROJECT_DIR/flutter/bin"
fi

# 验证Flutter是否可用
if command -v flutter &> /dev/null; then
    echo "🎯 Flutter命令可用: $(which flutter)"
    flutter --version | head -1
else
    echo "❌ Flutter命令不可用"
fi 
const WebSocket = require('ws');

console.log('🧪 测试最小闭环功能...\n');

// 测试后端API
async function testBackendAPI() {
  console.log('1️⃣ 测试后端API...');
  
  try {
    // 测试健康检查
    const healthResponse = await fetch('http://localhost:3000/health');
    if (healthResponse.ok) {
      const healthData = await healthResponse.json();
      console.log('✅ 健康检查通过:', healthData);
    } else {
      throw new Error(`健康检查失败: ${healthResponse.status}`);
    }
    
    // 测试用户注册
    const registerResponse = await fetch('http://localhost:3000/api/v1/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phone: '13800138000',
        password: 'test123',
        nickname: '测试用户'
      }),
    });
    
    if (registerResponse.ok) {
      const registerData = await registerResponse.json();
      console.log('✅ 用户注册成功:', registerData.message);
      return registerData.token;
    } else {
      const errorData = await registerResponse.json();
      console.log('⚠️  用户注册失败 (可能是用户已存在):', errorData.message);
      
      // 尝试登录
      const loginResponse = await fetch('http://localhost:3000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: '13800138000',
          password: 'test123'
        }),
      });
      
      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        console.log('✅ 用户登录成功:', loginData.message);
        return loginData.token;
      } else {
        throw new Error('用户登录失败');
      }
    }
  } catch (error) {
    console.error('❌ 后端API测试失败:', error.message);
    return null;
  }
}

// 测试会话创建
async function testSessionCreation(token) {
  console.log('\n2️⃣ 测试会话创建...');
  
  try {
    const sessionResponse = await fetch('http://localhost:3000/api/v1/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    
    if (sessionResponse.ok) {
      const sessionData = await sessionResponse.json();
      console.log('✅ 会话创建成功:', sessionData.message);
      return sessionData.session.ws_url;
    } else {
      const errorData = await sessionResponse.json();
      throw new Error(errorData.message);
    }
  } catch (error) {
    console.error('❌ 会话创建失败:', error.message);
    return null;
  }
}

// 测试WebSocket连接
function testWebSocketConnection(wsUrl) {
  return new Promise((resolve, reject) => {
    console.log('\n3️⃣ 测试WebSocket连接...');
    console.log('🔌 连接地址:', wsUrl);
    
    const ws = new WebSocket(wsUrl);
    
    ws.on('open', () => {
      console.log('✅ WebSocket连接建立成功');
      
      // 发送开始对话消息
      const startMessage = {
        type: 'start_conversation',
        timestamp: new Date().toISOString()
      };
      ws.send(JSON.stringify(startMessage));
      console.log('📤 发送开始对话消息');
    });
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data);
        console.log('📥 收到消息:', message.type);
        
        switch (message.type) {
          case 'connection_established':
            console.log('✅ 连接确认消息');
            break;
          case 'conversation_started':
            console.log('✅ 对话开始确认');
            break;
          case 'partial_transcript':
            console.log('🎯 收到部分识别结果:', message.transcript);
            break;
          case 'final_transcript':
            console.log('🎯 收到最终识别结果:', message.transcript);
            break;
          case 'llm_response':
            console.log('🤖 收到AI回复:', message.response);
            break;
          case 'tts_start':
            console.log('🔊 TTS开始:', message.audioUrl);
            break;
          default:
            console.log('📝 其他消息:', message.type);
        }
        
        // 如果收到了AI回复，说明最小闭环完成
        if (message.type === 'llm_response') {
          console.log('\n🎉 最小闭环测试完成！');
          console.log('✅ 用户点击"开始对话" → WebSocket建立 → 输入模拟音频 → 返回字幕和AI文本 → 显示在前端');
          ws.close();
          resolve(true);
        }
      } catch (error) {
        console.error('❌ 解析消息失败:', error);
      }
    });
    
    ws.on('error', (error) => {
      console.error('❌ WebSocket错误:', error.message);
      reject(error);
    });
    
    ws.on('close', () => {
      console.log('🔌 WebSocket连接已关闭');
    });
    
    // 模拟音频输入（发送模拟音频数据）
    setTimeout(() => {
      if (ws.readyState === WebSocket.OPEN) {
        const audioMessage = {
          type: 'audio_chunk',
          audioData: 'mock_audio_data_base64_encoded',
          isFinal: true
        };
        ws.send(JSON.stringify(audioMessage));
        console.log('📤 发送模拟音频数据');
      }
    }, 2000);
    
    // 超时处理
    setTimeout(() => {
      if (ws.readyState === WebSocket.OPEN) {
        console.log('⏰ 测试超时，关闭连接');
        ws.close();
        resolve(false);
      }
    }, 10000);
  });
}

// 主测试函数
async function runMinimalLoopTest() {
  try {
    // 1. 测试后端API
    const token = await testBackendAPI();
    if (!token) {
      console.log('\n❌ 测试终止：无法获取认证token');
      return;
    }
    
    // 2. 测试会话创建
    const wsUrl = await testSessionCreation(token);
    if (!wsUrl) {
      console.log('\n❌ 测试终止：无法创建会话');
      return;
    }
    
    // 3. 测试WebSocket连接
    const success = await testWebSocketConnection(wsUrl);
    
    if (success) {
      console.log('\n🎉 最小闭环测试完全成功！');
      console.log('✅ 所有功能都按预期工作');
    } else {
      console.log('\n⚠️  最小闭环测试部分成功，但可能存在问题');
    }
    
  } catch (error) {
    console.error('\n❌ 测试过程中发生错误:', error.message);
  }
}

// 检查后端服务是否运行
async function checkBackendService() {
  try {
    const response = await fetch('http://localhost:3000/health');
    return response.ok;
  } catch (error) {
    return false;
  }
}

// 启动测试
async function startTest() {
  console.log('🔍 检查后端服务状态...');
  
  const isBackendRunning = await checkBackendService();
  if (!isBackendRunning) {
    console.log('❌ 后端服务未运行，请先启动后端服务：');
    console.log('   npm run dev');
    console.log('\n或者运行启动脚本：');
    console.log('   ./start.sh (Linux/Mac)');
    console.log('   start.bat (Windows)');
    return;
  }
  
  console.log('✅ 后端服务正在运行\n');
  
  // 运行测试
  await runMinimalLoopTest();
  
  console.log('\n🏁 测试完成');
}

// 如果直接运行此脚本
if (require.main === module) {
  startTest();
}

module.exports = {
  runMinimalLoopTest,
  checkBackendService
}; 
const WebSocket = require('ws');
const { getDatabase } = require('../database/init');

// 存储活跃的WebSocket连接
const activeConnections = new Map();

// 模拟ASR、LLM、TTS服务（实际项目中会接入真实的第三方服务）
class MockAIServices {
  // 模拟语音识别
  static async transcribe(audioData) {
    // 模拟处理延迟
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // 返回模拟的识别结果
    const mockTranscripts = [
      "Hello, how are you today?",
      "I'm doing great, thank you for asking.",
      "What would you like to learn today?",
      "Can you help me practice English?",
      "I want to improve my pronunciation."
    ];
    
    return {
      transcript: mockTranscripts[Math.floor(Math.random() * mockTranscripts.length)],
      confidence: 0.85 + Math.random() * 0.1,
      isFinal: Math.random() > 0.3
    };
  }

  // 模拟LLM回复
  static async generateResponse(userInput, conversationHistory = []) {
    await new Promise(resolve => setTimeout(resolve, 200));
    
    const responses = [
      "That's a great question! Let me help you with that.",
      "I understand what you're saying. Here's what I think...",
      "That's interesting! Let's explore this topic further.",
      "I'm here to help you learn English. What would you like to know?",
      "Great pronunciation! Let's practice some more."
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // 模拟TTS音频生成
  static async generateSpeech(text) {
    await new Promise(resolve => setTimeout(resolve, 150));
    
    // 返回模拟的音频数据（实际项目中是真实的音频流）
    return {
      audioUrl: `mock_audio_${Date.now()}.wav`,
      duration: text.length * 100 // 模拟音频时长
    };
  }
}

// 设置WebSocket服务器
function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server });

  wss.on('connection', (ws, req) => {
    console.log('新的WebSocket连接建立');
    
    let userId = null;
    let sessionId = null;
    let isAuthenticated = false;

    // 解析连接URL获取用户信息
    const url = new URL(req.url, 'http://localhost');
    const pathParts = url.pathname.split('/');
    
    if (pathParts.length >= 3 && pathParts[1] === 'ws') {
      userId = pathParts[2];
      sessionId = pathParts[3];
      
      if (userId && sessionId) {
        isAuthenticated = true;
        console.log(`用户 ${userId} 的会话 ${sessionId} 已连接`);
        
        // 存储连接
        const connectionKey = `${userId}_${sessionId}`;
        activeConnections.set(connectionKey, {
          ws,
          userId,
          sessionId,
          startTime: new Date()
        });
      }
    }

    if (!isAuthenticated) {
      ws.close(1008, '未认证的连接');
      return;
    }

    // 发送连接成功消息
    ws.send(JSON.stringify({
      type: 'connection_established',
      message: 'WebSocket连接已建立',
      timestamp: new Date().toISOString()
    }));

    // 处理消息
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data);
        console.log('收到消息:', message);

        switch (message.type) {
          case 'audio_chunk':
            await handleAudioChunk(ws, message, userId, sessionId);
            break;
            
          case 'start_conversation':
            await handleStartConversation(ws, message, userId, sessionId);
            break;
            
          case 'end_conversation':
            await handleEndConversation(ws, message, userId, sessionId);
            break;
            
          default:
            ws.send(JSON.stringify({
              type: 'error',
              message: '未知的消息类型',
              timestamp: new Date().toISOString()
            }));
        }
      } catch (error) {
        console.error('处理WebSocket消息错误:', error);
        ws.send(JSON.stringify({
          type: 'error',
          message: '消息处理失败',
          timestamp: new Date().toISOString()
        }));
      }
    });

    // 处理连接关闭
    ws.on('close', (code, reason) => {
      console.log(`WebSocket连接关闭: ${code} - ${reason}`);
      
      if (userId && sessionId) {
        const connectionKey = `${userId}_${sessionId}`;
        activeConnections.delete(connectionKey);
        
        // 更新数据库中的会话状态
        updateSessionStatus(sessionId, 'disconnected');
      }
    });

    // 处理错误
    ws.on('error', (error) => {
      console.error('WebSocket错误:', error);
    });
  });

  console.log('WebSocket服务器已启动');
}

// 处理音频数据
async function handleAudioChunk(ws, message, userId, sessionId) {
  try {
    const { audioData, isFinal } = message;
    
    // 模拟ASR处理
    const asrResult = await MockAIServices.transcribe(audioData);
    
    // 发送部分识别结果
    if (!asrResult.isFinal) {
      ws.send(JSON.stringify({
        type: 'partial_transcript',
        transcript: asrResult.transcript,
        confidence: asrResult.confidence,
        timestamp: new Date().toISOString()
      }));
    } else {
      // 发送最终识别结果
      ws.send(JSON.stringify({
        type: 'final_transcript',
        transcript: asrResult.transcript,
        confidence: asrResult.confidence,
        timestamp: new Date().toISOString()
      }));

      // 保存到数据库
      saveUtterance(userId, sessionId, asrResult.transcript, asrResult.confidence);
      
      // 生成AI回复
      const aiResponse = await MockAIServices.generateResponse(asrResult.transcript);
      
      // 发送AI回复
      ws.send(JSON.stringify({
        type: 'llm_response',
        response: aiResponse,
        timestamp: new Date().toISOString()
      }));

      // 生成TTS音频
      const ttsResult = await MockAIServices.generateSpeech(aiResponse);
      
      // 发送TTS开始信号
      ws.send(JSON.stringify({
        type: 'tts_start',
        audioUrl: ttsResult.audioUrl,
        duration: ttsResult.duration,
        timestamp: new Date().toISOString()
      }));
    }
  } catch (error) {
    console.error('处理音频数据错误:', error);
    ws.send(JSON.stringify({
      type: 'error',
      message: '音频处理失败',
      timestamp: new Date().toISOString()
    }));
  }
}

// 处理开始对话
async function handleStartConversation(ws, message, userId, sessionId) {
  try {
    ws.send(JSON.stringify({
      type: 'conversation_started',
      message: '对话已开始，请开始说话',
      timestamp: new Date().toISOString()
    }));
    
    // 更新会话状态
    updateSessionStatus(sessionId, 'active');
  } catch (error) {
    console.error('开始对话错误:', error);
  }
}

// 处理结束对话
async function handleEndConversation(ws, message, userId, sessionId) {
  try {
    ws.send(JSON.stringify({
      type: 'conversation_ended',
      message: '对话已结束',
      timestamp: new Date().toISOString()
    }));
    
    // 更新会话状态
    updateSessionStatus(sessionId, 'ended');
    
    // 关闭WebSocket连接
    ws.close(1000, '对话结束');
  } catch (error) {
    console.error('结束对话错误:', error);
  }
}

// 保存语音记录到数据库
function saveUtterance(userId, sessionId, transcript, confidence) {
  const db = getDatabase();
  
  db.run(
    'INSERT INTO utterances (user_id, session_id, transcript, confidence) VALUES (?, ?, ?, ?)',
    [userId, sessionId, transcript, confidence],
    function(err) {
      if (err) {
        console.error('保存语音记录失败:', err);
      } else {
        console.log('语音记录已保存:', this.lastID);
      }
    }
  );
}

// 更新会话状态
function updateSessionStatus(sessionId, status) {
  const db = getDatabase();
  
  db.run(
    'UPDATE sessions SET status = ? WHERE id = ?',
    [status, sessionId],
    function(err) {
      if (err) {
        console.error('更新会话状态失败:', err);
      }
    }
  );
}

// 获取活跃连接数量
function getActiveConnectionsCount() {
  return activeConnections.size;
}

// 关闭所有连接
function closeAllConnections() {
  activeConnections.forEach((connection, key) => {
    try {
      connection.ws.close(1000, '服务器关闭');
    } catch (error) {
      console.error('关闭连接失败:', error);
    }
  });
  activeConnections.clear();
}

module.exports = {
  setupWebSocket,
  getActiveConnectionsCount,
  closeAllConnections
}; 
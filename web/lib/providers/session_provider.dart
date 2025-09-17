import 'package:flutter/foundation.dart';
import 'package:web_socket_channel/web_socket_channel.dart';
import 'dart:convert';

class Session {
  final int id;
  final String wsUrl;
  final String status;
  final String? startTime;
  final String? endTime;
  final int? durationMinutes;
  final String? createdAt;

  Session({
    required this.id,
    required this.wsUrl,
    required this.status,
    this.startTime,
    this.endTime,
    this.durationMinutes,
    this.createdAt,
  });

  factory Session.fromJson(Map<String, dynamic> json) {
    return Session(
      id: json['id'],
      wsUrl: json['ws_url'],
      status: json['status'],
      startTime: json['start_time'],
      endTime: json['end_time'],
      durationMinutes: json['duration_minutes'],
      createdAt: json['created_at'],
    );
  }
}

class Utterance {
  final int id;
  final String transcript;
  final double confidence;
  final String timestamp;
  final bool isUser;

  Utterance({
    required this.id,
    required this.transcript,
    required this.confidence,
    required this.timestamp,
    required this.isUser,
  });
}

class SessionProvider extends ChangeNotifier {
  bool _isLoading = false;
  bool _isConnected = false;
  Session? _currentSession;
  List<Session> _sessions = [];
  List<Utterance> _utterances = [];
  WebSocketChannel? _channel;
  String? _error;

  bool get isLoading => _isLoading;
  bool get isConnected => _isConnected;
  Session? get currentSession => _currentSession;
  List<Session> get sessions => _sessions;
  List<Utterance> get utterances => _utterances;
  String? get error => _error;

  // 模拟API基础URL
  static const String baseUrl = 'http://localhost:3000/api/v1';

  // 创建新会话
  Future<Session?> createSession() async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 800));
      
      // 模拟创建会话成功
      final mockResponse = {
        'message': '会话创建成功',
        'session': {
          'id': DateTime.now().millisecondsSinceEpoch,
          'ws_url': 'ws://localhost:3000/ws/1/${DateTime.now().millisecondsSinceEpoch}',
          'status': 'active',
          'start_time': DateTime.now().toIso8601String(),
        }
      };

      _currentSession = Session.fromJson(mockResponse['session'] as Map<String, dynamic>);
      
      // 建立WebSocket连接
      await _connectWebSocket();
      
      notifyListeners();
      return _currentSession;
      
    } catch (e) {
      _setError('创建会话失败: $e');
      return null;
    } finally {
      _setLoading(false);
    }
  }

  // 建立WebSocket连接
  Future<void> _connectWebSocket() async {
    if (_currentSession == null) return;

    try {
      _channel = WebSocketChannel.connect(
        Uri.parse(_currentSession!.wsUrl),
      );

      _channel!.stream.listen(
        (message) {
          _handleWebSocketMessage(message);
        },
        onError: (error) {
          _setError('WebSocket连接错误: $error');
          _isConnected = false;
          notifyListeners();
        },
        onDone: () {
          _isConnected = false;
          notifyListeners();
        },
      );

      _isConnected = true;
      notifyListeners();
      
    } catch (e) {
      _setError('WebSocket连接失败: $e');
    }
  }

  // 处理WebSocket消息
  void _handleWebSocketMessage(dynamic message) {
    try {
      final data = jsonDecode(message);
      final type = data['type'];

      switch (type) {
        case 'connection_established':
          _handleConnectionEstablished(data);
          break;
        case 'partial_transcript':
          _handlePartialTranscript(data);
          break;
        case 'final_transcript':
          _handleFinalTranscript(data);
          break;
        case 'llm_response':
          _handleLLMResponse(data);
          break;
        case 'tts_start':
          _handleTTSStart(data);
          break;
        case 'conversation_started':
          _handleConversationStarted(data);
          break;
        case 'conversation_ended':
          _handleConversationEnded(data);
          break;
        case 'error':
          _handleError(data);
          break;
        default:
          print('未知消息类型: $type');
      }
    } catch (e) {
      print('处理WebSocket消息失败: $e');
    }
  }

  // 处理连接建立消息
  void _handleConnectionEstablished(Map<String, dynamic> data) {
    print('WebSocket连接已建立: ${data['message']}');
  }

  // 处理部分识别结果
  void _handlePartialTranscript(Map<String, dynamic> data) {
    final utterance = Utterance(
      id: DateTime.now().millisecondsSinceEpoch,
      transcript: data['transcript'],
      confidence: data['confidence']?.toDouble() ?? 0.0,
      timestamp: data['timestamp'],
      isUser: true,
    );

    // 更新或添加部分识别结果
    final existingIndex = _utterances.indexWhere((u) => u.id == utterance.id);
    if (existingIndex >= 0) {
      _utterances[existingIndex] = utterance;
    } else {
      _utterances.add(utterance);
    }

    notifyListeners();
  }

  // 处理最终识别结果
  void _handleFinalTranscript(Map<String, dynamic> data) {
    final utterance = Utterance(
      id: DateTime.now().millisecondsSinceEpoch,
      transcript: data['transcript'],
      confidence: data['confidence']?.toDouble() ?? 0.0,
      timestamp: data['timestamp'],
      isUser: true,
    );

    // 更新或添加最终识别结果
    final existingIndex = _utterances.indexWhere((u) => u.id == utterance.id);
    if (existingIndex >= 0) {
      _utterances[existingIndex] = utterance;
    } else {
      _utterances.add(utterance);
    }

    notifyListeners();
  }

  // 处理AI回复
  void _handleLLMResponse(Map<String, dynamic> data) {
    final utterance = Utterance(
      id: DateTime.now().millisecondsSinceEpoch,
      transcript: data['response'],
      confidence: 1.0,
      timestamp: data['timestamp'],
      isUser: false,
    );

    _utterances.add(utterance);
    notifyListeners();
  }

  // 处理TTS开始
  void _handleTTSStart(Map<String, dynamic> data) {
    print('TTS开始: ${data['audioUrl']}');
    // 这里可以播放TTS音频
  }

  // 处理对话开始
  void _handleConversationStarted(Map<String, dynamic> data) {
    print('对话已开始: ${data['message']}');
  }

  // 处理对话结束
  void _handleConversationEnded(Map<String, dynamic> data) {
    print('对话已结束: ${data['message']}');
    _isConnected = false;
    notifyListeners();
  }

  // 处理错误消息
  void _handleError(Map<String, dynamic> data) {
    _setError(data['message'] ?? '未知错误');
  }

  // 发送音频数据
  void sendAudioChunk(List<int> audioData, {bool isFinal = false}) {
    if (_channel != null && _isConnected) {
      final message = {
        'type': 'audio_chunk',
        'audioData': base64Encode(audioData),
        'isFinal': isFinal,
      };

      _channel!.sink.add(jsonEncode(message));
    }
  }

  // 开始对话
  void startConversation() {
    if (_channel != null && _isConnected) {
      final message = {
        'type': 'start_conversation',
        'timestamp': DateTime.now().toIso8601String(),
      };

      _channel!.sink.add(jsonEncode(message));
    }
  }

  // 结束对话
  void endConversation() {
    if (_channel != null && _isConnected) {
      final message = {
        'type': 'end_conversation',
        'timestamp': DateTime.now().toIso8601String(),
      };

      _channel!.sink.add(jsonEncode(message));
    }
  }

  // 结束会话
  Future<bool> endSession() async {
    if (_currentSession == null) return false;

    _setLoading(true);
    _clearError();

    try {
      // 结束对话
      endConversation();
      
      // 关闭WebSocket连接
      await _closeWebSocket();
      
      // 模拟API调用结束会话
      await Future.delayed(const Duration(milliseconds: 500));
      
      // 清除当前会话
      _currentSession = null;
      _utterances.clear();
      _isConnected = false;
      
      notifyListeners();
      return true;
      
    } catch (e) {
      _setError('结束会话失败: $e');
      return false;
    } finally {
      _setLoading(false);
    }
  }

  // 关闭WebSocket连接
  Future<void> _closeWebSocket() async {
    if (_channel != null) {
      _channel!.sink.close();
      _channel = null;
    }
    _isConnected = false;
  }

  // 加载会话历史
  Future<void> loadSessions() async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 600));
      
      // 模拟会话数据
      final mockSessions = [
        {
          'id': 1,
          'ws_url': 'ws://localhost:3000/ws/1/1234567890',
          'status': 'ended',
          'start_time': '2024-01-01T10:00:00Z',
          'end_time': '2024-01-01T10:15:00Z',
          'duration_minutes': 15,
          'created_at': '2024-01-01T10:00:00Z',
        },
        {
          'id': 2,
          'ws_url': 'ws://localhost:3000/ws/1/1234567891',
          'status': 'ended',
          'start_time': '2024-01-01T14:00:00Z',
          'end_time': '2024-01-01T14:20:00Z',
          'duration_minutes': 20,
          'created_at': '2024-01-01T14:00:00Z',
        },
      ];

      _sessions = mockSessions
          .map((json) => Session.fromJson(json))
          .toList();
      
    } catch (e) {
      _setError('加载会话历史失败: $e');
    } finally {
      _setLoading(false);
    }
  }

  // 获取会话详情
  Future<void> loadSessionDetail(int sessionId) async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 500));
      
      // 模拟语音记录数据
      final mockUtterances = [
        {
          'id': 1,
          'transcript': 'Hello, how are you today?',
          'confidence': 0.95,
          'timestamp': '2024-01-01T10:00:05Z',
          'isUser': true,
        },
        {
          'id': 2,
          'transcript': "I'm doing great, thank you for asking.",
          'confidence': 1.0,
          'timestamp': '2024-01-01T10:00:08Z',
          'isUser': false,
        },
      ];

                _utterances = mockUtterances
              .map((json) => Utterance(
                    id: json['id'] as int,
                    transcript: json['transcript'] as String,
                    confidence: (json['confidence'] as num?)?.toDouble() ?? 0.0,
                    timestamp: json['timestamp'] as String,
                    isUser: json['isUser'] as bool,
                  ))
              .toList();
      
    } catch (e) {
      _setError('加载会话详情失败: $e');
    } finally {
      _setLoading(false);
    }
  }

  // 私有方法
  void _setLoading(bool loading) {
    _isLoading = loading;
    notifyListeners();
  }

  void _setError(String error) {
    _error = error;
    notifyListeners();
  }

  void _clearError() {
    _error = null;
  }

  // 清除数据
  void clearData() {
    _currentSession = null;
    _sessions.clear();
    _utterances.clear();
    _isConnected = false;
    _error = null;
    notifyListeners();
  }

  // 析构函数
  @override
  void dispose() {
    _closeWebSocket();
    super.dispose();
  }
} 
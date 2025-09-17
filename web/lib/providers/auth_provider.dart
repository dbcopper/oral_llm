import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

class User {
  final int id;
  final String? phone;
  final String? email;
  final String? nickname;
  final String? avatarUrl;
  final int learningTime;
  final String? createdAt;

  User({
    required this.id,
    this.phone,
    this.email,
    this.nickname,
    this.avatarUrl,
    this.learningTime = 0,
    this.createdAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'],
      phone: json['phone'],
      email: json['email'],
      nickname: json['nickname'],
      avatarUrl: json['avatar_url'],
      learningTime: json['learning_time'] ?? 0,
      createdAt: json['created_at'],
    );
  }
}

class AuthProvider extends ChangeNotifier {
  bool _isLoading = false;
  bool _isAuthenticated = false;
  User? _user;
  String? _token;
  String? _error;

  bool get isLoading => _isLoading;
  bool get isAuthenticated => _isAuthenticated;
  User? get user => _user;
  String? get token => _token;
  String? get error => _error;

  // 模拟API基础URL
  static const String baseUrl = 'http://localhost:3000/api/v1';

  // 用户注册
  Future<bool> register({
    required String? phone,
    required String? email,
    required String password,
    String? nickname,
  }) async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 1000));
      
      // 模拟注册成功
      final mockResponse = {
        'message': '注册成功',
        'token': 'mock_jwt_token_${DateTime.now().millisecondsSinceEpoch}',
        'user': {
          'id': 1,
          'phone': phone,
          'email': email,
          'nickname': nickname,
        }
      };

      _token = mockResponse['token'] as String?;
      _user = User.fromJson(mockResponse['user'] as Map<String, dynamic>);
      _isAuthenticated = true;
      
      // 保存token到本地存储
      await _saveTokenToStorage(_token!);
      
      notifyListeners();
      return true;
      
    } catch (e) {
      _setError('注册失败: $e');
      return false;
    } finally {
      _setLoading(false);
    }
  }

  // 用户登录
  Future<bool> login({
    required String? phone,
    required String? email,
    required String password,
  }) async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 800));
      
      // 模拟登录成功
      final mockResponse = {
        'message': '登录成功',
        'token': 'mock_jwt_token_${DateTime.now().millisecondsSinceEpoch}',
        'user': {
          'id': 1,
          'phone': phone,
          'email': email,
          'nickname': '测试用户',
          'avatar_url': null,
          'learning_time': 45,
        }
      };

      _token = mockResponse['token'] as String?;
      _user = User.fromJson(mockResponse['user'] as Map<String, dynamic>);
      _isAuthenticated = true;
      
      // 保存token到本地存储
      await _saveTokenToStorage(_token!);
      
      notifyListeners();
      return true;
      
    } catch (e) {
      _setError('登录失败: $e');
      return false;
    } finally {
      _setLoading(false);
    }
  }

  // 用户登出
  Future<void> logout() async {
    _setLoading(true);

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 300));
      
      // 清除本地数据
      _token = null;
      _user = null;
      _isAuthenticated = false;
      
      // 清除本地存储的token
      await _removeTokenFromStorage();
      
    } catch (e) {
      _setError('登出失败: $e');
    } finally {
      _setLoading(false);
      notifyListeners();
    }
  }

  // 获取用户信息
  Future<bool> loadUserProfile() async {
    if (!_isAuthenticated || _token == null) {
      return false;
    }

    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 500));
      
      // 模拟用户信息
      final mockUser = {
        'id': 1,
        'phone': '13800138000',
        'email': 'test@example.com',
        'nickname': '测试用户',
        'avatar_url': null,
        'learning_time': 45,
        'created_at': '2024-01-01T00:00:00Z',
      };

      _user = User.fromJson(mockUser);
      notifyListeners();
      return true;
      
    } catch (e) {
      _setError('获取用户信息失败: $e');
      return false;
    } finally {
      _setLoading(false);
    }
  }

  // 更新用户信息
  Future<bool> updateUserProfile({
    String? nickname,
    String? avatarUrl,
  }) async {
    if (!_isAuthenticated || _user == null) {
      return false;
    }

    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 800));
      
      // 更新用户信息
      _user = User(
        id: _user!.id,
        phone: _user!.phone,
        email: _user!.email,
        nickname: nickname ?? _user!.nickname,
        avatarUrl: avatarUrl ?? _user!.avatarUrl,
        learningTime: _user!.learningTime,
        createdAt: _user!.createdAt,
      );
      
      notifyListeners();
      return true;
      
    } catch (e) {
      _setError('更新用户信息失败: $e');
      return false;
    } finally {
      _setLoading(false);
    }
  }

  // 检查登录状态
  Future<bool> checkAuthStatus() async {
    try {
      // 从本地存储获取token
      final storedToken = await _getTokenFromStorage();
      
      if (storedToken != null) {
        _token = storedToken;
        _isAuthenticated = true;
        
        // 加载用户信息
        await loadUserProfile();
        return true;
      }
      
      return false;
      
    } catch (e) {
      _setError('检查登录状态失败: $e');
      return false;
    }
  }

  // 自动登录
  Future<bool> autoLogin() async {
    return await checkAuthStatus();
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

  // 本地存储相关方法（模拟）
  Future<void> _saveTokenToStorage(String token) async {
    // 在实际项目中，这里会使用shared_preferences或其他存储方式
    await Future.delayed(const Duration(milliseconds: 100));
  }

  Future<String?> _getTokenFromStorage() async {
    // 在实际项目中，这里会从本地存储读取token
    await Future.delayed(const Duration(milliseconds: 100));
    return _token; // 暂时返回内存中的token
  }

  Future<void> _removeTokenFromStorage() async {
    // 在实际项目中，这里会清除本地存储的token
    await Future.delayed(const Duration(milliseconds: 100));
  }

  // 清除错误信息
  void clearError() {
    _clearError();
  }

  // 清除所有数据
  void clearData() {
    _token = null;
    _user = null;
    _isAuthenticated = false;
    _error = null;
    notifyListeners();
  }
} 
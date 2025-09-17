import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

import '../widgets/task_card.dart';

class Lesson {
  final int id;
  final String title;
  final String? description;
  final String? difficulty;
  final String targetText;
  final String? audioUrl;
  final String? category;
  final String? createdAt;

  Lesson({
    required this.id,
    required this.title,
    this.description,
    this.difficulty,
    required this.targetText,
    this.audioUrl,
    this.category,
    this.createdAt,
  });

  factory Lesson.fromJson(Map<String, dynamic> json) {
    return Lesson(
      id: json['id'],
      title: json['title'],
      description: json['description'],
      difficulty: json['difficulty'],
      targetText: json['target_text'],
      audioUrl: json['audio_url'],
      category: json['category'],
      createdAt: json['created_at'],
    );
  }
}

class LessonProvider extends ChangeNotifier {
  bool _isLoading = false;
  List<Lesson> _lessons = [];
  List<Lesson> _recommendedLessons = [];
  TodayTasks? _todayTasks;
  String? _error;

  bool get isLoading => _isLoading;
  List<Lesson> get lessons => _lessons;
  List<Lesson> get recommendedLessons => _recommendedLessons;
  TodayTasks? get todayTasks => _todayTasks;
  String? get error => _error;

  // 模拟API基础URL
  static const String baseUrl = 'http://localhost:3000/api/v1';

  // 加载今日任务
  Future<void> loadTodayTasks() async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 500));
      
      // 模拟数据
      final mockData = {
        'today_tasks': {
          'completed': 1,
          'goal': 3,
          'remaining': 2,
          'progress': 33.33,
        },
        'recommended_lessons': [
          {
            'id': 1,
            'title': '基础问候',
            'description': '学习基本的英语问候语',
            'difficulty': 'beginner',
          },
          {
            'id': 2,
            'title': '自我介绍',
            'description': '学习如何用英语介绍自己',
            'difficulty': 'beginner',
          },
        ],
      };

      _todayTasks = TodayTasks.fromJson(mockData);
      
      // 加载推荐课程
      await loadRecommendedLessons();
      
    } catch (e) {
      _setError('加载今日任务失败: $e');
    } finally {
      _setLoading(false);
    }
  }

  // 加载推荐课程
  Future<void> loadRecommendedLessons() async {
    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 300));
      
      // 模拟数据
      final mockLessons = [
        {
          'id': 1,
          'title': '基础问候',
          'description': '学习基本的英语问候语',
          'difficulty': 'beginner',
          'target_text': 'Hello, how are you today?',
          'category': 'greetings',
        },
        {
          'id': 2,
          'title': '自我介绍',
          'description': '学习如何用英语介绍自己',
          'difficulty': 'beginner',
          'target_text': 'My name is John. I am a student.',
          'category': 'introduction',
        },
        {
          'id': 3,
          'title': '日常对话',
          'description': '学习日常生活中的常用对话',
          'difficulty': 'intermediate',
          'target_text': 'What would you like to eat for dinner?',
          'category': 'daily_conversation',
        },
      ];

      _recommendedLessons = mockLessons
          .map((json) => Lesson.fromJson(json))
          .toList();
      
    } catch (e) {
      _setError('加载推荐课程失败: $e');
    }
  }

  // 加载课程列表
  Future<void> loadLessons({
    String? difficulty,
    String? category,
    int page = 1,
    int limit = 10,
  }) async {
    _setLoading(true);
    _clearError();

    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 800));
      
      // 模拟数据
      final mockLessons = [
        {
          'id': 1,
          'title': '基础问候',
          'description': '学习基本的英语问候语',
          'difficulty': 'beginner',
          'target_text': 'Hello, how are you today?',
          'category': 'greetings',
        },
        {
          'id': 2,
          'title': '自我介绍',
          'description': '学习如何用英语介绍自己',
          'difficulty': 'beginner',
          'target_text': 'My name is John. I am a student.',
          'category': 'introduction',
        },
        {
          'id': 3,
          'title': '日常对话',
          'description': '学习日常生活中的常用对话',
          'difficulty': 'intermediate',
          'target_text': 'What would you like to eat for dinner?',
          'category': 'daily_conversation',
        },
        {
          'id': 4,
          'title': '购物对话',
          'description': '学习购物时的英语表达',
          'difficulty': 'intermediate',
          'target_text': 'How much does this cost?',
          'category': 'shopping',
        },
        {
          'id': 5,
          'title': '餐厅点餐',
          'description': '学习在餐厅点餐的英语',
          'difficulty': 'intermediate',
          'target_text': 'I would like to order, please.',
          'category': 'restaurant',
        },
      ];

      // 应用筛选
      var filteredLessons = mockLessons;
      
      if (difficulty != null) {
        filteredLessons = filteredLessons
            .where((lesson) => lesson['difficulty'] == difficulty)
            .toList();
      }
      
      if (category != null) {
        filteredLessons = filteredLessons
            .where((lesson) => lesson['category'] == category)
            .toList();
      }

      _lessons = filteredLessons
          .map((json) => Lesson.fromJson(json))
          .toList();
      
    } catch (e) {
      _setError('加载课程列表失败: $e');
    } finally {
      _setLoading(false);
    }
  }

  // 加载课程详情
  Future<Lesson?> loadLessonDetail(int lessonId) async {
    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 500));
      
      // 模拟数据
      final mockLesson = {
        'id': lessonId,
        'title': '基础问候',
        'description': '学习基本的英语问候语，包括日常问候、告别等常用表达。',
        'difficulty': 'beginner',
        'target_text': 'Hello, how are you today?',
        'category': 'greetings',
        'audio_url': 'https://example.com/audio/hello.wav',
      };

      return Lesson.fromJson(mockLesson);
      
    } catch (e) {
      _setError('加载课程详情失败: $e');
      return null;
    }
  }

  // 获取课程分类
  Future<List<String>> loadCategories() async {
    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 300));
      
      return ['greetings', 'introduction', 'daily_conversation', 'shopping', 'restaurant'];
      
    } catch (e) {
      _setError('加载课程分类失败: $e');
      return [];
    }
  }

  // 获取难度级别
  Future<List<String>> loadDifficulties() async {
    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 300));
      
      return ['beginner', 'intermediate', 'advanced'];
      
    } catch (e) {
      _setError('加载难度级别失败: $e');
      return [];
    }
  }

  // 上报课程进度
  Future<bool> reportProgress(int lessonId, {bool completed = false, double? score}) async {
    try {
      // 模拟API调用
      await Future.delayed(const Duration(milliseconds: 500));
      
      // 模拟成功
      return true;
      
    } catch (e) {
      _setError('上报进度失败: $e');
      return false;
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
    _lessons.clear();
    _recommendedLessons.clear();
    _todayTasks = null;
    _error = null;
    notifyListeners();
  }
} 
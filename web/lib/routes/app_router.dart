import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../screens/home_screen.dart';
import '../screens/login_screen.dart';
import '../screens/register_screen.dart';
import '../screens/conversation_screen.dart';
import '../screens/pronunciation_screen.dart';
import '../screens/profile_screen.dart';
import '../screens/lessons_screen.dart';
import '../screens/lesson_detail_screen.dart';
import '../screens/billing_screen.dart';
import '../widgets/main_layout.dart';

class AppRouter {
  static final router = GoRouter(
    initialLocation: '/',
    routes: [
      // 认证相关路由
      GoRoute(
        path: '/login',
        name: 'login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: '/register',
        name: 'register',
        builder: (context, state) => const RegisterScreen(),
      ),
      
      // 主应用路由（需要认证）
      ShellRoute(
        builder: (context, state, child) => MainLayout(child: child),
        routes: [
          GoRoute(
            path: '/',
            name: 'home',
            builder: (context, state) => const HomeScreen(),
          ),
          GoRoute(
            path: '/conversation',
            name: 'conversation',
            builder: (context, state) => const ConversationScreen(),
          ),
          GoRoute(
            path: '/pronunciation',
            name: 'pronunciation',
            builder: (context, state) => const PronunciationScreen(),
          ),
          GoRoute(
            path: '/lessons',
            name: 'lessons',
            builder: (context, state) => const LessonsScreen(),
          ),
          GoRoute(
            path: '/lessons/:lessonId',
            name: 'lesson_detail',
            builder: (context, state) {
              final lessonId = state.pathParameters['lessonId']!;
              return LessonDetailScreen(lessonId: lessonId);
            },
          ),
          GoRoute(
            path: '/profile',
            name: 'profile',
            builder: (context, state) => const ProfileScreen(),
          ),
          GoRoute(
            path: '/billing',
            name: 'billing',
            builder: (context, state) => const BillingScreen(),
          ),
        ],
      ),
    ],
    
    // 重定向逻辑
    redirect: (context, state) {
      // 这里可以添加认证检查逻辑
      // 暂时返回null，表示不重定向
      return null;
    },
    
    // 错误处理
    errorBuilder: (context, state) => Scaffold(
      appBar: AppBar(
        title: const Text('页面未找到'),
      ),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.error_outline,
              size: 64,
              color: Colors.red,
            ),
            const SizedBox(height: 16),
            Text(
              '页面未找到: ${state.uri}',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () => context.go('/'),
              child: const Text('返回首页'),
            ),
          ],
        ),
      ),
    ),
  );
} 
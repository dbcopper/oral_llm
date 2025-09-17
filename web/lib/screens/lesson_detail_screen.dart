import 'package:flutter/material.dart';

class LessonDetailScreen extends StatelessWidget {
  final String lessonId;
  
  const LessonDetailScreen({super.key, required this.lessonId});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('课程详情 - $lessonId'),
        backgroundColor: Colors.blue,
        foregroundColor: Colors.white,
      ),
      body: Center(
        child: Text('课程详情功能开发中...\n课程ID: $lessonId', 
          style: const TextStyle(fontSize: 18),
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
} 
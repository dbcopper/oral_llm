import 'package:flutter/material.dart';

class TodayTasks {
  final int completed;
  final int goal;
  final int remaining;
  final double progress;
  final List<dynamic> recommendedLessons;

  TodayTasks({
    required this.completed,
    required this.goal,
    required this.remaining,
    required this.progress,
    required this.recommendedLessons,
  });

  factory TodayTasks.fromJson(Map<String, dynamic> json) {
    return TodayTasks(
      completed: json['completed'] ?? 0,
      goal: json['goal'] ?? 0,
      remaining: json['remaining'] ?? 0,
      progress: (json['progress'] ?? 0.0).toDouble(),
      recommendedLessons: json['recommended_lessons'] ?? [],
    );
  }
}

class TaskCard extends StatelessWidget {
  final TodayTasks todayTasks;

  const TaskCard({super.key, required this.todayTasks});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '今日目标',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                Text(
                  '${todayTasks.completed}/${todayTasks.goal}',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: Theme.of(context).colorScheme.primary,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            
            // 进度条
            LinearProgressIndicator(
              value: todayTasks.progress / 100,
              backgroundColor: Theme.of(context).colorScheme.surfaceVariant,
              valueColor: AlwaysStoppedAnimation<Color>(
                todayTasks.progress >= 100 
                  ? Theme.of(context).colorScheme.primary 
                  : Theme.of(context).colorScheme.secondary,
              ),
              minHeight: 8,
              borderRadius: BorderRadius.circular(4),
            ),
            
            const SizedBox(height: 12),
            
            // 进度信息
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '完成进度',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
                Text(
                  '${todayTasks.progress.toInt()}%',
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: Theme.of(context).colorScheme.primary,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
            
            const SizedBox(height: 16),
            
            // 任务状态
            Row(
              children: [
                _buildTaskStatus(
                  context,
                  Icons.check_circle,
                  '已完成',
                  todayTasks.completed.toString(),
                  Colors.green,
                ),
                const SizedBox(width: 24),
                _buildTaskStatus(
                  context,
                  Icons.pending,
                  '待完成',
                  todayTasks.remaining.toString(),
                  Colors.orange,
                ),
              ],
            ),
            
            if (todayTasks.recommendedLessons.isNotEmpty) ...[
              const SizedBox(height: 20),
              const Divider(),
              const SizedBox(height: 16),
              
              Text(
                '推荐课程',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 12),
              
              SizedBox(
                height: 80,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: todayTasks.recommendedLessons.length,
                  itemBuilder: (context, index) {
                    final lesson = todayTasks.recommendedLessons[index];
                    return Container(
                      width: 200,
                      margin: const EdgeInsets.only(right: 12),
                      child: Card(
                        color: Theme.of(context).colorScheme.surfaceVariant,
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                lesson['title'] ?? '课程标题',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w500,
                                  fontSize: 14,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              const SizedBox(height: 4),
                              Text(
                                lesson['difficulty'] ?? 'beginner',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildTaskStatus(
    BuildContext context,
    IconData icon,
    String label,
    String value,
    Color color,
  ) {
    return Row(
      children: [
        Icon(
          icon,
          color: color,
          size: 20,
        ),
        const SizedBox(width: 8),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
            Text(
              value,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: color,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
      ],
    );
  }
} 
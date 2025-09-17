import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../providers/lesson_provider.dart';
import '../widgets/task_card.dart';
import '../widgets/quick_action_card.dart';
import '../widgets/stats_card.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  @override
  void initState() {
    super.initState();
    // 加载今日任务数据
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<LessonProvider>().loadTodayTasks();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('互动英语学习'),
        actions: [
          IconButton(
            icon: const Icon(Icons.notifications),
            onPressed: () {
              // TODO: 显示通知
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          await context.read<LessonProvider>().loadTodayTasks();
        },
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 欢迎语
              _buildWelcomeSection(),
              const SizedBox(height: 24),
              
              // 今日任务
              _buildTodayTasksSection(),
              const SizedBox(height: 24),
              
              // 快速操作
              _buildQuickActionsSection(),
              const SizedBox(height: 24),
              
              // 学习统计
              _buildStatsSection(),
              const SizedBox(height: 24),
              
              // 推荐课程
              _buildRecommendedLessonsSection(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildWelcomeSection() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Theme.of(context).colorScheme.primary,
            Theme.of(context).colorScheme.primaryContainer,
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            '早上好！',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            '今天也要努力学习英语哦！',
            style: TextStyle(
              fontSize: 16,
              color: Colors.white70,
            ),
          ),
          const SizedBox(height: 16),
          ElevatedButton.icon(
            onPressed: () => context.go('/conversation'),
            icon: const Icon(Icons.record_voice_over),
            label: const Text('开始对话'),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.white,
              foregroundColor: Theme.of(context).colorScheme.primary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTodayTasksSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              '今日任务',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            TextButton(
              onPressed: () => context.go('/lessons'),
              child: const Text('查看全部'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Consumer<LessonProvider>(
          builder: (context, lessonProvider, child) {
            if (lessonProvider.isLoading) {
              return const Center(child: CircularProgressIndicator());
            }
            
            final todayTasks = lessonProvider.todayTasks;
            if (todayTasks == null) {
              return const Center(child: Text('加载失败'));
            }
            
            return TaskCard(todayTasks: todayTasks);
          },
        ),
      ],
    );
  }

  Widget _buildQuickActionsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '快速操作',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 16),
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 2,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          childAspectRatio: 1.2,
          children: [
            QuickActionCard(
              icon: Icons.record_voice_over,
              title: '语音对话',
              subtitle: '与AI练习口语',
              color: Colors.blue,
              onTap: () => context.go('/conversation'),
            ),
            QuickActionCard(
              icon: Icons.mic,
              title: '发音练习',
              subtitle: '跟读评分',
              color: Colors.green,
              onTap: () => context.go('/pronunciation'),
            ),
            QuickActionCard(
              icon: Icons.school,
              title: '课程学习',
              subtitle: '系统化学习',
              color: Colors.orange,
              onTap: () => context.go('/lessons'),
            ),
            QuickActionCard(
              icon: Icons.person,
              title: '个人中心',
              subtitle: '学习记录',
              color: Colors.purple,
              onTap: () => context.go('/profile'),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildStatsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '学习统计',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: StatsCard(
                icon: Icons.timer,
                title: '学习时长',
                value: '45分钟',
                subtitle: '本周累计',
                color: Colors.blue,
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: StatsCard(
                icon: Icons.check_circle,
                title: '完成课程',
                value: '12',
                subtitle: '本月完成',
                color: Colors.green,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildRecommendedLessonsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              '推荐课程',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            TextButton(
              onPressed: () => context.go('/lessons'),
              child: const Text('查看全部'),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Consumer<LessonProvider>(
          builder: (context, lessonProvider, child) {
            if (lessonProvider.isLoading) {
              return const Center(child: CircularProgressIndicator());
            }
            
            final recommendedLessons = lessonProvider.recommendedLessons;
            if (recommendedLessons.isEmpty) {
              return const Center(
                child: Padding(
                  padding: EdgeInsets.all(32),
                  child: Text('暂无推荐课程'),
                ),
              );
            }
            
            return SizedBox(
              height: 200,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: recommendedLessons.length,
                itemBuilder: (context, index) {
                  final lesson = recommendedLessons[index];
                  return Container(
                    width: 280,
                    margin: const EdgeInsets.only(right: 16),
                    child: Card(
                      child: ListTile(
                        contentPadding: const EdgeInsets.all(16),
                        title: Text(
                          lesson.title,
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 8),
                            Text(lesson.description ?? ''),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Chip(
                                  label: Text(lesson.difficulty ?? 'beginner'),
                                  backgroundColor: _getDifficultyColor(lesson.difficulty),
                                ),
                                const Spacer(),
                                IconButton(
                                  icon: const Icon(Icons.play_arrow),
                                  onPressed: () => context.go('/lessons/${lesson.id}'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            );
          },
        ),
      ],
    );
  }

  Color _getDifficultyColor(String? difficulty) {
    switch (difficulty) {
      case 'beginner':
        return Colors.green.withOpacity(0.2);
      case 'intermediate':
        return Colors.orange.withOpacity(0.2);
      case 'advanced':
        return Colors.red.withOpacity(0.2);
      default:
        return Colors.grey.withOpacity(0.2);
    }
  }
} 
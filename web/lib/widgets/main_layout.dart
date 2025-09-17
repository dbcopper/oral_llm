import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class MainLayout extends StatefulWidget {
  final Widget child;
  
  const MainLayout({super.key, required this.child});

  @override
  State<MainLayout> createState() => _MainLayoutState();
}

class _MainLayoutState extends State<MainLayout> {
  int _currentIndex = 0;

  final List<NavigationItem> _navigationItems = [
    NavigationItem(
      icon: Icons.home,
      label: '首页',
      route: '/',
    ),
    NavigationItem(
      icon: Icons.record_voice_over,
      label: '对话',
      route: '/conversation',
    ),
    NavigationItem(
      icon: Icons.mic,
      label: '跟读',
      route: '/pronunciation',
    ),
    NavigationItem(
      icon: Icons.school,
      label: '课程',
      route: '/lessons',
    ),
    NavigationItem(
      icon: Icons.person,
      label: '我的',
      route: '/profile',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    // 根据当前路由确定选中的索引
    final currentRoute = GoRouterState.of(context).uri.path;
    _currentIndex = _navigationItems.indexWhere((item) => item.route == currentRoute);
    if (_currentIndex == -1) _currentIndex = 0;

    return Scaffold(
      body: widget.child,
      bottomNavigationBar: BottomNavigationBar(
        type: BottomNavigationBarType.fixed,
        currentIndex: _currentIndex,
        onTap: (index) {
          setState(() {
            _currentIndex = index;
          });
          context.go(_navigationItems[index].route);
        },
        selectedItemColor: Theme.of(context).colorScheme.primary,
        unselectedItemColor: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
        items: _navigationItems.map((item) {
          return BottomNavigationBarItem(
            icon: Icon(item.icon),
            label: item.label,
          );
        }).toList(),
      ),
    );
  }
}

class NavigationItem {
  final IconData icon;
  final String label;
  final String route;

  NavigationItem({
    required this.icon,
    required this.label,
    required this.route,
  });
} 
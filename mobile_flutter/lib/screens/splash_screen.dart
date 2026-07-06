import 'package:flutter/material.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      backgroundColor: scheme.primary,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 96, height: 96,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.2),
                    blurRadius: 24, offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Icon(Icons.volunteer_activism,
                size: 52, color: scheme.primary),
            ),
            const SizedBox(height: 24),
            Text('SmartFood AI',
              style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                color: Colors.white, fontWeight: FontWeight.w800,
              )),
            const SizedBox(height: 8),
            Text('Fighting hunger with technology',
              style: TextStyle(color: Colors.white.withValues(alpha: 0.85), fontSize: 14)),
            const SizedBox(height: 48),
            SizedBox(
              width: 32, height: 32,
              child: CircularProgressIndicator(
                strokeWidth: 3,
                color: Colors.white.withValues(alpha: 0.8),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// Smoke test — confirms the app boots without throwing. The default
// template's counter test referenced a nonexistent `MyApp` widget (this app
// has no counter); the real root widget is `SmartFoodApp`, a ConsumerWidget
// that needs a ProviderScope ancestor for Riverpod.

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:smartfood_ai/main.dart';

void main() {
  testWidgets('App boots and renders a MaterialApp', (WidgetTester tester) async {
    await tester.pumpWidget(const ProviderScope(child: SmartFoodApp()));
    await tester.pump();

    expect(find.byType(MaterialApp), findsOneWidget);
  });
}

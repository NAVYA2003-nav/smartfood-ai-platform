import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:window_manager/window_manager.dart';
import 'core/router.dart';
import 'core/theme/app_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Windows: configure window before showing it
  if (Platform.isWindows) {
    await windowManager.ensureInitialized();
    await windowManager.waitUntilReadyToShow(
      const WindowOptions(
        title: 'SmartFood AI',
        size: Size(1400, 860),
        minimumSize: Size(1024, 640),
        center: true,
        backgroundColor: Colors.transparent,
        titleBarStyle: TitleBarStyle.normal,
      ),
      () async {
        await windowManager.show();
        await windowManager.focus();
      },
    );
  }

  // Firebase: initialize with best-effort — if google-services.json is a
  // placeholder, push notifications simply won't work (app still functions).
  // Firebase is Android/iOS only — skip on Windows/desktop.
  if (!Platform.isWindows && !Platform.isLinux && !Platform.isMacOS) {
    try {
      await Firebase.initializeApp();
    } catch (_) {
      // No-op — placeholder google-services.json; configure real project for FCM.
    }
  }

  runApp(const ProviderScope(child: SmartFoodApp()));
}

class SmartFoodApp extends ConsumerWidget {
  const SmartFoodApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(
      title: 'SmartFood AI',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      themeMode: ThemeMode.system,
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      supportedLocales: const [
        Locale('en'),
        Locale('kn'),
        Locale('hi'),
        Locale('te'),
      ],
      routerConfig: router,
    );
  }
}

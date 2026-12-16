import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/theme/app_theme.dart';
import 'core/services/supabase_service.dart';
import 'core/services/cache_service.dart';
import 'core/services/notification_service.dart';
import 'features/auth/providers/auth_provider.dart';
import 'features/auth/screens/login_screen.dart';
import 'features/batches/providers/batch_provider.dart';
import 'features/batches/screens/batches_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Initialize offline cache, Supabase backend, and FCM notifications
  await CacheService.initialize();
  await SupabaseService.initialize();
  await NotificationService.initialize();

  runApp(const PalashClassesStudentApp());
}

class PalashClassesStudentApp extends StatelessWidget {
  const PalashClassesStudentApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => BatchProvider()),
      ],
      child: MaterialApp(
        title: 'Palash Sir Classes',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        home: const AuthGate(),
      ),
    );
  }
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    // Seamless session restore without network roundtrips
    if (auth.isAuthenticated) {
      return const BatchesScreen();
    }

    return const LoginScreen();
  }
}

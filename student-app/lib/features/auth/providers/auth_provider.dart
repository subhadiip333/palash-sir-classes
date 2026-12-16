import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../../core/services/supabase_service.dart';
import '../../../core/services/cache_service.dart';

class AuthProvider extends ChangeNotifier {
  User? _user;
  Map<String, dynamic>? _profile;
  bool _isLoading = false;
  String? _errorMessage;

  User? get user => _user;
  Map<String, dynamic>? get profile => _profile;
  bool get isLoading => _isLoading;
  bool get isAuthenticated => _user != null;
  String? get errorMessage => _errorMessage;

  AuthProvider() {
    _initAuth();
  }

  void _initAuth() {
    _user = SupabaseService.currentUser;
    if (_user != null) {
      _loadProfile();
    }

    SupabaseService.client.auth.onAuthStateChange.listen((data) {
      _user = data.session?.user;
      if (_user != null) {
        _loadProfile();
      } else {
        _profile = null;
      }
      notifyListeners();
    });
  }

  Future<void> _loadProfile() async {
    if (_user == null) return;
    try {
      // Check cache first
      final cached = CacheService.getJson('user_profile_${_user!.id}');
      if (cached != null) {
        _profile = Map<String, dynamic>.from(cached);
        notifyListeners();
      }

      final data = await SupabaseService.client
          .from('profiles')
          .select('id, email, full_name, role, is_active')
          .eq('id', _user!.id)
          .maybeSingle();

      if (data != null) {
        _profile = data;
        await CacheService.saveJson('user_profile_${_user!.id}', data);
        notifyListeners();
      }
    } catch (e) {
      debugPrint('Error loading profile: $e');
    }
  }

  Future<bool> signInWithEmail(String email, String password) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await SupabaseService.client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );
      _user = res.user;
      await _loadProfile();
      _isLoading = false;
      notifyListeners();
      return true;
    } on AuthException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = 'An unexpected error occurred. Please try again.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> signUpWithEmail(String email, String password, String fullName) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await SupabaseService.client.auth.signUp(
        email: email.trim(),
        password: password,
        data: {
          'full_name': fullName.trim(),
          'role': 'student',
        },
      );
      _user = res.user;
      _isLoading = false;
      notifyListeners();
      return true;
    } on AuthException catch (e) {
      _errorMessage = e.message;
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = 'Sign up failed. Please check your network connection.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> signInWithGoogle() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await SupabaseService.client.auth.signInWithOAuth(
        OAuthProvider.google,
        redirectTo: 'com.palashclasses.student://login-callback',
      );
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = 'Google sign-in could not be completed.';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> signOut() async {
    await SupabaseService.client.auth.signOut();
    await CacheService.clearAll();
    _user = null;
    _profile = null;
    notifyListeners();
  }

  /// Google Play Mandatory: In-app account and data deletion request
  Future<bool> requestAccountDeletion() async {
    if (_user == null) return false;
    try {
      await SupabaseService.client.from('account_deletion_requests').insert({
        'user_id': _user!.id,
        'email': _user!.email ?? '',
        'status': 'pending',
      });
      await signOut();
      return true;
    } catch (e) {
      debugPrint('Error filing deletion request: $e');
      return false;
    }
  }
}

import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

/// Lightweight local JSON storage to prevent repetitive Supabase reads at 150 concurrent users.
class CacheService {
  static SharedPreferences? _prefs;

  static Future<void> initialize() async {
    _prefs ??= await SharedPreferences.getInstance();
  }

  static Future<void> saveString(String key, String value) async {
    await _prefs?.setString(key, value);
  }

  static String? getString(String key) {
    return _prefs?.getString(key);
  }

  static Future<void> saveJson(String key, dynamic data) async {
    final payload = {
      'timestamp': DateTime.now().millisecondsSinceEpoch,
      'data': data,
    };
    await _prefs?.setString(key, jsonEncode(payload));
  }

  static dynamic getJson(String key, {Duration? maxAge}) {
    final raw = _prefs?.getString(key);
    if (raw == null) return null;

    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final timestamp = decoded['timestamp'] as int?;
      if (timestamp != null && maxAge != null) {
        final age = DateTime.now().millisecondsSinceEpoch - timestamp;
        if (age > maxAge.inMilliseconds) {
          // Expired
          return null;
        }
      }
      return decoded['data'];
    } catch (_) {
      return null;
    }
  }

  static Future<void> clearAll() async {
    await _prefs?.clear();
  }
}

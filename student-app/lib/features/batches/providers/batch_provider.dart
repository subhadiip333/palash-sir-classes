import 'package:flutter/foundation.dart';
import '../../../core/services/supabase_service.dart';
import '../../../core/services/cache_service.dart';
import '../../../core/services/notification_service.dart';
import '../../../core/constants/app_constants.dart';
import '../models/batch_model.dart';

class BatchProvider extends ChangeNotifier {
  List<BatchModel> _batches = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<BatchModel> get batches => _batches;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchEnrolledBatches({bool forceRefresh = false}) async {
    final user = SupabaseService.currentUser;
    if (user == null) return;

    final cacheKey = 'enrolled_batches_${user.id}';

    // 1. Try local cache first for 0ms load & $0 database reads
    if (!forceRefresh) {
      final cached = CacheService.getJson(cacheKey, maxAge: AppConstants.batchCacheExpiry);
      if (cached != null) {
        _batches = (cached as List)
            .map((item) => BatchModel.fromJson(Map<String, dynamic>.from(item)))
            .toList();
        
        // Auto-subscribe to FCM topics for all cached batches
        for (final b in _batches) {
          NotificationService.subscribeToBatchTopic(b.id);
        }

        notifyListeners();
        return;
      }
    }

    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      // Query batches where student is actively enrolled
      final response = await SupabaseService.client
          .from('batch_enrollments')
          .select('''
            batch_id,
            batches (
              id,
              name,
              course_id,
              start_date,
              end_date,
              is_active,
              courses (title)
            )
          ''')
          .eq('student_id', user.id)
          .eq('is_active', true);

      final List<BatchModel> loaded = [];
      for (final item in (response as List)) {
        if (item['batches'] != null) {
          final batch = BatchModel.fromJson(Map<String, dynamic>.from(item['batches']));
          loaded.add(batch);
          // Subscribe to topic broadcast for live lecture and note alerts
          NotificationService.subscribeToBatchTopic(batch.id);
        }
      }

      _batches = loaded;

      // Persist to local cache
      await CacheService.saveJson(cacheKey, loaded.map((b) => b.toJson()).toList());
    } catch (e) {
      debugPrint('Error loading batches: $e');
      _errorMessage = 'Could not load your enrolled batches.';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }
}

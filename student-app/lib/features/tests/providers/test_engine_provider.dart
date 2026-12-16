import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/services/supabase_service.dart';
import '../models/test_model.dart';
import '../models/question_model.dart';
import '../models/test_result_model.dart';

class TestEngineProvider extends ChangeNotifier {
  MockTestModel? _currentTest;
  String? _submissionId;
  List<QuestionModel> _questions = [];
  int _currentIndex = 0;

  // Selected answers: { question_id: selected_option_id }
  Map<String, String> _selectedAnswers = {};

  // Marked for review question IDs
  final Set<String> _markedForReview = {};

  // Timer
  int _remainingSeconds = 0;
  Timer? _countdownTimer;

  bool _isLoading = false;
  bool _isSubmitting = false;
  bool _isDisposed = false;
  String? _errorMessage;
  TestResultModel? _submittedResult;

  // Getters
  MockTestModel? get currentTest => _currentTest;
  String? get submissionId => _submissionId;
  List<QuestionModel> get questions => _questions;
  int get currentIndex => _currentIndex;
  QuestionModel? get currentQuestion =>
      _questions.isNotEmpty && _currentIndex < _questions.length
          ? _questions[_currentIndex]
          : null;
  Map<String, String> get selectedAnswers => _selectedAnswers;
  Set<String> get markedForReview => _markedForReview;
  int get remainingSeconds => _remainingSeconds;
  bool get isLoading => _isLoading;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;
  TestResultModel? get submittedResult => _submittedResult;

  int get attemptedCount => _selectedAnswers.values.where((v) => v.isNotEmpty).length;
  int get unattemptedCount => _questions.length - attemptedCount;

  String get formattedTime {
    final hours = _remainingSeconds ~/ 3600;
    final minutes = (_remainingSeconds % 3600) ~/ 60;
    final seconds = _remainingSeconds % 60;
    if (hours > 0) {
      return '${hours.toString().padLeft(2, '0')}:${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}';
    }
    return '${minutes.toString().padLeft(2, '0')}:${seconds.toString().padLeft(2, '0')}';
  }

  void _safeNotify() {
    if (!_isDisposed) {
      notifyListeners();
    }
  }

  /// Check if student already submitted this test and return their result
  static Future<TestResultModel?> fetchExistingResult(String testId) async {
    final user = SupabaseService.currentUser;
    if (user == null) return null;

    final existingSub = await SupabaseService.client
        .from('test_submissions')
        .select('id, status')
        .eq('test_id', testId)
        .eq('student_id', user.id)
        .maybeSingle();

    if (existingSub != null && existingSub['status'] == 'submitted') {
      final reviewData = await SupabaseService.client.rpc(
        'get_submission_results',
        params: {'p_submission_id': existingSub['id']},
      );
      return TestResultModel.fromJson(Map<String, dynamic>.from(reviewData));
    }
    return null;
  }

  /// Initialize test session: Create/resume submission row & fetch anti-cheat paper
  Future<bool> initializeTest(MockTestModel test) async {
    _isLoading = true;
    _errorMessage = null;
    _currentTest = test;
    _submittedResult = null;
    _safeNotify();

    try {
      final user = SupabaseService.currentUser;
      if (user == null) throw Exception('User not authenticated');

      final prefs = await SharedPreferences.getInstance();

      // 1. Check or create test submission in Supabase
      final existingSub = await SupabaseService.client
          .from('test_submissions')
          .select('id, status, started_at')
          .eq('test_id', test.id)
          .eq('student_id', user.id)
          .maybeSingle();

      if (existingSub != null) {
        if (existingSub['status'] == 'submitted') {
          final reviewData = await SupabaseService.client.rpc(
            'get_submission_results',
            params: {'p_submission_id': existingSub['id']},
          );
          _submittedResult = TestResultModel.fromJson(Map<String, dynamic>.from(reviewData));
          _isLoading = false;
          _safeNotify();
          return true;
        }
        _submissionId = existingSub['id'];
      } else {
        // Create new in_progress submission
        final newSub = await SupabaseService.client
            .from('test_submissions')
            .insert({
              'test_id': test.id,
              'student_id': user.id,
              'status': 'in_progress',
            })
            .select('id')
            .single();
        _submissionId = newSub['id'];
      }

      // 2. Fetch questions via anti-cheat procedure (answer keys stripped!)
      final rpcRes = await SupabaseService.client.rpc(
        'get_test_for_student',
        params: {'p_test_id': test.id},
      );

      final testData = Map<String, dynamic>.from(rpcRes);
      _questions = (testData['questions'] as List? ?? [])
          .map((q) => QuestionModel.fromJson(Map<String, dynamic>.from(q)))
          .toList();

      if (_questions.isEmpty) {
        throw Exception('No questions available in this test paper.');
      }

      // 3. Restore any locally autosaved answers (prevents lost data on app restart)
      final savedAnswersJson = prefs.getString('answers_$_submissionId');
      if (savedAnswersJson != null) {
        _selectedAnswers = Map<String, String>.from(jsonDecode(savedAnswersJson));
      } else {
        _selectedAnswers = {};
      }

      // 4. Timer calculation: Restore persisted end time or set new
      final savedEndTime = prefs.getInt('end_time_$_submissionId');
      final nowMs = DateTime.now().millisecondsSinceEpoch;

      if (savedEndTime != null && savedEndTime > nowMs) {
        _remainingSeconds = (savedEndTime - nowMs) ~/ 1000;
      } else if (savedEndTime == null) {
        _remainingSeconds = test.durationMinutes * 60;
        await prefs.setInt('end_time_$_submissionId', nowMs + (_remainingSeconds * 1000));
      } else {
        // Time expired while app was closed -> auto-submit immediately
        _remainingSeconds = 0;
        _isLoading = false;
        _safeNotify();
        await submitTest();
        return true;
      }

      _startTimer();
      _isLoading = false;
      _safeNotify();
      return true;
    } catch (e) {
      debugPrint('Error starting test: $e');
      _errorMessage = e.toString();
      _isLoading = false;
      _safeNotify();
      return false;
    }
  }

  void _startTimer() {
    _countdownTimer?.cancel();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_isDisposed) {
        timer.cancel();
        return;
      }
      if (_remainingSeconds > 0) {
        _remainingSeconds--;
        _safeNotify();
      } else {
        timer.cancel();
        // Time over: Auto-submit test immediately!
        submitTest();
      }
    });
  }

  /// Select answer option: Local-first autosave (0 network queries!)
  Future<void> selectAnswer(String questionId, String optionId) async {
    _selectedAnswers[questionId] = optionId;
    _safeNotify();

    // Persist to local disk
    if (_submissionId != null) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('answers_$_submissionId', jsonEncode(_selectedAnswers));
    }
  }

  /// Clear response for current question
  Future<void> clearResponse(String questionId) async {
    _selectedAnswers.remove(questionId);
    _safeNotify();

    if (_submissionId != null) {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('answers_$_submissionId', jsonEncode(_selectedAnswers));
    }
  }

  /// Toggle Review Bookmark
  void toggleMarkForReview(String questionId) {
    if (_markedForReview.contains(questionId)) {
      _markedForReview.remove(questionId);
    } else {
      _markedForReview.add(questionId);
    }
    _safeNotify();
  }

  void jumpToQuestion(int index) {
    if (index >= 0 && index < _questions.length) {
      _currentIndex = index;
      _safeNotify();
    }
  }

  void nextQuestion() {
    if (_currentIndex < _questions.length - 1) {
      _currentIndex++;
      _safeNotify();
    }
  }

  void previousQuestion() {
    if (_currentIndex > 0) {
      _currentIndex--;
      _safeNotify();
    }
  }

  /// Concurrency-Safe Atomic Test Submission
  Future<TestResultModel?> submitTest() async {
    if (_isSubmitting || _submissionId == null) return null;
    _isSubmitting = true;
    _errorMessage = null;
    _countdownTimer?.cancel();
    _safeNotify();

    try {
      // Build batch answer array
      final answersPayload = _questions.map((q) {
        return {
          'question_id': q.id,
          'selected_option_id': _selectedAnswers[q.id],
        };
      }).toList();

      // Execute single atomic stored procedure inside PostgreSQL
      await SupabaseService.client.rpc('submit_and_grade_test', params: {
        'p_submission_id': _submissionId,
        'p_answers': answersPayload,
      });

      // Fetch evaluated review and score breakdown
      final reviewData = await SupabaseService.client.rpc(
        'get_submission_results',
        params: {'p_submission_id': _submissionId},
      );

      // Clean local storage cache
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('answers_$_submissionId');
      await prefs.remove('end_time_$_submissionId');

      final result = TestResultModel.fromJson(Map<String, dynamic>.from(reviewData));
      _submittedResult = result;
      _isSubmitting = false;
      _safeNotify();
      return result;
    } catch (e) {
      debugPrint('Submission failed: $e');
      _errorMessage = 'Submission failed: $e';
      _isSubmitting = false;
      _safeNotify();
      return null;
    }
  }

  @override
  void dispose() {
    _isDisposed = true;
    _countdownTimer?.cancel();
    super.dispose();
  }
}

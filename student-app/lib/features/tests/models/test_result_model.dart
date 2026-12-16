class SolutionOption {
  final String id;
  final String optionKey;
  final String optionText;
  final bool isCorrect;

  SolutionOption({
    required this.id,
    required this.optionKey,
    required this.optionText,
    required this.isCorrect,
  });

  factory SolutionOption.fromJson(Map<String, dynamic> json) {
    return SolutionOption(
      id: json['id'] as String,
      optionKey: json['option_key'] as String,
      optionText: json['option_text'] as String,
      isCorrect: json['is_correct'] as bool? ?? false,
    );
  }
}

class QuestionReviewItem {
  final String questionId;
  final String questionText;
  final double marks;
  final double negativeMarks;
  final String? selectedOptionId;
  final String? correctOptionId;
  final bool? isCorrect;
  final double awardedMarks;
  final List<SolutionOption> options;

  QuestionReviewItem({
    required this.questionId,
    required this.questionText,
    required this.marks,
    required this.negativeMarks,
    this.selectedOptionId,
    this.correctOptionId,
    this.isCorrect,
    required this.awardedMarks,
    required this.options,
  });

  factory QuestionReviewItem.fromJson(Map<String, dynamic> json) {
    return QuestionReviewItem(
      questionId: json['question_id'] as String,
      questionText: json['question_text'] as String,
      marks: (json['marks'] as num?)?.toDouble() ?? 4.0,
      negativeMarks: (json['negative_marks'] as num?)?.toDouble() ?? 1.0,
      selectedOptionId: json['selected_option_id'] as String?,
      correctOptionId: json['correct_option_id'] as String?,
      isCorrect: json['is_correct'] as bool?,
      awardedMarks: (json['awarded_marks'] as num?)?.toDouble() ?? 0.0,
      options: (json['options'] as List? ?? [])
          .map((opt) => SolutionOption.fromJson(Map<String, dynamic>.from(opt)))
          .toList(),
    );
  }
}

class TestResultModel {
  final String submissionId;
  final String testTitle;
  final double score;
  final int totalCorrect;
  final int totalIncorrect;
  final int totalUnattempted;
  final List<QuestionReviewItem> answers;

  TestResultModel({
    required this.submissionId,
    required this.testTitle,
    required this.score,
    required this.totalCorrect,
    required this.totalIncorrect,
    required this.totalUnattempted,
    required this.answers,
  });

  int get totalAttempted => totalCorrect + totalIncorrect;
  int get totalQuestions => totalCorrect + totalIncorrect + totalUnattempted;
  double get maxMarks => answers.fold(0.0, (sum, item) => sum + item.marks);

  factory TestResultModel.fromJson(Map<String, dynamic> json) {
    return TestResultModel(
      submissionId: json['submission_id'] as String,
      testTitle: json['test_title'] as String? ?? 'Mock Exam',
      score: (json['score'] as num?)?.toDouble() ?? 0.0,
      totalCorrect: json['total_correct'] as int? ?? 0,
      totalIncorrect: json['total_incorrect'] as int? ?? 0,
      totalUnattempted: json['total_unattempted'] as int? ?? 0,
      answers: (json['answers'] as List? ?? [])
          .map((ans) => QuestionReviewItem.fromJson(Map<String, dynamic>.from(ans)))
          .toList(),
    );
  }
}

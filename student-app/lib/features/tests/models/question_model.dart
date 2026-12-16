class OptionModel {
  final String id;
  final String optionKey;
  final String optionText;

  OptionModel({
    required this.id,
    required this.optionKey,
    required this.optionText,
  });

  factory OptionModel.fromJson(Map<String, dynamic> json) {
    return OptionModel(
      id: json['id'] as String,
      optionKey: json['option_key'] as String,
      optionText: json['option_text'] as String,
    );
  }
}

class QuestionModel {
  final String id;
  final int questionOrder;
  final String questionText;
  final String? imageUrl;
  final double marks;
  final double negativeMarks;
  final List<OptionModel> options;

  QuestionModel({
    required this.id,
    required this.questionOrder,
    required this.questionText,
    this.imageUrl,
    required this.marks,
    required this.negativeMarks,
    required this.options,
  });

  factory QuestionModel.fromJson(Map<String, dynamic> json) {
    return QuestionModel(
      id: json['id'] as String,
      questionOrder: json['question_order'] as int? ?? 1,
      questionText: json['question_text'] as String,
      imageUrl: json['image_url'] as String?,
      marks: (json['marks'] as num?)?.toDouble() ?? 4.0,
      negativeMarks: (json['negative_marks'] as num?)?.toDouble() ?? 1.0,
      options: (json['options'] as List? ?? [])
          .map((opt) => OptionModel.fromJson(Map<String, dynamic>.from(opt)))
          .toList(),
    );
  }
}

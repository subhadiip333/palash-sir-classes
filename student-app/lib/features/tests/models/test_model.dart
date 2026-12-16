class MockTestModel {
  final String id;
  final String title;
  final String? description;
  final int durationMinutes;
  final double totalMarks;
  final double passingMarks;
  final DateTime startsAt;
  final DateTime endsAt;
  final String status;

  MockTestModel({
    required this.id,
    required this.title,
    this.description,
    required this.durationMinutes,
    required this.totalMarks,
    required this.passingMarks,
    required this.startsAt,
    required this.endsAt,
    required this.status,
  });

  factory MockTestModel.fromJson(Map<String, dynamic> json) {
    return MockTestModel(
      id: json['id'] as String,
      title: json['title'] as String,
      description: json['description'] as String?,
      durationMinutes: json['duration_minutes'] as int? ?? 60,
      totalMarks: (json['total_marks'] as num?)?.toDouble() ?? 0.0,
      passingMarks: (json['passing_marks'] as num?)?.toDouble() ?? 0.0,
      startsAt: DateTime.parse(json['starts_at'] as String),
      endsAt: DateTime.parse(json['ends_at'] as String),
      status: json['status'] as String? ?? 'draft',
    );
  }

  bool get isAvailable {
    final now = DateTime.now();
    return status == 'published' && now.isAfter(startsAt) && now.isBefore(endsAt);
  }
}

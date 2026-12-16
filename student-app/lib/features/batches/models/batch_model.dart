class BatchModel {
  final String id;
  final String name;
  final String courseId;
  final String courseTitle;
  final String startDate;
  final String? endDate;
  final bool isActive;

  BatchModel({
    required this.id,
    required this.name,
    required this.courseId,
    required this.courseTitle,
    required this.startDate,
    this.endDate,
    required this.isActive,
  });

  factory BatchModel.fromJson(Map<String, dynamic> json) {
    return BatchModel(
      id: json['id'] as String,
      name: json['name'] as String,
      courseId: json['course_id'] as String,
      courseTitle: (json['courses'] != null && json['courses']['title'] != null)
          ? json['courses']['title'] as String
          : 'Enrolled Course',
      startDate: json['start_date'] as String,
      endDate: json['end_date'] as String?,
      isActive: json['is_active'] as bool? ?? true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'course_id': courseId,
      'courses': {'title': courseTitle},
      'start_date': startDate,
      'end_date': endDate,
      'is_active': isActive,
    };
  }
}

class LiveClassModel {
  final String id;
  final String title;
  final String roomId;
  final String batchId;
  final String subjectName;
  final String teacherName;
  final DateTime scheduledStart;
  final DateTime scheduledEnd;
  final bool isLive;
  final bool isEnded;

  LiveClassModel({
    required this.id,
    required this.title,
    required this.roomId,
    required this.batchId,
    required this.subjectName,
    required this.teacherName,
    required this.scheduledStart,
    required this.scheduledEnd,
    required this.isLive,
    required this.isEnded,
  });

  factory LiveClassModel.fromJson(Map<String, dynamic> json) {
    return LiveClassModel(
      id: json['id'] as String,
      title: json['title'] as String,
      roomId: json['room_id'] as String,
      batchId: json['batch_id'] as String,
      subjectName: json['subjects'] != null && json['subjects']['name'] != null
          ? json['subjects']['name'] as String
          : 'General Subject',
      teacherName: json['profiles'] != null && json['profiles']['full_name'] != null
          ? json['profiles']['full_name'] as String
          : 'Instructor',
      scheduledStart: DateTime.parse(json['scheduled_start'] as String),
      scheduledEnd: DateTime.parse(json['scheduled_end'] as String),
      isLive: json['is_live'] as bool? ?? false,
      isEnded: json['is_ended'] as bool? ?? false,
    );
  }
}

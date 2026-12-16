class RecordingModel {
  final String id;
  final String title;
  final String? description;
  final String playbackUrl;
  final String provider;
  final int? durationSeconds;
  final String subjectName;
  final DateTime createdAt;

  RecordingModel({
    required this.id,
    required this.title,
    this.description,
    required this.playbackUrl,
    required this.provider,
    this.durationSeconds,
    required this.subjectName,
    required this.createdAt,
  });

  factory RecordingModel.fromJson(Map<String, dynamic> json) {
    return RecordingModel(
      id: json['id'] as String,
      title: json['title'] as String,
      description: json['description'] as String?,
      playbackUrl: json['playback_url'] as String,
      provider: json['provider'] as String? ?? 'youtube_unlisted',
      durationSeconds: json['duration_seconds'] as int?,
      subjectName: json['subjects'] != null && json['subjects']['name'] != null
          ? json['subjects']['name'] as String
          : 'General',
      createdAt: DateTime.parse(json['created_at'] as String),
    );
  }
}

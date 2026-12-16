class NoteModel {
  final String id;
  final String title;
  final String fileUrl;
  final int fileSizeBytes;
  final int downloadCount;
  final String subjectName;
  final DateTime createdAt;

  NoteModel({
    required this.id,
    required this.title,
    required this.fileUrl,
    required this.fileSizeBytes,
    required this.downloadCount,
    required this.subjectName,
    required this.createdAt,
  });

  factory NoteModel.fromJson(Map<String, dynamic> json) {
    return NoteModel(
      id: json['id'] as String,
      title: json['title'] as String,
      fileUrl: json['file_r2_key'] as String,
      fileSizeBytes: json['file_size_bytes'] as int? ?? 0,
      downloadCount: json['download_count'] as int? ?? 0,
      subjectName: json['subjects'] != null && json['subjects']['name'] != null
          ? json['subjects']['name'] as String
          : 'General Study Material',
      createdAt: DateTime.parse(json['created_at'] as String),
    );
  }

  String get formattedSize {
    if (fileSizeBytes < 1024) return '$fileSizeBytes B';
    if (fileSizeBytes < 1024 * 1024) {
      return '${(fileSizeBytes / 1024).toStringAsFixed(1)} KB';
    }
    return '${(fileSizeBytes / (1024 * 1024)).toStringAsFixed(1)} MB';
  }
}

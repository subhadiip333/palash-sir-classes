import 'package:flutter/foundation.dart';
import 'package:url_launcher/url_launcher.dart';
import '../models/note_model.dart';

class NotesService {
  /// Opens the hosted PDF URL attached to a note.
  ///
  /// Notes are published as HTTPS links while Cloudflare R2 storage is not in
  /// use. The link host must allow students to open the document directly.
  static Future<bool> downloadAndOpenPdf(NoteModel note) async {
    final uri = Uri.tryParse(note.fileUrl.trim());
    if (uri == null || !{'https', 'http'}.contains(uri.scheme) || uri.host.isEmpty) {
      debugPrint('Note has no valid hosted PDF URL: ${note.id}');
      return false;
    }

    try {
      final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!opened) debugPrint('Could not open PDF URL for note: ${note.id}');
      return opened;
    } catch (e) {
      debugPrint('Could not open PDF URL: $e');
      return false;
    }
  }
}

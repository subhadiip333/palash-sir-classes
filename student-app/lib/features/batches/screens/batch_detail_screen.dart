import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../../core/services/supabase_service.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/app_widgets.dart';
import '../../auth/providers/auth_provider.dart';
import '../models/batch_model.dart';
import '../../live/models/live_class_model.dart';
import '../../live/screens/live_meeting_screen.dart';
import '../../recordings/models/recording_model.dart';
import '../../recordings/screens/video_player_screen.dart';
import '../../notes/models/note_model.dart';
import '../../notes/services/notes_service.dart';
import '../../tests/models/test_model.dart';
import '../../tests/screens/test_instructions_screen.dart';

class BatchDetailScreen extends StatefulWidget {
  final BatchModel batch;

  const BatchDetailScreen({super.key, required this.batch});

  @override
  State<BatchDetailScreen> createState() => _BatchDetailScreenState();
}

class _BatchDetailScreenState extends State<BatchDetailScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  List<LiveClassModel> _liveClasses = [];
  List<RecordingModel> _recordings = [];
  List<NoteModel> _notes = [];
  List<MockTestModel> _tests = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _loadBatchResources();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadBatchResources() async {
    setState(() => _isLoading = true);
    try {
      final batchId = widget.batch.id;

      final results = await Future.wait([
        SupabaseService.client
            .from('live_classes')
            .select('''
              id, title, room_id, batch_id, scheduled_start, scheduled_end, is_live, is_ended,
              subjects (name), profiles (full_name)
            ''')
            .eq('batch_id', batchId)
            .order('scheduled_start', ascending: false),
        SupabaseService.client
            .from('recordings')
            .select('''
              id, title, description, playback_url, provider, duration_seconds, created_at,
              subjects (name)
            ''')
            .eq('batch_id', batchId)
            .order('created_at', ascending: false),
        SupabaseService.client
            .from('notes')
            .select('''
              id, title, file_r2_key, file_size_bytes, download_count, created_at,
              subjects (name)
            ''')
            .eq('batch_id', batchId)
            .order('created_at', ascending: false),
        SupabaseService.client
            .from('mock_tests')
            .select('''
              id, title, description, duration_minutes, total_marks, passing_marks,
              starts_at, ends_at, status
            ''')
            .eq('batch_id', batchId)
            .eq('status', 'published')
            .order('created_at', ascending: false),
      ]);

      setState(() {
        _liveClasses = (results[0] as List)
            .map((item) => LiveClassModel.fromJson(Map<String, dynamic>.from(item)))
            .toList();

        _recordings = (results[1] as List)
            .map((item) => RecordingModel.fromJson(Map<String, dynamic>.from(item)))
            .toList();

        _notes = (results[2] as List)
            .map((item) => NoteModel.fromJson(Map<String, dynamic>.from(item)))
            .toList();

        _tests = (results[3] as List)
            .map((item) => MockTestModel.fromJson(Map<String, dynamic>.from(item)))
            .toList();

        _isLoading = false;
      });
    } catch (e) {
      debugPrint('Error loading batch data: $e');
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final studentName = context.watch<AuthProvider>().profile?['full_name'] ?? 'Student';

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.batch.name,
              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16),
            ),
            Text(
              widget.batch.courseTitle,
              style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded, size: 20),
            tooltip: 'Refresh batch content',
            onPressed: _loadBatchResources,
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          labelColor: AppColors.primary,
          unselectedLabelColor: AppColors.textMuted,
          indicatorColor: AppColors.primary,
          indicatorWeight: 2.5,
          labelStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
          tabs: [
            Tab(text: 'Live (${_liveClasses.length})'),
            Tab(text: 'Recordings (${_recordings.length})'),
            Tab(text: 'Notes (${_notes.length})'),
            Tab(text: 'Tests (${_tests.length})'),
          ],
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabController,
              children: [
                _buildLiveTab(studentName),
                _buildRecordingsTab(),
                _buildNotesTab(),
                _buildTestsTab(),
              ],
            ),
    );
  }

  Widget _buildLiveTab(String studentName) {
    if (_liveClasses.isEmpty) {
      return const AppEmptyState(
        icon: Icons.sensors_off_outlined,
        title: 'No Live Classes Scheduled',
        subtitle: 'When your instructor schedules a live lecture for this batch, it will appear here.',
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _liveClasses.length,
      itemBuilder: (context, i) {
        final item = _liveClasses[i];
        return ResponsiveContainer(
          maxWidth: 760,
          child: Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      StatusPill.neutral(item.subjectName),
                      if (item.isLive)
                        StatusPill.danger('LIVE NOW')
                      else if (item.isEnded)
                        StatusPill.neutral('Ended')
                      else
                        StatusPill.warning('Scheduled'),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    item.title,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      const Icon(Icons.person_outline, size: 14, color: AppColors.textMuted),
                      const SizedBox(width: 5),
                      Text(
                        'Instructor: ${item.teacherName}',
                        style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                      ),
                    ],
                  ),
                  if (!item.isEnded) ...[
                    const SizedBox(height: 14),
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton.icon(
                        onPressed: () {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => LiveMeetingScreen(
                                liveClass: item,
                                studentName: studentName,
                              ),
                            ),
                          );
                        },
                        icon: const Icon(Icons.video_call_rounded, size: 20),
                        label: const Text('Join Live Lecture'),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildRecordingsTab() {
    if (_recordings.isEmpty) {
      return const AppEmptyState(
        icon: Icons.video_library_outlined,
        title: 'No Recordings Available',
        subtitle: 'Past lecture videos uploaded by your instructor will appear here.',
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _recordings.length,
      itemBuilder: (context, i) {
        final rec = _recordings[i];
        return ResponsiveContainer(
          maxWidth: 760,
          child: Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              leading: Container(
                height: 44,
                width: 44,
                decoration: BoxDecoration(
                  color: AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.play_arrow_rounded, color: AppColors.primary, size: 26),
              ),
              title: Text(
                rec.title,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 14,
                  color: AppColors.textPrimary,
                ),
              ),
              subtitle: Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  '${rec.subjectName} · ${rec.createdAt.day}/${rec.createdAt.month}/${rec.createdAt.year}',
                  style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
              ),
              trailing: const Icon(Icons.chevron_right_rounded, color: AppColors.textMuted),
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => VideoPlayerScreen(recording: rec),
                  ),
                );
              },
            ),
          ),
        );
      },
    );
  }

  Widget _buildNotesTab() {
    if (_notes.isEmpty) {
      return const AppEmptyState(
        icon: Icons.description_outlined,
        title: 'No Study Notes Published',
        subtitle: 'PDF handouts and formula sheets for this batch will appear here.',
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _notes.length,
      itemBuilder: (context, i) {
        final note = _notes[i];
        return ResponsiveContainer(
          maxWidth: 760,
          child: Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              leading: Container(
                height: 44,
                width: 44,
                decoration: BoxDecoration(
                  color: AppColors.dangerSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.picture_as_pdf_rounded, color: AppColors.danger, size: 22),
              ),
              title: Text(
                note.title,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 14,
                  color: AppColors.textPrimary,
                ),
              ),
              subtitle: Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  '${note.subjectName} · ${note.formattedSize}',
                  style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
              ),
              trailing: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(0, 36),
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                ),
                icon: const Icon(Icons.download_rounded, size: 16, color: AppColors.primary),
                label: const Text('PDF', style: TextStyle(fontSize: 12)),
                onPressed: () async {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Preparing "${note.title}" download...')),
                  );
                  final opened = await NotesService.downloadAndOpenPdf(note);
                  if (!opened && context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Could not open this PDF link. Please contact your teacher.')),
                    );
                  }
                },
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildTestsTab() {
    if (_tests.isEmpty) {
      return const AppEmptyState(
        icon: Icons.quiz_outlined,
        title: 'No Mock Tests Available',
        subtitle: 'Published examinations for this batch will appear here when scheduled.',
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _tests.length,
      itemBuilder: (context, i) {
        final test = _tests[i];
        return ResponsiveContainer(
          maxWidth: 760,
          child: Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      StatusPill.brand('${test.durationMinutes} Mins'),
                      StatusPill.neutral('Pass: ${test.passingMarks} / ${test.totalMarks}'),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    test.title,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  if (test.description != null && test.description!.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      test.description!,
                      style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                    ),
                  ],
                  const SizedBox(height: 14),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => TestInstructionsScreen(test: test),
                          ),
                        );
                      },
                      icon: const Icon(Icons.play_circle_outline_rounded, size: 18),
                      label: const Text('Open Examination'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

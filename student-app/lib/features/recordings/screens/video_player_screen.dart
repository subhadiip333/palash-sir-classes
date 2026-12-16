import 'package:flutter/material.dart';
import 'package:youtube_player_flutter/youtube_player_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/app_widgets.dart';
import '../models/recording_model.dart';

class VideoPlayerScreen extends StatefulWidget {
  final RecordingModel recording;

  const VideoPlayerScreen({super.key, required this.recording});

  @override
  State<VideoPlayerScreen> createState() => _VideoPlayerScreenState();
}

class _VideoPlayerScreenState extends State<VideoPlayerScreen> {
  YoutubePlayerController? _youtubeController;
  bool _isYouTube = false;

  @override
  void initState() {
    super.initState();
    _setupPlayer();
  }

  void _setupPlayer() {
    final url = widget.recording.playbackUrl;
    final videoId = YoutubePlayer.convertUrlToId(url);

    if (videoId != null && widget.recording.provider == 'youtube_unlisted') {
      _isYouTube = true;
      _youtubeController = YoutubePlayerController(
        initialVideoId: videoId,
        flags: const YoutubePlayerFlags(
          autoPlay: true,
          mute: false,
          enableCaption: true,
          controlsVisibleAtStart: true,
        ),
      );
    }
  }

  @override
  void dispose() {
    _youtubeController?.dispose();
    super.dispose();
  }

  void _launchDirectUrl() async {
    final uri = Uri.parse(widget.recording.playbackUrl);
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.textPrimary,
        foregroundColor: Colors.white,
        shape: const Border(bottom: BorderSide(color: Color(0xFF1E293B), width: 1)),
        title: Text(
          widget.recording.title,
          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.open_in_new_rounded, size: 20),
            tooltip: 'Open externally',
            onPressed: _launchDirectUrl,
          ),
        ],
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          child: ResponsiveContainer(
            maxWidth: 900,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Theater Video Player Frame
                Container(
                  color: Colors.black,
                  child: AspectRatio(
                    aspectRatio: 16 / 9,
                    child: _isYouTube && _youtubeController != null
                        ? YoutubePlayer(
                            controller: _youtubeController!,
                            showVideoProgressIndicator: true,
                            progressIndicatorColor: AppColors.primary,
                            progressColors: const ProgressBarColors(
                              playedColor: AppColors.primary,
                              handleColor: Color(0xFF818CF8),
                            ),
                          )
                        : Container(
                            color: AppColors.textPrimary,
                            child: Center(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Icon(
                                    Icons.play_circle_outline_rounded,
                                    size: 52,
                                    color: Colors.white70,
                                  ),
                                  const SizedBox(height: 12),
                                  const Text(
                                    'Cloudflare R2 / External Video Stream',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  const SizedBox(height: 16),
                                  ElevatedButton.icon(
                                    onPressed: _launchDirectUrl,
                                    icon: const Icon(Icons.play_arrow_rounded),
                                    label: const Text('Open Video Stream'),
                                  ),
                                ],
                              ),
                            ),
                          ),
                  ),
                ),

                // Video Details Card
                Padding(
                  padding: const EdgeInsets.all(20),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              StatusPill.brand(widget.recording.subjectName),
                              const SizedBox(width: 10),
                              Text(
                                'Recorded ${widget.recording.createdAt.day}/${widget.recording.createdAt.month}/${widget.recording.createdAt.year}',
                                style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            widget.recording.title,
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -0.3,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 16),
                          const Divider(),
                          const SizedBox(height: 14),
                          const Text(
                            'Lecture Notes & Summary',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                              color: AppColors.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            widget.recording.description?.isNotEmpty == true
                                ? widget.recording.description!
                                : 'No additional description provided for this lecture.',
                            style: const TextStyle(
                              fontSize: 13,
                              color: AppColors.textSecondary,
                              height: 1.55,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

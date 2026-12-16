import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/theme/app_theme.dart';
import '../models/live_class_model.dart';

class LiveMeetingScreen extends StatefulWidget {
  final LiveClassModel liveClass;
  final String studentName;

  const LiveMeetingScreen({
    super.key,
    required this.liveClass,
    required this.studentName,
  });

  @override
  State<LiveMeetingScreen> createState() => _LiveMeetingScreenState();
}

class _LiveMeetingScreenState extends State<LiveMeetingScreen> {
  WebViewController? _controller;
  bool _isLoading = !kIsWeb;
  bool _hasError = false;
  bool _cameraPermissionGranted = false;
  bool _microphonePermissionGranted = false;

  Uri get _jitsiUri {
    final encodedName = Uri.encodeComponent(widget.studentName);
    return Uri.parse(
      'https://meet.jit.si/${widget.liveClass.roomId}'
      '#config.startWithAudioMuted=false'
      '&config.startWithVideoMuted=false'
      '&config.prejoinPageEnabled=false'
      '&config.disableDeepLinking=true'
      // Keep one large presentation/speaker stage; other participants remain
      // in the side filmstrip, where a tap selects a different shared screen.
      '&config.disableTileView=true'
      '&config.filmstrip.disableStageFilmstrip=true'
      '&userInfo.displayName="$encodedName"',
    );
  }

  @override
  void initState() {
    super.initState();
    if (!kIsWeb) {
      _initJitsiWebView();
    }
  }

  Future<void> _initJitsiWebView() async {
    final permissionResults = await [
      Permission.camera,
      Permission.microphone,
    ].request();
    _cameraPermissionGranted =
        permissionResults[Permission.camera]?.isGranted ?? false;
    _microphonePermissionGranted =
        permissionResults[Permission.microphone]?.isGranted ?? false;

    if (!mounted) return;

    if (!_cameraPermissionGranted || !_microphonePermissionGranted) {
      final missing = [
        if (!_cameraPermissionGranted) 'camera',
        if (!_microphonePermissionGranted) 'microphone',
      ].join(' and ');
      final needsSettings = permissionResults.values.any(
        (status) => status.isPermanentlyDenied || status.isRestricted,
      );
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content:
              Text('Allow $missing access in app settings to use it in class.'),
          action: needsSettings
              ? SnackBarAction(label: 'Settings', onPressed: openAppSettings)
              : null,
          duration: const Duration(seconds: 5),
        ),
      );
    }

    final controller = WebViewController();
    await controller.setJavaScriptMode(JavaScriptMode.unrestricted);
    await controller.setBackgroundColor(const Color(0xFF0F172A));

    if (controller.platform is AndroidWebViewController) {
      await (controller.platform as AndroidWebViewController)
          .setOnPlatformPermissionRequest((request) {
        final needsCamera = request.types.any((type) => type.name == 'camera');
        final needsMicrophone =
            request.types.any((type) => type.name == 'microphone');
        final canGrant = (!needsCamera || _cameraPermissionGranted) &&
            (!needsMicrophone || _microphonePermissionGranted);
        if (canGrant) {
          request.grant();
        } else {
          request.deny();
        }
      });
    }

    await controller.setNavigationDelegate(NavigationDelegate(
      onPageStarted: (String url) {
        setState(() {
          _isLoading = true;
          _hasError = false;
        });
      },
      onPageFinished: (String url) {
        setState(() => _isLoading = false);
      },
      onWebResourceError: (WebResourceError error) {
        debugPrint('Jitsi WebView error: ${error.description}');
        setState(() {
          _isLoading = false;
          _hasError = true;
        });
      },
    ));
    setState(() {
      _controller = controller;
      _isLoading = true;
    });
    await controller.loadRequest(_jitsiUri);
  }

  void _openInExternalBrowser() async {
    if (await canLaunchUrl(_jitsiUri)) {
      await launchUrl(_jitsiUri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.textPrimary,
      appBar: AppBar(
        backgroundColor: AppColors.textPrimary,
        foregroundColor: Colors.white,
        shape: const Border(
            bottom: BorderSide(color: Color(0xFF1E293B), width: 1)),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.liveClass.title,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
            ),
            Text(
              '${widget.liveClass.subjectName} · Live Class',
              style: const TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
            ),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.open_in_new_rounded,
                color: Colors.white, size: 20),
            tooltip: 'Open in Chrome / Jitsi App',
            onPressed: _openInExternalBrowser,
          ),
        ],
      ),
      body: Stack(
        children: [
          if (kIsWeb)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 420),
                  child: Container(
                    padding: const EdgeInsets.all(28),
                    decoration: BoxDecoration(
                      color: const Color(0xFF1E293B),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: const Color(0xFF334155)),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          height: 56,
                          width: 56,
                          decoration: BoxDecoration(
                            color: AppColors.primary.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: const Icon(
                            Icons.video_call_rounded,
                            size: 30,
                            color: Color(0xFF818CF8),
                          ),
                        ),
                        const SizedBox(height: 18),
                        const Text(
                          'Live Stage Ready',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 8),
                        const Text(
                          'Embedded WebView runs natively on Android & iOS. In browser preview, launch the live room in a new tab.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: Color(0xFF94A3B8),
                            fontSize: 13,
                            height: 1.45,
                          ),
                        ),
                        const SizedBox(height: 22),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton.icon(
                            onPressed: _openInExternalBrowser,
                            icon:
                                const Icon(Icons.open_in_new_rounded, size: 18),
                            label: const Text('Join Live Class in New Tab'),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            )
          else if (!_hasError && _controller != null)
            WebViewWidget(controller: _controller!)
          else
            Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 380),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(
                        Icons.signal_wifi_connected_no_internet_4,
                        size: 48,
                        color: Colors.amber,
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Could not connect inside WebView',
                        style: TextStyle(
                            color: Colors.white,
                            fontWeight: FontWeight.w700,
                            fontSize: 16),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Join the live lecture directly through your mobile browser or Jitsi Meet app.',
                        textAlign: TextAlign.center,
                        style:
                            TextStyle(color: Color(0xFF94A3B8), fontSize: 13),
                      ),
                      const SizedBox(height: 20),
                      ElevatedButton.icon(
                        onPressed: _openInExternalBrowser,
                        icon: const Icon(Icons.launch),
                        label: const Text('Open in Browser / Jitsi App'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          if (_isLoading)
            Container(
              color: AppColors.textPrimary,
              child: const Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircularProgressIndicator(color: Color(0xFF818CF8)),
                    SizedBox(height: 16),
                    Text(
                      'Connecting to Live Stage...',
                      style: TextStyle(
                          color: Colors.white,
                          fontSize: 14,
                          fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

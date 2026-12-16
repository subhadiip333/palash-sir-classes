import 'package:flutter/foundation.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

@pragma('vm:entry-point')
Future<void> _firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await Firebase.initializeApp();
  debugPrint('FCM background message received: ${message.messageId}');
}

class NotificationService {
  static final FlutterLocalNotificationsPlugin _localNotifications =
      FlutterLocalNotificationsPlugin();

  static const AndroidNotificationChannel _channel = AndroidNotificationChannel(
    'batch_alerts_channel',
    'Batch Class & Exam Alerts',
    description: 'Notifications for live classes, recordings, notes, and tests.',
    importance: Importance.high,
  );

  static Future<void> initialize() async {
    try {
      await Firebase.initializeApp();

      FirebaseMessaging.onBackgroundMessage(_firebaseMessagingBackgroundHandler);

      // Request Android 13+ permission
      final messaging = FirebaseMessaging.instance;
      final settings = await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      debugPrint('FCM Notification permission status: ${settings.authorizationStatus}');

      // Initialize local notifications channel
      const initSettings = InitializationSettings(
        android: AndroidInitializationSettings('@mipmap/ic_launcher'),
      );
      await _localNotifications.initialize(initSettings);

      await _localNotifications
          .resolvePlatformSpecificImplementation<
              AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(_channel);

      // Handle foreground messages
      FirebaseMessaging.onMessage.listen((RemoteMessage message) {
        final notification = message.notification;
        final android = message.notification?.android;

        if (notification != null && android != null && !kIsWeb) {
          _localNotifications.show(
            notification.hashCode,
            notification.title,
            notification.body,
            NotificationDetails(
              android: AndroidNotificationDetails(
                _channel.id,
                _channel.name,
                channelDescription: _channel.description,
                icon: '@mipmap/ic_launcher',
                importance: Importance.max,
                priority: Priority.high,
              ),
            ),
          );
        }
      });
    } catch (e) {
      debugPrint('NotificationService initialization note: $e');
      // Graceful fallback if Google services JSON is not yet added in local dev
    }
  }

  /// Subscribe device to a batch notification topic
  /// $0 Cost: 1 broadcast reaches all 150 students simultaneously!
  static Future<void> subscribeToBatchTopic(String batchId) async {
    try {
      final topic = 'batch_$batchId';
      await FirebaseMessaging.instance.subscribeToTopic(topic);
      debugPrint('Successfully subscribed to FCM topic: $topic');
    } catch (e) {
      debugPrint('Could not subscribe to topic: $e');
    }
  }

  /// Unsubscribe device when student leaves or is removed from batch
  static Future<void> unsubscribeFromBatchTopic(String batchId) async {
    try {
      final topic = 'batch_$batchId';
      await FirebaseMessaging.instance.unsubscribeFromTopic(topic);
      debugPrint('Unsubscribed from FCM topic: $topic');
    } catch (e) {
      debugPrint('Could not unsubscribe from topic: $e');
    }
  }
}

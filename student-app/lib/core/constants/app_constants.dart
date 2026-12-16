class AppConstants {
  // Configured with your active Supabase project credentials
  static const String supabaseUrl = String.fromEnvironment(
    'SUPABASE_URL',
    defaultValue: 'https://znrnvqjdiehczxhpowpt.supabase.co',
  );

  static const String supabaseAnonKey = String.fromEnvironment(
    'SUPABASE_ANON_KEY',
    defaultValue: 'sb_publishable_jab5d_-hprLnq9Q8_4Pi7w_QgUt8pWl',
  );

  // App Identity
  static const String appName = 'Palash Sir Classes';
  static const String supportEmail = 'support@palashclasses.com';
  static const String deletionPortalUrl = 'https://palashsirclasses.com/delete-account';

  // Cache expiration limits (to minimize Supabase queries)
  static const Duration batchCacheExpiry = Duration(minutes: 30);
  static const Duration contentCacheExpiry = Duration(minutes: 15);
}

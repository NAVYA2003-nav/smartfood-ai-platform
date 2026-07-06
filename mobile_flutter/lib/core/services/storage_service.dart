import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../constants.dart';

class StorageService {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  static Future<void> saveToken(String token) =>
      _storage.write(key: AppConstants.kAccessToken, value: token);

  static Future<String?> getToken() =>
      _storage.read(key: AppConstants.kAccessToken);

  static Future<void> deleteToken() =>
      _storage.delete(key: AppConstants.kAccessToken);

  static Future<void> saveUser(String json) =>
      _storage.write(key: AppConstants.kUser, value: json);

  static Future<String?> getUser() =>
      _storage.read(key: AppConstants.kUser);

  static Future<void> clear() => _storage.deleteAll();
}

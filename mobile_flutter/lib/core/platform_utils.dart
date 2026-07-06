import 'dart:io';
import 'package:flutter/foundation.dart';

/// Central platform detection used throughout the app to gate
/// platform-specific features (Google Maps, camera, FCM, etc.).
class PlatformUtils {
  PlatformUtils._();

  static bool get isAndroid => !kIsWeb && Platform.isAndroid;
  static bool get isIOS     => !kIsWeb && Platform.isIOS;
  static bool get isWindows => !kIsWeb && Platform.isWindows;
  static bool get isMacOS   => !kIsWeb && Platform.isMacOS;
  static bool get isLinux   => !kIsWeb && Platform.isLinux;

  static bool get isMobile  => isAndroid || isIOS;
  static bool get isDesktop => isWindows || isMacOS || isLinux;

  /// Google Maps Flutter only supports Android and iOS.
  static bool get supportsMaps => isMobile;

  /// Firebase Cloud Messaging only supports Android and iOS.
  static bool get supportsFCM => isMobile;

  /// image_picker works on Android/iOS; file_picker is used on desktop.
  static bool get usesImagePicker => isMobile;
  static bool get usesFilePicker  => isDesktop;

  /// GPS via geolocator works on all platforms; background location is
  /// Android/iOS only.
  static bool get supportsBackgroundLocation => isMobile;
}

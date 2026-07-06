#!/usr/bin/env bash
set -e

echo "============================================"
echo " SmartFood AI - Build APK"
echo "============================================"

command -v flutter >/dev/null 2>&1 || {
  echo "[ERROR] Flutter not found in PATH."
  echo "Install: https://docs.flutter.dev/get-started/install"
  exit 1
}

echo "[1/4] Getting dependencies..."
flutter pub get

echo "[2/4] Building release APK..."
flutter build apk --release --dart-define=BASE_URL=http://10.0.2.2:5000/api

echo "[3/4] Copying APK to backend/uploads/app/..."
mkdir -p ../backend/uploads/app
cp build/app/outputs/flutter-apk/app-release.apk ../backend/uploads/app/SmartFoodAI.apk

echo "[4/4] Done!"
echo "APK: backend/uploads/app/SmartFoodAI.apk"
echo ""
echo "Install on device:"
echo "  adb install build/app/outputs/flutter-apk/app-release.apk"
echo "============================================"

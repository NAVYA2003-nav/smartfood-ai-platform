@echo off
echo ============================================
echo  SmartFood AI - Build APK
echo ============================================

REM Ensure Flutter is on PATH
where flutter >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Flutter not found in PATH.
    echo Please install Flutter SDK: https://docs.flutter.dev/get-started/install/windows
    exit /b 1
)

echo [1/4] Getting dependencies...
flutter pub get
if %ERRORLEVEL% NEQ 0 ( echo [ERROR] pub get failed & exit /b 1 )

echo [2/4] Building release APK...
flutter build apk --release --dart-define=BASE_URL=http://10.0.2.2:5000/api
if %ERRORLEVEL% NEQ 0 ( echo [ERROR] Build failed & exit /b 1 )

echo [3/4] Copying APK to backend/uploads/app/...
if not exist "..\backend\uploads\app" mkdir "..\backend\uploads\app"
copy /Y "build\app\outputs\flutter-apk\app-release.apk" "..\backend\uploads\app\SmartFoodAI.apk"
if %ERRORLEVEL% NEQ 0 ( echo [ERROR] Copy failed & exit /b 1 )

echo [4/4] Done!
echo APK is available at: backend\uploads\app\SmartFoodAI.apk
echo.
echo To install on a connected Android device:
echo   adb install build\app\outputs\flutter-apk\app-release.apk
echo ============================================

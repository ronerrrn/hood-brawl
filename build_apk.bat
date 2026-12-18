@echo off
setlocal
set JAVA_HOME=D:\DevTools\jdk-21
set ANDROID_HOME=D:\DevTools\android-sdk
set GRADLE_USER_HOME=D:\DevTools\gradle-home
set PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\platform-tools;%PATH%

echo Copying web files to www\...
if not exist www mkdir www
for %%F in (index.html style.css game.js ui.js brawlers.config.js brawlers.js audio.js three.min.js) do (
  copy /Y "%%F" "www\%%F" >nul
)

echo Syncing Capacitor Android...
call npx cap sync android

echo Building APK...
pushd android
call gradlew.bat assembleDebug --no-daemon
popd

copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "HoodBrawl.apk" >nul
echo Done! HoodBrawl.apk updated.
pause

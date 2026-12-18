// Кроссплатформенная сборка Android APK через Capacitor (аналог build_apk.bat)
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const WWW_DIR = path.join(ROOT, 'www');
const ANDROID_DIR = path.join(ROOT, 'android');

const WEB_FILES = [
  'index.html',
  'style.css',
  'game.js',
  'ui.js',
  'brawlers.config.js',
  'brawlers.js',
  'audio.js',
  'three.min.js'
];

if (!fs.existsSync(WWW_DIR)) fs.mkdirSync(WWW_DIR, { recursive: true });

console.log('Copying web files to www/...');
for (const file of WEB_FILES) {
  fs.copyFileSync(path.join(ROOT, file), path.join(WWW_DIR, file));
}

const env = { ...process.env };
if (process.platform === 'win32') {
  if (!env.JAVA_HOME && fs.existsSync('D:\\DevTools\\jdk-21')) env.JAVA_HOME = 'D:\\DevTools\\jdk-21';
  if (!env.ANDROID_HOME && fs.existsSync('D:\\DevTools\\android-sdk')) env.ANDROID_HOME = 'D:\\DevTools\\android-sdk';
  if (!env.GRADLE_USER_HOME && fs.existsSync('D:\\DevTools\\gradle-home')) env.GRADLE_USER_HOME = 'D:\\DevTools\\gradle-home';
}

console.log('Syncing Capacitor Android...');
execSync('npx cap sync android', { cwd: ROOT, stdio: 'inherit', env });

const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
console.log('Building APK...');
execSync(`${gradlew} assembleDebug --no-daemon`, { cwd: ANDROID_DIR, stdio: 'inherit', env });

const apkSrc = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const apkDst = path.join(ROOT, 'HoodBrawl.apk');
if (fs.existsSync(apkSrc)) {
  fs.copyFileSync(apkSrc, apkDst);
  console.log('Done! HoodBrawl.apk updated.');
}

// Кроссплатформенная сборка Android APK через Capacitor (собирает Vite dist/ и копирует в www/)
// Поддерживает флаг --copy-only (пропускает Capacitor sync и Gradle APK-сборку).
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const WWW_DIR = path.join(ROOT, 'www');
const ANDROID_DIR = path.join(ROOT, 'android');
const copyOnly = process.argv.includes('--copy-only');

console.log('Building Vite bundle (dist/)...');
execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });

if (!fs.existsSync(DIST_DIR)) {
  throw new Error('Vite build failed: dist/ directory was not generated.');
}

console.log('Refreshing www/ from dist/...');
fs.rmSync(WWW_DIR, { recursive: true, force: true });
fs.cpSync(DIST_DIR, WWW_DIR, { recursive: true });

if (copyOnly) {
  console.log('Done (--copy-only)! www/ updated from dist/.');
  process.exit(0);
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

# Google Play Store Setup (`com.kite.game.basant.wali.game.festival`)

This project is pre-configured with **Capacitor** (`package.json` and `capacitor.config.json`) pointing to the `www/` web root.

## 1. Test Locally in Browser
You can test the game right now using Python's built-in server:
```powershell
cd www
python -m http.server 8080
```
Then open `http://localhost:8080` in Chrome/Edge (or press `F12` -> Device Toolbar to test mobile landscape touch controls).

## 2. Build Android Project for Google Play
Install **Node.js (LTS)** and **Android Studio** (with Android SDK), then run inside this folder:
```powershell
npm install
npx cap add android
npx cap sync android
npx cap open android
```

## 3. Configure Landscape & Generate Signed `.aab`
In Android Studio (`android/`):
1. Open `android/app/src/main/AndroidManifest.xml` and add `android:screenOrientation="landscape"` to `<activity android:name=".MainActivity" ...>`.
2. Update app icons in `android/app/src/main/res/mipmap-*` (or use Android Studio **Image Asset** wizard).
3. Go to **Build > Generate Signed Bundle / APK... > Android App Bundle (`.aab`)**.
4. Create or select your upload keystore, build the **release** `.aab`, and upload it to **Google Play Console** under `com.kite.game.basant.wali.game.festival`.

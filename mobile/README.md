# MetroMany Android app

This is a separate native Expo React Native app. The web frontend is not changed. It reuses the existing Bun/Node backend API.

## Local phone testing

1. Keep the backend running on port `4002` (`bun src/server.ts 4002`).
2. Set `EXPO_PUBLIC_API_URL` to the computer's Wi-Fi IPv4 address, for example `http://192.168.1.86:4002`.
3. Install Expo Go on the Android phone.
4. Run `npm start` and scan the QR code while the phone and computer are on the same Wi-Fi.

## Installable APK without Android Studio

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android --profile preview
```

The EAS build page provides an installable APK link. For Play Store publishing use the `production` profile to create an AAB.

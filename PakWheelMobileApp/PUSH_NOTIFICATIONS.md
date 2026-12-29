# Push Notifications — Physical Device Checklist

System-tray (lock screen / notification shade) remote pushes require a **real device** and an **EAS development or production build**. Expo Go does **not** reliably deliver Android remote pushes.

## Prerequisites (EAS / Expo dashboard)

1. **EAS project** — already configured (`extra.eas.projectId` in `app.json`).
2. **Android FCM credentials**
   - Create a Firebase project for `com.nextgminds.spareparts`
   - Download `google-services.json` and upload FCM server key / service account in [Expo credentials](https://expo.dev/accounts/mooman656/projects/SparePartsApp/credentials) (or `eas credentials`)
3. **iOS APNs key**
   - Create an Apple Push Notifications key in Apple Developer
   - Upload to Expo credentials for this project
   - Production / TestFlight builds use **production** APS environment (EAS manages this; local entitlements may show `development` for debug builds)

## Build & install

```bash
cd SparePartsApp
# Android
eas build --profile preview --platform android
# iOS (device)
eas build --profile preview --platform ios
```

Install the build on a physical phone. Do **not** use Expo Go for this verification.

## App-side registration flow

1. Open the app → allow notification permission when prompted
2. Log in (email / Google / Apple)
3. Confirm token sync:
   - App calls `POST /api/auth/push-token` after login and on AppState `active`
   - In MongoDB, the user document should have a non-null `expoPushToken` like `ExponentPushToken[...]`

## Admin broadcast test

1. In Admin Panel → Notifications → create a notification (audience: all / users / merchants as appropriate)
2. With the phone **locked** or the app **backgrounded / force-closed**, confirm:
   - OS notification appears in the shade / lock screen
   - Sound / vibration (device settings permitting)
3. Tap the notification → app opens to notification detail (or inbox)
4. Admin API response `push.sentTo` should be > 0; check server logs if `clearedTokens` / `errors` appear

## Local review reminder (separate path)

Shop Details → Directions schedules a **local** notification after ~20 minutes (`REVIEW_REMINDER`). That does not depend on Expo Push / FCM, but still needs OS notification permission and the Android `default` channel.

## Common failure modes

| Symptom | Likely cause |
|---------|----------------|
| `push.sentTo: 0` | User never registered token (not logged in / permission denied) |
| Token saved but no tray alert | Missing FCM/APNs credentials in Expo |
| Works in foreground only | Expected for local badge sound; remote tray needs Expo Push credentials |
| Android 13+ silent | `POST_NOTIFICATIONS` not granted — check Settings → Apps → SpareParts |
| Stale device | Backend clears `DeviceNotRegistered` tokens on send — user must open app again to re-register |

## Relevant code

- Mobile: `src/services/pushTokenService.js`, `App.js`, `src/context/AuthContext.jsx`
- Backend: `src/modules/notifications/notification.controller.js` (`sendExpoPushNotifications`)
- Native: `android/.../AndroidManifest.xml` (`POST_NOTIFICATIONS`), `ios/.../Info.plist` (`UIBackgroundModes` / `remote-notification`)

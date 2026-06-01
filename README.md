# THE STAFF - Gratitude Journal

A shepherd's journal of gratitude. Record your blessings, track answered prayers, and share with family.

"Your rod and your staff, they comfort me." — Psalm 23:4

## Project Overview

THE STAFF is a digital gratitude journal designed to help users cultivate a heart of thanksgiving. It features:
- Daily gratitude logging with categories and photos
- Verse of the Day integration
- Prayer request tracking (Active vs. Answered)
- Insights and analytics (Consistency, Word Clouds, Seasons)
- PDF Export for printing journals
- Customizable themes and settings

## Tech Stack

This project is built with:
- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Supabase

## Getting Started

To run this project locally:

1. Clone the repository
   ```sh
   git clone <YOUR_GIT_URL>
   ```

2. Install dependencies
   ```sh
   npm install
   ```

3. Start the development server
   ```sh
   npm run dev
   ```

## Google Sign-In (Android + iOS + Supabase)

Native Google sign-in requires a Google Web Client ID for token exchange with Supabase.

1. Add these to your local `.env`:
   ```sh
   VITE_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
   VITE_GOOGLE_IOS_CLIENT_ID=your-ios-client-id.apps.googleusercontent.com
   VITE_GOOGLE_ANDROID_CLIENT_ID=your-android-client-id.apps.googleusercontent.com
   ```
2. Ensure the same Web Client ID is allowed in Supabase Auth provider settings for Google.
3. Ensure your Android app SHA-1/SHA-256 fingerprints are registered in Google Cloud Console for your Android OAuth client.
4. For iOS native Google SDK, set `GOOGLE_REVERSED_CLIENT_ID` in `ios/debug.xcconfig` to the iOS URL scheme value from Google Cloud Console (or `GoogleService-Info.plist`).
5. Rebuild and sync native assets after changing auth env/config:
   ```sh
   npm run build
   npx cap sync android
   npm run cap:sync:ios
   ```

If account selection appears but sign-in fails, it usually means one of these is mismatched: Web Client ID, SHA fingerprints, or stale Android assets not re-synced after config changes.

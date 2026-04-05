# THE STAFF - Android & iOS Release Checklist

## ✅ Completed (In Codebase)

### Android Configuration
- [x] Package ID: `com.thestaffjournal.app`
- [x] App Name: "TheStaff"
- [x] Version management via `version.properties` (v1.0.0 build 1)
- [x] AndroidManifest.xml permissions declared
- [x] ProGuard rules configured for Capacitor
- [x] Deep link intent filters added (auth, OAuth)
- [x] Network security config (HTTPS required in production)
- [x] Splash screen and status bar configured
- [x] App icons present (all resolutions)

### iOS Configuration
- [x] Bundle ID: `com.thestaffjournal.app`
- [x] Display Name: "TheStaff" (fixed)
- [x] Info.plist permissions (Camera, Photo Library)
- [x] App icon and splash screen assets
- [x] Native plugin configurations

### App Features
- [x] Privacy Policy page at `/privacy`
- [x] Terms of Service page at `/terms`
- [x] Settings links to Privacy/Terms
- [x] Contact email: support@thestaff.app
- [x] All Capacitor plugins installed
- [x] Native camera, share, haptics integrated
- [x] Platform detection working

---

## ⚠️ CRITICAL - Must Complete Before Submission

### 1. Firebase Cloud Messaging (Push Notifications)

**Status:** ❌ MISSING - google-services.json not configured

**What to do:**
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Add an Android app with package name: `com.thestaffjournal.app`
4. Download `google-services.json`
5. Place it in: `android/app/google-services.json`
6. For iOS: Add APNs authentication key in Firebase console

**Why it's critical:**
- Push notifications won't work without this
- App builds without it, but users won't receive reminders
- Play Store reviewers may test notifications

---

### 2. App Signing & Release Build

**Status:** ❌ NOT CONFIGURED

**What to do:**

#### Create Android Keystore
```bash
keytool -genkey -v -keystore thestaff-release-key.jks \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -alias thestaff-key
```

#### Add to `android/gradle.properties` (or use env vars)
```properties
RELEASE_STORE_FILE=../thestaff-release-key.jks
RELEASE_STORE_PASSWORD=YourStorePassword
RELEASE_KEY_ALIAS=thestaff-key
RELEASE_KEY_PASSWORD=YourKeyPassword
```

**IMPORTANT:** Never commit the keystore or passwords to git!

#### Build Release APK/AAB
```bash
cd android
./gradlew bundleRelease  # For Play Store (AAB)
# or
./gradlew assembleRelease  # For APK
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`

---

### 3. Screenshots for Play Store

**Status:** ❌ NOT CAPTURED

**Required:** 2-8 screenshots (phone)

**Recommended screens to capture:**
1. Today page with Verse of the Day
2. Gratitude entry form with photo
3. Staff visualization page
4. Insights/Analytics view
5. Achievements page
6. Family group view

**Dimensions:**
- Aspect ratio: 16:9 or 9:16
- Min: 320px, Max: 3840px
- PNG or JPG format

**How to capture:**
```bash
# On Android emulator/device
npx cap run android

# Use Android Studio's screenshot tool
# Or device screenshot button
```

**Where to place:**
- Keep locally for Play Console upload
- (Play Store screenshots are uploaded via web console, not included in build)

---

### 4. Feature Graphic

**Status:** ✅ Created at `public/play-store/feature-graphic.png`

**Verify:**
- Size: 1024 x 500 px
- Format: PNG or JPG
- No transparency
- Looks good when scaled

---

### 5. App Store Connect (iOS)

**Status:** ❌ NOT CONFIGURED

**What to do:**
1. Join Apple Developer Program ($99/year)
2. Create App ID in [Apple Developer Portal](https://developer.apple.com/)
3. Create App in [App Store Connect](https://appstoreconnect.apple.com/)
4. Configure provisioning profiles in Xcode
5. Add app capabilities:
   - Push Notifications
   - Associated Domains (for deep links)
6. Build archive in Xcode and upload

---

### 6. Test the Release Build

**Before submitting:**

#### Android Testing
```bash
# Install release build on device
adb install android/app/build/outputs/apk/release/app-release.apk

# Test checklist:
- [ ] App launches successfully
- [ ] Authentication (sign up, sign in, sign out)
- [ ] Camera permission and photo capture
- [ ] Microphone permission and audio recording
- [ ] Push notification permission request
- [ ] Deep links work (email verification)
- [ ] All pages navigate correctly
- [ ] Offline functionality works
- [ ] Data syncs to cloud
- [ ] Privacy/Terms pages load
```

#### iOS Testing
- [ ] Test on TestFlight before public release
- [ ] Verify all permissions dialogs appear
- [ ] Test on different iPhone models
- [ ] Verify Face ID/Touch ID (if used)
- [ ] Check dark mode appearance

---

## 📝 Play Store Submission Steps

1. **Create Play Console Account**
   - Pay $25 one-time registration fee
   - Complete merchant profile

2. **Create App**
   - App name: THE STAFF - Gratitude Journal
   - Default language: English (United States)
   - App type: App
   - Free or Paid: Free

3. **Store Listing**
   - Short description: (from PLAY_STORE_LISTING.md)
   - Full description: (from PLAY_STORE_LISTING.md)
   - App icon: 512x512 PNG
   - Feature graphic: 1024x500 PNG
   - Screenshots: 2-8 images
   - Category: Lifestyle
   - Content rating questionnaire: Everyone

4. **App Content**
   - Privacy policy URL: https://thestaff.lovable.app/privacy
   - Ads: No
   - Data safety: Complete questionnaire about data collection
   - Target audience: All ages

5. **Release**
   - Upload AAB file
   - Release notes
   - Submit for review

**Review time:** Usually 1-7 days

---

## 🍎 App Store Submission Steps

1. **Prepare in App Store Connect**
   - App name: THE STAFF
   - Subtitle: Gratitude Journal
   - Category: Lifestyle
   - Privacy policy URL: https://thestaff.lovable.app/privacy

2. **Upload Build via Xcode**
   - Archive app in Xcode
   - Validate archive
   - Upload to App Store Connect

3. **Complete App Information**
   - Screenshots (iOS)
   - App Preview videos (optional)
   - Description
   - Keywords
   - Support URL

4. **Submit for Review**
   - Complete review notes
   - Test account credentials (if needed)

**Review time:** Usually 1-3 days (can be up to 7 days)

---

## 🚨 Common Submission Rejections & How to Avoid

### Android
1. **Missing privacy policy** → ✅ Already added
2. **Permissions without usage** → ✅ All permissions justified
3. **Crash on launch** → Test release build thoroughly
4. **Missing feature graphic** → ✅ Already created
5. **Broken deep links** → Test email verification flow

### iOS
1. **Missing App Store icons** → Verify in Assets.xcassets
2. **Permission strings too vague** → ✅ Already detailed
3. **Broken OAuth redirects** → Test Google sign-in
4. **Missing NSPrivacyTrackingDomains** → Not needed (no tracking)
5. **Performance issues** → Test on older devices

---

## 📋 Pre-Submission Checklist

### Final Code Verification
- [x] No console.log() statements in production code (cleaned)
- [x] Viewport allows user scaling (WCAG 2.1 AA)
- [x] Color contrast meets 4.5:1 ratio (WCAG 2.1 AA)
- [x] Touch targets ≥44x44px on mobile
- [x] All API endpoints use HTTPS
- [x] Error handling in place
- [x] Loading states implemented
- [x] No hardcoded test data
- [x] RLS policies secured (challenge rooms, notifications)
- [x] Input validation with Zod on auth forms

### Final Build Verification
- [ ] Release build compiles without errors
- [ ] App size is reasonable (<50MB recommended)
- [ ] ProGuard doesn't break functionality
- [ ] Deep links tested end-to-end
- [ ] Push notifications tested

### Documentation
- [ ] README updated with build instructions
- [ ] Support email active: support@thestaff.app
- [ ] Privacy policy matches actual data practices
- [ ] Terms of service reviewed by legal (if needed)

---

## 🎯 Post-Release Tasks

### Monitor First Week
- [ ] Watch crash reports (Play Console / App Store Connect)
- [ ] Monitor user reviews
- [ ] Check analytics for adoption metrics
- [ ] Test push notifications in production
- [ ] Verify cloud sync working

### Marketing
- [ ] Share on social media
- [ ] Create landing page
- [ ] Submit to app review sites
- [ ] Create App Store preview video

### Updates
- [ ] Increment version in version.properties
- [ ] Tag releases in git
- [ ] Maintain changelog

---

## 📞 Support Resources

- **Firebase:** https://console.firebase.google.com/
- **Google Play Console:** https://play.google.com/console/
- **App Store Connect:** https://appstoreconnect.apple.com/
- **Capacitor Docs:** https://capacitorjs.com/docs
- **Android Signing:** https://developer.android.com/studio/publish/app-signing

---

## 🔐 Secrets Management

**Never commit these to git:**
- `android/app/google-services.json`
- `android/gradle.properties` (if contains passwords)
- `android/*.jks` (keystore files)
- `ios/App/GoogleService-Info.plist`
- `.env` files with API keys

**Add to .gitignore:**
```
android/app/google-services.json
android/*.jks
android/key.properties
android/gradle.properties
ios/App/GoogleService-Info.plist
```

---

## ✅ When You're Ready to Submit

Run through this final checklist:

1. [ ] google-services.json added
2. [ ] Keystore created and gradle.properties configured
3. [ ] Release AAB built successfully
4. [ ] Release build tested on physical device
5. [ ] Screenshots captured (6+ images)
6. [ ] All Play Console forms filled out
7. [ ] Privacy policy and terms accessible online
8. [ ] Support email active and monitored
9. [ ] App icon looks good in store listing
10. [ ] Feature graphic displays correctly

**Then:** Upload AAB to Play Console → Submit for review 🚀

---

**Good luck with your launch! 🎉**

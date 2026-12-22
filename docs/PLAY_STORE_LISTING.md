# Bofur's Learniverse — Google Play Store Launch Kit

Everything in this guide is written in plain, step-by-step English so you can publish **Bofur's Learniverse** as a **free, 100% ad-free, offline-friendly Android app** for ages 4–5 with zero guesswork.

---

## 1. Ready-to-Paste Store Listing Copy (Canadian English)

- **App Name (max 30 characters):**
  ```text
  Bofur's Learniverse
  ```
- **Short Description (79 / 80 characters):**
  ```text
  Free, ad-free space learning for ages 4–5: phonics, counting, colours & shapes!
  ```
- **Full Description:**
  ```text
  Blast off with Bofur the astronaut corgi into a cosy, ad-free space adventure built for curious little learners ages 4 to 5!

  Bofur's Learniverse turns early Kindergarten readiness into joyful, zero-pressure play across six interactive planet worlds — with zero ads, zero in-app purchases, zero accounts, and 100% offline reliability for car rides, flights, and quiet time.

  SIX INTERACTIVE LEARNING WORLDS:
  • Phonics Planet: Pure A–Z letter sounds with single-storey lowercase letters, interactive letter tracing with helpful sparkle hints, sound blending, word spelling, and phonics mini-games.
  • Counting Planet: Tap-to-count space toys, Give Bofur basket play, quick-peek dot subitizing, visual Make 5 / Make 10 number bonds, Number Hop stepping stones, and Count Up place value (+1, +5, +10, +100).
  • Space Planet: Panoramic 8-planet Solar System builder, spin Earth to discover Day & Night, Space Detective, sort rocky vs. giant planets, and decorate your own lunar Space Station.
  • Colours Planet: Focused 4-paint (Red, Yellow, Blue, Green) two-at-a-time colour mixing, musical seven-band rainbow play, Draw & Colour with 8 crisp storybook colouring pages and an offline "My Art Shelf", plus a glowing Red-Green-Blue light lab with true Black & White presets.
  • Shapes Planet: Count sides and corners, build shapes with star-bolt sticks, solve clean geometric tangram puzzles, test what rolls, stacks, or slides in 3D, stamp flat-bottom solids, and build your own Shape City from a fresh blank skyline.
  • Memory Planet: Gentle, untimed matching card decks featuring Space Friends, Letter Pairs, Numbers & Dots, and Shapes & Colours with golden starry card backs.

  DESIGNED FOR LITTLE HANDS & PEACE OF MIND FOR GROWN-UPS:
  • 100% Free & Ad-Free Forever: No ads, no subscriptions, no locked paywalls, no tracking SDKs.
  • 100% Offline & Private: Works without Wi-Fi and collects zero personal data. Every progress record, optional custom tracing name, and saved drawing stays strictly on your device.
  • Kind, Non-Punitive Feedback: No red Xs, no harsh buzzers, and no countdown timers — just warm encouragement from Bofur.
  • Parental-Gated Grown-Ups Corner: Protected by an adult multiplication check, featuring a Calm Mode (gentle motion), Bofur's Voice Speed toggle (Slow-Friendly or Normal), an optional local custom name for tracing practice, and a clear Kindergarten readiness progress view (A–Z order).
  ```
- **App Category:** `Apps` → `Education` *(choose **App**, not Game)*
- **Tags (up to 5):** `Education`, `Early Learning`, `Phonics`, `Kids`, `Preschool`
- **Pricing:** **Free** (No in-app purchases)

---

## 2. Exact Google Play Console Policy Answers

When setting up the app in **Google Play Console → App content**, use these exact answers:

### A. Privacy Policy URL (Already Live!)
Google Play requires a public `https://` Privacy Policy link even when an app collects zero data. Your policy (`PRIVACY_POLICY.md` / `docs/privacy.html`) is **already deployed live on GitHub Pages** — paste this exact URL directly into Play Console:
```text
https://vomaa.github.io/Bofurs-Learniverse/privacy.html
```

### B. App Access
- **Are parts of your app restricted?** → **All functionality in my app is available without any access restrictions** *(no sign-in needed; the Grown-Ups math check is a standard parental gate, not a user login)*.

### C. Ads
- **Does your app contain ads?** → **No, my app does not contain ads.**

### D. Content Rating (IARC Questionnaire)
- Select **Utility, Productivity, Communication, or Other** / **Educational**.
- Answer **No** to violence, fear, sexuality, profanity, controlled substances, user-to-user chat, location sharing, and digital purchases.
- Expected rating: **Everyone (ESRB) / PEGI 3 / Ages 3+**.

### E. Target Audience & Content (Designed for Families)
- **Target age group:** Check **ONLY `5 and under`** (matches your locked product positioning).
- **Appeal to children:** **Yes** — complies fully with Google Play's Families Policy:
  - Zero ads or third-party ad/analytics SDKs
  - Advertising ID (`com.google.android.gms.permission.AD_ID`) explicitly removed from the merged release manifest
  - Zero dangerous Android permissions (no Camera, Microphone, Location, Contacts, or Photo Gallery access)
  - Adult multiplication parental gate (`4×4`–`9×9`) protecting the Grown-Ups screen
  - Zero external web links inside gameplay
- **Teacher Approved (optional):** Opt in if offered — the app is specifically built around early phonics, numeracy, and non-punitive early-childhood UX.

### F. Data Safety
- **Does your app collect or share any of the required user data types?** → **No**.
- **Is all of the user data collected by your app encrypted in transit?** → Not applicable (zero data leaves the device).
- **Android Backup:** `android:allowBackup="false"` is already set so local progress/drawings are never silently uploaded to cloud backups.

### G. Advertising ID
- **Does your app use advertising ID?** → **No** (`AD_ID` is absent from the merged Android manifest).

---

## 3. Store Graphics Checklist (`store-assets/`)

All **5** required Google Play Store & Android launcher/splash PNGs **plus 14 upload-ready screenshots** are complete in `store-assets/` (and launcher/splash densities are wired into `android/app/src/main/res/` via `npm run android:icons`):

| Play Console Field | Required Size | File(s) in Repo |
| :--- | :--- | :--- |
| **App Icon** | `512 × 512` PNG (32-bit, opaque square) | `store-assets/play-store-icon.png` |
| **Feature Graphic** | `1024 × 500` PNG (opaque) | `store-assets/play-store-feature-graphic.png` |
| **Android Adaptive Icon** | `1024 × 1024` Foreground + Background | `store-assets/android-icon-foreground.png` & `store-assets/android-icon-background.png` |
| **Android Launch Splash** | `2732 × 2732` PNG | `store-assets/android-splash.png` |
| **Phone Screenshots (7)** | Portrait `1080 × 1920` PNG | `store-assets/screenshots/phone/01-home.png` .. `07-memory-cards.png` |
| **10-Inch Tablet Screenshots (7)** | Landscape `1920 × 1200` PNG | `store-assets/screenshots/tablet/01-home.png` .. `07-memory-cards.png` |

*(Re-capture anytime with `/opt/pyenv/shims/python scripts/capture-store-screenshots.py http://localhost:4173` while running `vite preview`.)*

---

## 4. Plain-English Guide: Testing & Building Your Android `.aab` (Linux Laptop)

### Verified Native Android Build Status (Dec 22, 2026)
- **Target & Compile SDK:** Android 16 (**API 36**), `minSdkVersion 23`, Java 21
- **Native Gradle Compile Check:** `npm run android:apk` (`app-debug.apk`: **27 MB**) and `npm run android:aab` (`app-release.aab`: **25 MB**) both succeed cleanly (`BUILD SUCCESSFUL`).
- **16 KB Memory Page-Size Compliance:** Verified **0 native `.so` libraries** bundled inside `app-release.aab` (automatically 16 KB compliant).
- **Merged Release Manifest:** `targetSdkVersion="36"`, `allowBackup="false"`, `usesCleartextTraffic="false"`, `extractNativeLibs="false"`, zero `AD_ID`, zero dangerous permissions.

### Step 1: Test on Your Real Android Phone or Tablet (USB Cable)
1. **Pull the latest `main`**, sync web assets, and open Android Studio:
   ```bash
   git pull origin main
   npm install
   npm run android:sync
   npm run android:open
   ```
2. Turn on **USB Debugging** on your Android phone/tablet (**Settings → About phone → tap Build number 7× → Developer options → USB debugging**), plug it in, and tap **Allow**.
3. Wait ~20 seconds for Gradle sync, select your device in the toolbar, and press **Run ▶**.
4. Test **offline (Airplane Mode ON)**: intro video, Bofur's voice across all 6 worlds (including Slow-Friendly vs Normal in Grown-Ups), real-finger letter tracing, drag-and-drop in Space/Counting/Shapes, Home-button audio pause, and hardware Back double-tap exit.

### Step 2: Build Your Signed Android App Bundle (`.aab`) for Google Play
1. In Android Studio: **Build → Generate Signed App Bundle / APK... → Android App Bundle → Next**.
2. Click **Create new...** *(first time only)* and save your keystore **outside** the git repo (e.g. `~/play-keys/bofur-upload-key.jks`, alias `bofur-upload`). Back up the `.jks` file and passwords in two safe places!
3. Choose the **`release`** build variant and click **Create** → outputs `android/app/release/app-release.aab`.

### Step 3: Upload, Closed Testing & Production Launch
1. In [Google Play Console](https://play.google.com/console), create **Bofur's Learniverse** (`English (Canada)`, **App**, **Free**, **Education**).
2. Paste Section 1 copy, Section 2 policy answers, and live Privacy Policy URL (`https://vomaa.github.io/Bofurs-Learniverse/privacy.html`).
3. Upload `play-store-icon.png`, `play-store-feature-graphic.png`, and all 14 PNGs from `store-assets/screenshots/phone/` & `store-assets/screenshots/tablet/`.
4. **Closed Testing Requirement (new personal Play accounts created after Nov 13, 2023):** Upload `app-release.aab` to the **Closed testing** track and have **at least 12 real testers** (aim for 14–16 friends/family as a buffer) opt in via the Play link and stay opted in continuously for **14 consecutive days**, then click **Apply for production** *(typical Families review: 3–7 days)*.
5. *(Older personal or Organization accounts can go straight from Internal testing to Production.)*

# Google Play Console: 14-Day Closed Testing Playbook

For all new personal Google Play Developer accounts (created after November 13, 2023), Google mandates that developers run a **closed test with at least 12 testers opted in for at least 14 days continuously** before applying for production access.

---

### Step-by-Step Playbook

#### Phase A: Build Production App Bundle (.aab)
1. Generate your production release keystore (run in terminal):
   ```bash
   keytool -genkey -v -keystore palash-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias palashclasses
   ```
2. Place `palash-release.jks` in `student-app/android/`.
3. Create `student-app/android/key.properties` with your passwords.
4. Compile the release bundle:
   ```bash
   cd student-app
   flutter build appbundle --release
   ```
   The output file will be at:
   `student-app/build/app/outputs/bundle/release/app-release.aab`

---

#### Phase B: Setting Up Closed Testing Track
1. Log in to [Google Play Console](https://play.google.com/console).
2. Create an App:
   - Name: `Palash Sir Classes`
   - Category: `Education`
   - Free / Paid: `Free`
3. Navigate to **Testing > Closed testing**.
4. Click **Create track** and name it `Alpha Testing`.
5. Under **Testers**, create an email list with **14–20 email addresses** (friends, colleagues, students).
6. Upload `app-release.aab`.
7. Submit the track for review.

---

#### Phase C: The 14-Day Continuous Opt-In Period
- **Crucial Rule:** All 12+ testers must accept the web invite link (or Google Play join link) and download the app to their physical Android devices.
- They must **keep the app installed for 14 full days**.
- Advise testers to open the app every 2–3 days, take a mock test, or browse a lecture note to register active telemetry.

---

#### Phase D: Applying for Production
On Day 15, the **Apply for production** button will unlock on your Google Play Console dashboard. Answer the questionnaire detailing your testing feedback, bug fixes implemented, and production readiness. Approval typically occurs within 3–5 business days.

# Google Play Console: Data Safety Form Answers Guide

When submitting the **Palash Sir Classes** student application to the Google Play Console, use these exact answers to pass review without rejection:

---

### Section 1: Data Collection & Security
- **Does your app collect or share any of the required user data types?**  
  👉 **Yes**
- **Is all of the user data collected by your app encrypted in transit?**  
  👉 **Yes** (All communication uses TLS/HTTPS with Supabase, Cloudflare, and Jitsi).
- **Do you provide a way for users to request that their data be deleted?**  
  👉 **Yes** (Both in-app at *My Profile > Delete Account* and via our public web portal).
- **Enter the URL for account deletion request:**  
  👉 `https://<your-username>.github.io/compliance-pages/delete-account.html`

---

### Section 2: Data Types Collected

#### 1. Personal Information
- **Name:**
  - Collected? **Yes**
  - Shared? **No**
  - Processed ephemerally? **No**
  - Required or optional? **Required**
  - Purpose: **App functionality, Account management**
- **Email address:**
  - Collected? **Yes**
  - Shared? **No**
  - Purpose: **App functionality, Account management**

#### 2. Audio Files
- **Voice or sound recordings:**
  - Collected? **Yes**
  - Shared? **No**
  - Processed ephemerally? **Yes** (Ephemeral microphone audio stream during live interactive doubt sessions in Jitsi Meet; not saved on disk).
  - Purpose: **App functionality**

#### 3. Photos and Videos
- **Photos / Videos:**
  - Collected? **No** (Ephemeral camera stream during live classes is not stored).

#### 4. App Activity
- **App interactions:**
  - Collected? **Yes** (Mock test question selections and exam scores).
  - Purpose: **App functionality, Analytics**

#### 5. Device or Other Identifiers
- **Device or other IDs (FCM Token):**
  - Collected? **Yes**
  - Shared? **No**
  - Purpose: **App functionality (Push notifications for class alerts)**

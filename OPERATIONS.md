# Quran -EXA production

## Login and brand

Existing readers authenticate with Firebase project `quranexaauthpfp`. Keep this project and its UIDs. In Google Auth Platform, edit Branding for the web client used by this Firebase project. Use **Quran -EXA** and the square PNG at https://quran-exa.vercel.app/brand/google-logo.png. Set the actual support contact and public home and privacy URLs. Complete Google's domain and brand verification requirements. Google controls the chooser and may show the redirect host even on a verified app.

For same-origin authentication add quran-exa.vercel.app to Firebase authorized domains and register https://quran-exa.vercel.app/__/auth/handler on the web OAuth client. Keep the old callback registered. Only then change NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN to quran-exa.vercel.app and rebuild. Verify sign-in, cancel, existing account access and sign-out. Roll back by restoring the previous auth domain and redeploying. The /__/auth/ proxy always targets the original Firebase project.

## Staff access

Set COMMERCE_WEB_KEY to the approved Auronix Commerce web API key and EXA_SESSION_KEY to a 32-byte random hex secret on production. Preserve the latter in a secure backup. It encrypts sessions and review records with distinct associated data. Migrate encrypted records first if rotating it. No Commerce service account is required. Admin sign-in at /admin checks the Commerce account, current RTDB role and account state, and the Commerce second factor when enabled. Sessions last up to 45 minutes. Reader accounts are independent. A different staff member must review a source proposal. Publishing scripture changes is intentionally outside this tool.

## Firebase

Profile and preference reads and writes use the signed-in UID on quranexaauthpfp. Signed-in chats and encrypted review queues use the server account for quranexachats. Enable the default Firestore database in Native mode on quranexaauthpfp for audit events. If disabled the panel shows it as unavailable and warns on missing audit copies. Configure the corresponding environment variables in .env.example. The developer key AIO_API_KEY is optional.

Use the Firebase CLI with the appropriate project and account. Review the existing rules, back them up and merge any unrelated branches before publishing. The provided rules are scoped to the documented two projects. Bind the profiles database target to quranexaauthpfp-default-rtdb in quranexaauthpfp, and the chats database target to quranexachats-default-rtdb in quranexachats. Deploy only the corresponding target per project. Deny direct browser access to Firestore and the chat DB. No billing plan upgrade is required by this code. Monitor usage from the console.

## Web lookup

Web search is off by default and is limited to selected Quran topics. Only a predefined topic is sent to Al Quran Cloud. Returned verse numbers must resolve in the local library. External text is discarded. Auronix Intelligence receives local evidence with general web search disabled. A missing result or failed service falls back to local sources. Always review explanations against cited texts.

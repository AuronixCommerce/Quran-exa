# Quran -EXA production

## Login and brand

The primary login uses quran-exa-auronix when NEXT_PUBLIC_EXA_READER_KEY is set. Earlier readers authenticate with Firebase project `quranexaauthpfp`. Keep both projects and their UIDs. In Google Auth Platform, edit Branding for the web client used by this Firebase project. Use **Quran -EXA** and the square PNG at https://quran-exa.vercel.app/brand/google-logo.png. Set the actual support contact and public home and privacy URLs. Complete Google's domain and brand verification requirements. Google controls the chooser and may show the redirect host even on a verified app.

For same-origin authentication add quran-exa.vercel.app to Firebase authorized domains and register https://quran-exa.vercel.app/__/auth/handler on the web OAuth client. Keep the old callback registered. Only then change NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN to quran-exa.vercel.app and rebuild. Verify sign-in, cancel, existing account access and sign-out. Roll back by restoring the previous auth domain and redeploying. The /__/auth/ proxy accepts only the original and dedicated projects and rejects conflicting client and server project IDs.

## Staff access

Set COMMERCE_WEB_KEY to the approved Auronix Commerce web API key and EXA_SESSION_KEY to a 32-byte random hex secret on production. Preserve the latter in a secure backup. It encrypts sessions and review records with distinct associated data. Migrate encrypted records first if rotating it. No Commerce service account is required. Admin sign-in at /admin checks the Commerce account, current RTDB role and account state, and the Commerce second factor when enabled. Sessions last up to 45 minutes. Reader accounts are independent. A different staff member must review a source proposal. Publishing scripture changes is intentionally outside this tool.

## Firebase

Earlier profile and preference reads and writes use the signed-in UID on quranexaauthpfp. Signed-in chats and encrypted review queues use the server account for quranexachats. The encrypted Realtime Database keeps the activity history and a separate directory of accounts seen during sync. The optional Firestore audit copy is enabled only with dedicated credentials. An unconfigured audit copy does not disable activity history. The current reader list is a sync snapshot. Firebase Authentication remains authoritative for account management and deletion. Remove its encrypted exaReview/production/readers/<uid> entry when deleting an account. Configure the corresponding environment variables in .env.example. The developer key AIO_API_KEY is optional.

### Dedicated project

The Spark project `quran-exa-auronix` uses the Quran -EXA Web app. Google and email/password sign-in are enabled. The production domain is authorized. Reader bookmarks are in Firestore (nam5). Preferences, history and profile pictures use Realtime Database (us-central1). Run `firebase deploy --project quran-exa-auronix --config firebase.reader.json --only database,firestore:rules` only after reviewing the active rules. Do not apply firebase.json to this project.

The Firebase web SDK uses a separate named app for the new sign-in. Supply its web API key via NEXT_PUBLIC_EXA_READER_KEY. Returning readers can use Open an earlier account. Existing sessions continue to use the original app. Do not link on email alone. Signed-in chat paths are scoped by verified project and UID. New accounts have an independent library. To revert the default app, remove the reader key and rebuild. Preserve both sets of records. Use the new project’s Google Auth Platform for name and logo verification. On quran-exa.auronixcommerce.com the dedicated reader app uses its same-origin Firebase helper; before deployment authorize https://quran-exa.auronixcommerce.com/__/auth/handler in the quran-exa-auronix Google OAuth web client, retaining its existing firebaseapp.com callback. Firebase Authorized Domains must include the custom hostname. The old hostname and original project remain unchanged.

To enable just the new audit database, set FIREBASE_AUDIT_CLIENT_EMAIL and FIREBASE_AUDIT_PRIVATE_KEY together in secure server settings. Use a dedicated service account from this project with only the Firestore access required to create and list audit records. Never put a key in the repository. A partial configuration fails closed. Verify the dashboard connection and an event in the correct environment. The collections use exaAudit_production or exaAudit_development. Check and migrate any required prior events before switching. Remove both settings to revert. The browser is denied direct access.

No bulk migration is performed. Keep both identity pools and backups until a verified migration is complete. Keep server-side chat credentials separate.

Use the Firebase CLI with the appropriate project and account. Review the existing rules, back them up and merge any unrelated branches before publishing. The provided rules are scoped to the documented two projects. Bind the profiles database target to quranexaauthpfp-default-rtdb in quranexaauthpfp, and the chats database target to quranexachats-default-rtdb in quranexachats. Deploy only the corresponding target per project. Deny direct browser access to Firestore and the chat DB. No billing plan upgrade is required by this code. Monitor usage from the console.

## Web lookup

Web search is off by default and is limited to selected Quran topics. Only a predefined topic is sent to Al Quran Cloud. Returned verse numbers must resolve in the local library. External text is discarded. Auronix Intelligence receives local evidence with general web search disabled. A missing result or failed service falls back to local sources. Always review explanations against cited texts.

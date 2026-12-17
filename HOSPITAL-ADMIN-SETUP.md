# DoctorSheba Hospital Admin backend (Phase 1)

This phase adds the protected Firebase backend foundation. It does **not** yet switch the existing React admin screens or Local Storage data to Firestore. Do not tell Hospital Admin users that the full dashboard is ready until the frontend migration is completed and tested.

## Added files
- `functions/index.js`: callable Cloud Function that creates a hospital, Firebase Auth user, `hospitalAdmin` custom claims, and a Firestore user profile. Only a signed-in user with `role: mainAdmin` can call it.
- `firestore.rules`: public read access for the public directory, Main Admin management, and hospital-ID scoped access for hospital subcollection records.
- `src/hospitalAdminApi.js`: frontend callable-function helper for the next React integration step.
- `firebase.json`, `.firebaserc`: Firebase deployment configuration for project `ain-uddin`.

## Before deployment
1. Confirm the Firebase project is `ain-uddin`.
2. Ensure Cloud Firestore has been created in the Firebase console.
3. Cloud Functions deployment generally requires the Firebase project to be on the Blaze billing plan. Check current Firebase pricing/limits before enabling billing.
4. Install Firebase CLI if needed: `npm install -g firebase-tools`.
5. From the project root, run `firebase login` and `firebase use ain-uddin`.
6. Install backend dependencies: `cd functions` then `npm install`, then return to project root.
7. Deploy rules and function: `firebase deploy --only firestore:rules,functions`.

Never put a service-account JSON key in this project, frontend, ZIP, or GitHub. Cloud Functions use the managed service identity automatically.

## Important remaining work
The existing `src/App.jsx` still stores doctors and hospitals in browser Local Storage and only accepts Main Admin login. The next phase must migrate hospital and doctor/schedule data to Firestore, update login to accept `hospitalAdmin`, scope all hospital-admin queries and UI actions by the verified `hospitalId` claim, and preserve the public directory. The current public/global `doctors` collection is intentionally write-protected for Hospital Admins until that migration is complete.

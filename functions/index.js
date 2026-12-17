const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();
const auth = getAuth();
const db = getFirestore();

/**
 * Creates a hospital record and its dedicated Hospital Admin account.
 * Only an authenticated Main Admin (custom claim role=mainAdmin) may call it.
 */
exports.createHospitalAdmin = onCall(
  { region: 'asia-south1', enforceAppCheck: false },
  async (request) => {
    if (!request.auth || request.auth.token.role !== 'mainAdmin') {
      throw new HttpsError('permission-denied', 'শুধু Main Admin হাসপাতালের অ্যাকাউন্ট তৈরি করতে পারবেন।');
    }

    const data = request.data || {};
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    const englishName = typeof data.englishName === 'string' ? data.englishName.trim() : '';
    const whatsapp = typeof data.whatsapp === 'string' ? data.whatsapp.trim() : '';
    const email = typeof data.adminEmail === 'string' ? data.adminEmail.trim().toLowerCase() : '';
    const password = typeof data.adminPassword === 'string' ? data.adminPassword : '';

    if (!name || !email || !password) {
      throw new HttpsError('invalid-argument', 'হাসপাতালের নাম, Admin Email ও Password দিতে হবে।');
    }
    if (password.length < 6) {
      throw new HttpsError('invalid-argument', 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new HttpsError('invalid-argument', 'সঠিক Admin Email দিন।');
    }

    const hospitalRef = db.collection('hospitals').doc();
    let createdUser;

    try {
      createdUser = await auth.createUser({ email, password, displayName: name });
      await auth.setCustomUserClaims(createdUser.uid, {
        role: 'hospitalAdmin',
        hospitalId: hospitalRef.id,
      });

      await hospitalRef.set({
        name,
        englishName,
        whatsapp,
        adminUid: createdUser.uid,
        adminEmail: email,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      await db.collection('users').doc(createdUser.uid).set({
        role: 'hospitalAdmin',
        hospitalId: hospitalRef.id,
        email,
        createdAt: FieldValue.serverTimestamp(),
      });

      return { success: true, hospitalId: hospitalRef.id, adminUid: createdUser.uid };
    } catch (error) {
      if (createdUser) {
        try { await auth.deleteUser(createdUser.uid); } catch (cleanupError) {
          console.error('Could not roll back newly created Auth user:', cleanupError);
        }
      }
      if (error instanceof HttpsError) throw error;
      console.error('createHospitalAdmin failed:', error);
      if (error.code === 'auth/email-already-exists') {
        throw new HttpsError('already-exists', 'এই Email দিয়ে আগে থেকেই অ্যাকাউন্ট রয়েছে।');
      }
      throw new HttpsError('internal', 'হাসপাতালের অ্যাকাউন্ট তৈরি করা যায়নি। Firebase Logs দেখুন।');
    }
  }
);

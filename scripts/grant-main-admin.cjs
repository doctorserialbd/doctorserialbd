
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const fs = require("fs");

const uid = process.argv[2];
const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;

if (!uid || !keyPath) {
  console.error("Error: UID অথবা credential file path পাওয়া যায়নি।");
  process.exit(1);
}

async function grantAdmin() {
  try {
    const serviceAccount = JSON.parse(
      fs.readFileSync(keyPath, "utf8")
    );

    const app = initializeApp({
      credential: cert(serviceAccount),
    });

    const auth = getAuth(app);

    await auth.setCustomUserClaims(uid, {
      role: "mainAdmin",
    });

    const user = await auth.getUser(uid);

    console.log("Main Admin role successfully assigned!");
    console.log("Custom Claims:", user.customClaims);
  } catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
  }
}

grantAdmin();

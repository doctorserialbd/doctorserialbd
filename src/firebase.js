
import { initializeApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator
} from "firebase/firestore";
import {
  getFunctions,
  connectFunctionsEmulator
} from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyCb7VaClk7ztcSWXnyYIFqJHEnyLEdUtdY",
  authDomain: "ain-uddin.firebaseapp.com",
  projectId: "ain-uddin",
  storageBucket: "ain-uddin.firebasestorage.app",
  messagingSenderId: "779074047045",
  appId: "1:779074047045:web:5cdd9a50c1e8fffa99272c",
  measurementId: "G-X2C1NR4HXK"
};

export const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app, "asia-south1");

// শুধু Development Mode-এ Local Emulator ব্যবহার হবে।
if (import.meta.env.DEV) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099");
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectFunctionsEmulator(functions, "127.0.0.1", 5001);
}

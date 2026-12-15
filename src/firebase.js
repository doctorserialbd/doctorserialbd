// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCb7VaClk7ztcSWXnyYIFqJHEnyLEdUtdY",
  authDomain: "ain-uddin.firebaseapp.com",
  projectId: "ain-uddin",
  storageBucket: "ain-uddin.firebasestorage.app",
  messagingSenderId: "779074047045",
  appId: "1:779074047045:web:5cdd9a50c1e8fffa99272c",
  measurementId: "G-X2C1NR4HXK"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

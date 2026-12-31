import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: "social-ai-34d7e.firebaseapp.com",
    projectId: "social-ai-34d7e",
    storageBucket: "social-ai-34d7e.firebasestorage.app",
    messagingSenderId: "646774423955",
    appId: "1:646774423955:web:d8f01b2249f6ef5a01e866"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
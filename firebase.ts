
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDcVmy1wRqK_l4ofGSgyyxp1BL94soEYOI",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "familia-flores-482021.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "familia-flores-482021",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "familia-flores-482021.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "283258575148",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:283258575148:web:344b3c3f2a9c813bd7f489"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

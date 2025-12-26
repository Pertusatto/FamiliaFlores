
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDcVmy1wRqK_l4ofGSgyyxp1BL94soEYOI",
  authDomain: "familia-flores-482021.firebaseapp.com",
  projectId: "familia-flores-482021",
  storageBucket: "familia-flores-482021.firebasestorage.app",
  messagingSenderId: "283258575148",
  appId: "1:283258575148:web:344b3c3f2a9c813bd7f489"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

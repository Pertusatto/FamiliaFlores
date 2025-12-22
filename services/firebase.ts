import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD8A3KO4Yy-Xyj347211NLVyUgQ5tiRsNI",
  authDomain: "familiaflores-17a1d.firebaseapp.com",
  projectId: "familiaflores-17a1d",
  storageBucket: "familiaflores-17a1d.firebasestorage.app",
  messagingSenderId: "1098346619300",
  appId: "1:1098346619300:web:e09c7bb49d3d2d78e4a131"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAvGMWPU9YaO4Ccxfi4tMzVg25fsCXRgiM",
  authDomain: "kinzapnew.firebaseapp.com",
  projectId: "kinzapnew",
  storageBucket: "kinzapnew.firebasestorage.app",
  messagingSenderId: "655532105400",
  appId: "1:655532105400:web:23ed586bc495d26fc69e4d"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth and Firestore
export const auth = getAuth(app);
export const db = getFirestore(app);

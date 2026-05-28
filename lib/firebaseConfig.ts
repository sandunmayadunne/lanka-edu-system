// lib/firebaseConfig.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Methane thama wenas une (export kiyala damma)
export const firebaseConfig = {
  apiKey: "AIzaSyAZwyF53xroMzKEHT68oNTv__d7QvuXwj0",
  authDomain: "lankaedusystem.firebaseapp.com",
  projectId: "lankaedusystem",
  storageBucket: "lankaedusystem.firebasestorage.app",
  messagingSenderId: "302909610362",
  appId: "1:302909610362:web:3fae39f8514c8e23fbdec3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Mewa thama export wenna oni (Database ekai Auth ekai Storage ekai)
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
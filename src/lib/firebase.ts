import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyATLHyQ_iE2_E1ifOARAoaU6STW3xaR0b4",
    authDomain: "tg-courses-5b0c8.firebaseapp.com",
      projectId: "tg-courses-5b0c8",
        storageBucket: "tg-courses-5b0c8.firebasestorage.app",
          messagingSenderId: "1015747697748",
            appId: "1:1015747697748:web:d50ff78b9e7957d32261c1",
            };

            const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

            export const auth = getAuth(app);
            export const db = getFirestore(app);
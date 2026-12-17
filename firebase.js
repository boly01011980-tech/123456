
// STUDY GARDEN - FIREBASE CONFIGURATION

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDSdA0aQ-wgSLPQSAiukvzTHhi3BcYFdd0",
    authDomain: "study-garden-41658.firebaseapp.com",
    projectId: "study-garden-41658",
    storageBucket: "study-garden-41658.firebasestorage.app",
    messagingSenderId: "114942835397",
    appId: "1:114942835397:web:67a0e0829ab22fc7f2ceac"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Authentication and Firestore
export const auth = getAuth(app);
// Anonymous login
export const authReady = new Promise((resolve, reject) => {
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            resolve(user);
            return;
        }

        try {
            const result = await signInAnonymously(auth);
            resolve(result.user);
        } catch (error) {
            console.error("Anonymous login failed:", error);
            reject(error);
        }
    });
});
export const db = getFirestore(app);

console.log("🌱 Study Garden Firebase connected!");

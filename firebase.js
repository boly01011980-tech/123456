
// STUDY GARDEN - FIREBASE CONFIGURATION

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import {
    getAuth,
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
// Initialize Firestore
export const db = getFirestore(app);

console.log("🌱 Study Garden Firebase connected!");

// Initialize Authentication and Firestore
export const auth = getAuth(app);
// Anonymous login
// Chờ Firebase kiểm tra trạng thái đăng nhập hiện tại
// Không tự động đăng nhập khách nữa
export const authReady = new Promise((resolve, reject) => {
    let unsubscribe = () => {};

    unsubscribe = onAuthStateChanged(
        auth,
        (user) => {
            unsubscribe();
            resolve(user);
        },
        (error) => {
            reject(error);
        }
    );
});
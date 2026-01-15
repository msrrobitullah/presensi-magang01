// firebase-config.js - Firebase configuration and initialization

// Firebase configuration from your Firebase project
const firebaseConfig = {
  apiKey: "AIzaSyD16p5CfDacbPJ0zZrq6ni44KLjnZ13U8k",
  authDomain: "presensi-magang-be857.firebaseapp.com",
  projectId: "presensi-magang-be857",
  storageBucket: "presensi-magang-be857.firebasestorage.app",
  messagingSenderId: "669065059808",
  appId: "1:669065059808:web:501016d5b7b982c3871f85",
  measurementId: "G-KBX8TTKQGF"
};

// Initialize Firebase
const app = firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const db = firebase.firestore();
const analytics = firebase.analytics();

console.log("Firebase initialized successfully");

// Export for use in other files
window.firebaseApp = app;
window.firebaseAuth = auth;
window.firebaseDb = db;
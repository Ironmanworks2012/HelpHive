// js/firebase.js - Client Side Firebase Configuration
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";


// MY Firebase config is removed so that i can paste the code anywhere for correciton
const firebaseConfig = {
    apiKey: "AIzaSyCa35LVrptVR8pIDFnczX-nOFbFukTYkJQ",
    authDomain: "helphive-92080.firebaseapp.com",
    projectId: "helphive-92080",
    storageBucket: "helphive-92080.firebasestorage.app",
    messagingSenderId: "800090479847",
    appId: "1:800090479847:web:4fb21e58e7d582b2b25642",
    databaseURL: "https://helphive-92080-default-rtdb.asia-southeast1.firebasedatabase.app",
  
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
const auth = getAuth(app);

// Initialize Cloud Firestore and get a reference to the service
const db = getFirestore(app);

export { auth, db, createUserWithEmailAndPassword, signInWithEmailAndPassword };

// // Initialize Firebase app
// if (!firebase.apps.length) {
//   firebase.initializeApp(firebaseConfig);
// }
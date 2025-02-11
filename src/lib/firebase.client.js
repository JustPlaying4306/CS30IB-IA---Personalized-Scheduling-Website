

import { browser } from "$app/environment"; // To check if the code is running in the browser

// Imports necessary firebase modules.
import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth"; 
import { getFirestore } from "firebase/firestore";

// The Firebase config information, stored into a ENV file for safety
export const firebaseConfig = {
    apiKey: import.meta.env.VITE_APIKEY,
    authDomain: import.meta.env.VITE_AUTHDOMAIN,
    projectId: import.meta.env.VITE_PROJECTID,
    storageBucket: import.meta.env.VITE_STORAGEBUCKET,
    messagingSenderId: import.meta.env.VITE_MESSAGINGSENDERID,
    appId: import.meta.env.VITE_APPID,
    measurementId: import.meta.env.VITE_MEASUREMENTID
  };


// Initialize Firebase
const firebaseApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

// Initialize Database
export const db = browser && getFirestore(firebaseApp);

// Initialize Authentication Sequence
export const auth = getAuth(firebaseApp);
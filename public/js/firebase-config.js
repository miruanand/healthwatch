// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBj8OhrHfi6qBRPhECb528UrtdQTiwCDU0",
  authDomain: "healthcare1-17967.firebaseapp.com",
  databaseURL: "https://healthcare1-17967-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "healthcare1-17967",
  storageBucket: "healthcare1-17967.firebasestorage.app",
  messagingSenderId: "356066317763",
  appId: "1:356066317763:web:313f29cac982eac2bc1976"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);

// Expose globally
window._firebaseDB = db;
window._firebaseRef = ref;
window._firebaseOnValue = onValue;

// Signal that firebase is ready
window.dispatchEvent(new Event('firebase-ready'));

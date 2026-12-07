// Configuración central de Firebase — Maestro de Bolsillo / Academia Nexo IA
// SDK modular v10.12.0 vía CDN. Se importa una sola vez desde app.js.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyBeBXOjikdvJJv0qHCidgiCpBhphhRDR90",
  authDomain: "maestrodebolsillo-8ade1.firebaseapp.com",
  projectId: "maestrodebolsillo-8ade1",
  storageBucket: "maestrodebolsillo-8ade1.firebasestorage.app",
  messagingSenderId: "215761472653",
  appId: "1:215761472653:web:c187042e8fc889cb2ae6c4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

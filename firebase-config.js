// firebase-config.js - Configuracion compartida de Firebase (App Unificada Academia Nexo IA)
const firebaseConfig = {
  apiKey: "AIzaSyBeBXOjikdvJJv0qHCidgiCpBhphhRDR90",
  authDomain: "maestrodebolsillo-8ade1.firebaseapp.com",
  projectId: "maestrodebolsillo-8ade1",
  storageBucket: "maestrodebolsillo-8ade1.firebasestorage.app",
  messagingSenderId: "215761472653",
  appId: "1:215761472653:web:c187042e8fc889cb2ae6c4"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Administradores con acceso completo a todo (sin revisar Firestore)
const ADMIN_UIDS = [
  "dCNgmvvNeVhjkbkcgL7Q0IReFLw2",
  "g59fJDu0Zie2s7YZFlVCXlI3mzp2"
];

// Enlaces de pago (reemplazar por los enlaces reales de Hotmart / Mercado Pago)
const PAY_LINKS = {
  hotmart: "#",
  mercado_pago: "#"
};

// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";

// TODO: SUBSTITUA ESTE OBJETO PELO SEU FIREBASE CONFIG
// Copie as chaves geradas no seu painel do Firebase (Configurações do Projeto > Geral > Seus aplicativos)
const firebaseConfig = {
  apiKey: "AIzaSyBS_YL1Pvyq7pIIDupabGbHDiebkU0jlMA",
  authDomain: "rhayane-santos-agenda.firebaseapp.com",
  projectId: "rhayane-santos-agenda",
  storageBucket: "rhayane-santos-agenda.firebasestorage.app",
  messagingSenderId: "879007205989",
  appId: "1:879007205989:web:70a646ef75e587aa58d48c"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Inicializa o Firestore (Banco de Dados)
const db = getFirestore(app);

// Inicializa a Autenticação
const auth = getAuth(app);

export { app, db, auth };

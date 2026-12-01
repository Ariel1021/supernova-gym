const firebaseConfig = {
    apiKey: "AIzaSyDCccjOZJoAoM6eoJFBE3T6k6FecZkqpyA",
    authDomain: "pokemas-supernova.firebaseapp.com",
    projectId: "pokemas-supernova",
    storageBucket: "pokemas-supernova.firebasestorage.app",
    messagingSenderId: "439671911214",
    appId: "1:439671911214:web:9cc2fa147afe5592fc00bf",
    measurementId: "G-F7ZVY1KPPP"
};

let db = null;
let auth = null;
let firebaseConectado = false;

try {
    if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "TU_API_KEY") {
        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }
        db = firebase.firestore();
        if (typeof firebase.auth === "function") {
            auth = firebase.auth();
        }
        firebaseConectado = true;
    }
} catch (error) {
    console.error("Error al inicializar Firebase:", error);
}

export { db, auth, firebaseConectado };
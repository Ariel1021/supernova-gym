const firebaseConfig = {
    apiKey: "AIzaSy...",
    authDomain: "pokemas-supernova.firebaseapp.com",
    projectId: "pokemas-supernova",
    storageBucket: "pokemas-supernova.appspot.com",
    messagingSenderId: "123456789...",
    appId: "1:123456789...:web:abc123"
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
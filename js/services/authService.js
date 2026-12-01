import { db, auth } from '../config/firebase.js';
import { limpiarTexto, obtenerNombreVisible } from '../utils/formatters.js';

const CLAVE_INVITADO = 'supernova_modo_invitado';

async function obtenerPerfilPorEmail(email) {
    if (!db || !email) return null;

    const emailNormalizado = limpiarTexto(email);
    const snapshot = await db.collection('usuarios').get();

    let perfilEncontrado = null;
    snapshot.forEach((doc) => {
        const data = doc.data();
        if (data.email && limpiarTexto(data.email) === emailNormalizado) {
            perfilEncontrado = {
                id: doc.id,
                ...data,
                nombreVisible: obtenerNombreVisible({ id: doc.id, ...data })
            };
        }
    });

    return perfilEncontrado;
}

export async function loginConEmail(email, password) {
    if (!auth) {
        throw new Error('Firebase Auth no está inicializado.');
    }

    sessionStorage.removeItem(CLAVE_INVITADO);
    const credencial = await auth.signInWithEmailAndPassword(email, password);
    const perfil = await obtenerPerfilPorEmail(credencial.user.email);

    if (!perfil) {
        await auth.signOut();
        const error = new Error('Tu cuenta no está vinculada a ningún jugador en el gimnasio.');
        error.code = 'auth/usuario-sin-perfil';
        throw error;
    }

    return perfil;
}

export async function entrarComoInvitado() {
    if (auth && auth.currentUser) {
        await auth.signOut();
    }
    sessionStorage.setItem(CLAVE_INVITADO, 'true');
}

export async function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_INVITADO);
    if (auth && auth.currentUser) {
        await auth.signOut();
    }
}

export function observarEstadoSesion(onSesionResuelta) {
    if (!auth) {
        // Sin Firebase configurado, permitir acceso en modo local como admin de prueba
        onSesionResuelta({ id: 'j01', nombreVisible: 'Modo Local', rol: 'admin' });
        return () => {};
    }

    return auth.onAuthStateChanged(async (user) => {
        if (user) {
            sessionStorage.removeItem(CLAVE_INVITADO);
            const perfil = await obtenerPerfilPorEmail(user.email);
            if (perfil) {
                onSesionResuelta(perfil);
            } else {
                await auth.signOut();
                onSesionResuelta(null);
            }
            return;
        }

        if (sessionStorage.getItem(CLAVE_INVITADO) === 'true') {
            onSesionResuelta({
                id: null,
                nombreVisible: 'Invitado',
                rol: 'invitado'
            });
            return;
        }

        onSesionResuelta(null);
    });
}
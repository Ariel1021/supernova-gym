import { db, auth } from '../config/firebase.js';

const DOMINIO_INTERNO = '@supernova.local';
const CLAVE_INVITADO = 'supernova_modo_invitado';

/**
 * Si el usuario ingresa un ID o alias sin '@', le agrega el dominio interno.
 * Si ingresa un correo real, lo deja tal cual en minúsculas.
 */
export function normalizarIdentificador(identificador) {
    const limpio = identificador.trim().toLowerCase();
    if (!limpio) return '';
    return limpio.includes('@') ? limpio : `${limpio}${DOMINIO_INTERNO}`;
}

/**
 * Devuelve el identificador legible para mostrar en pantalla
 * (quita @supernova.local si es un usuario interno, o deja el correo real).
 */
export function formatearIdentificadorVisible(emailAuth) {
    if (!emailAuth) return '';
    return emailAuth.endsWith(DOMINIO_INTERNO)
        ? emailAuth.slice(0, -DOMINIO_INTERNO.length)
        : emailAuth;
}

export function esCorreoInterno(emailAuth) {
    return Boolean(emailAuth && emailAuth.endsWith(DOMINIO_INTERNO));
}

export async function obtenerPerfilPorEmail(email) {
    if (!db || !email) return null;

    const snapshot = await db.collection('usuarios')
        .where('email', '==', email.toLowerCase())
        .limit(1)
        .get();

    if (snapshot.empty) return null;

    const doc = snapshot.docs[0];
    const data = doc.data();

    return {
        id: doc.id,
        nombreJuego: data.nombreJuego || doc.id,
        nombreWeb: data.nombreWeb || '',
        email: data.email,
        rol: data.rol || 'jugador'
    };
}

export async function loginConEmail(identificador, password) {
    if (!auth) {
        throw new Error('Firebase Auth no está inicializado.');
    }

    const emailAuth = normalizarIdentificador(identificador);
    sessionStorage.removeItem(CLAVE_INVITADO);

    const credencial = await auth.signInWithEmailAndPassword(emailAuth, password);
    const perfil = await obtenerPerfilPorEmail(credencial.user.email);

    if (!perfil) {
        await auth.signOut();
        const errorPerfil = new Error('Tu usuario no está vinculado a ningún jugador en la base de datos.');
        errorPerfil.code = 'auth/usuario-sin-perfil';
        throw errorPerfil;
    }

    return perfil;
}

export async function entrarComoInvitado() {
    if (auth && auth.currentUser) {
        await auth.signOut();
    }
    sessionStorage.setItem(CLAVE_INVITADO, 'true');
}

export function esModoInvitado() {
    return sessionStorage.getItem(CLAVE_INVITADO) === 'true';
}

export async function cerrarSesion() {
    sessionStorage.removeItem(CLAVE_INVITADO);
    if (auth && auth.currentUser) {
        await auth.signOut();
    }
}

export function observarEstadoSesion(callback) {
    if (esModoInvitado()) {
        callback({ autenticado: true, rol: 'invitado', perfil: null });
        return () => {};
    }

    if (!auth) {
        callback({ autenticado: false, rol: null, perfil: null });
        return () => {};
    }

    return auth.onAuthStateChanged(async (user) => {
        if (!user) {
            callback({ autenticado: false, rol: null, perfil: null });
            return;
        }

        try {
            const perfil = await obtenerPerfilPorEmail(user.email);
            if (!perfil) {
                await auth.signOut();
                callback({ autenticado: false, rol: null, perfil: null });
                return;
            }
            callback({ autenticado: true, rol: perfil.rol, perfil });
        } catch (error) {
            console.error('Error al verificar el perfil del usuario:', error);
            callback({ autenticado: false, rol: null, perfil: null });
        }
    });
}

/**
 * Reautentica al usuario actual (requisito de Firebase antes de cambiar email o contraseña).
 */
async function reautenticarUsuarioActual(passwordActual) {
    const user = auth?.currentUser;
    if (!user || !user.email) {
        throw new Error('No hay una sesión activa.');
    }
    const credencial = firebase.auth.EmailAuthProvider.credential(user.email, passwordActual);
    await user.reauthenticateWithCredential(credencial);
    return user;
}

/**
 * Actualiza el nombre visible en la web (nombreWeb) en Firestore sin tocar nombreJuego.
 */
export async function actualizarNombreWeb(usuarioId, nuevoNombre) {
    const nombreLimpio = nuevoNombre.trim();
    if (!nombreLimpio) {
        throw new Error('El nombre no puede estar vacío.');
    }
    await db.collection('usuarios').doc(usuarioId).update({
        nombreWeb: nombreLimpio
    });
}

/**
 * Cambia el identificador de acceso (ID/alias sin '@' o correo real) en Auth y Firestore.
 */
export async function actualizarIdentificadorAcceso(perfilActual, nuevoIdentificador, passwordActual) {
    const nuevoEmailAuth = normalizarIdentificador(nuevoIdentificador);
    if (!nuevoEmailAuth) {
        throw new Error('Ingresá un usuario o correo válido.');
    }
    if (nuevoEmailAuth === perfilActual.email) {
        throw new Error('El usuario o correo ingresado es igual al actual.');
    }

    const user = await reautenticarUsuarioActual(passwordActual);
    const emailAnterior = user.email;

    // 1. Actualizar en Firebase Auth
    await user.updateEmail(nuevoEmailAuth);

    // 2. Actualizar en Firestore (usuarios y migrar documento en cuentas)
    await db.collection('usuarios').doc(perfilActual.id).update({
        email: nuevoEmailAuth
    });

    await db.collection('cuentas').doc(nuevoEmailAuth).set({
        usuarioId: perfilActual.id,
        rol: perfilActual.rol
    });

    if (emailAnterior && emailAnterior !== nuevoEmailAuth) {
        await db.collection('cuentas').doc(emailAnterior).delete();
    }

    return nuevoEmailAuth;
}

/**
 * Cambia la contraseña en Firebase Auth.
 */
export async function actualizarPassword(passwordActual, nuevaPassword) {
    if (!nuevaPassword || nuevaPassword.length < 6) {
        throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
    }
    const user = await reautenticarUsuarioActual(passwordActual);
    await user.updatePassword(nuevaPassword);
}
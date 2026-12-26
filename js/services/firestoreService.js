import { db } from '../config/firebase.js';
import { limpiarTexto } from '../utils/formatters.js';

// Estado interno en memoria para modo local de respaldo
let usuariosLocales = [
    { id: "j01", nombreJuego: "Alain", nombreWeb: "Alain", rol: "admin", orden: 1 },
    { id: "j02", nombreJuego: "Belphegor", nombreWeb: "Belphegor", rol: "jugador", orden: 2 }
];

let compisLocales = [
    { id: "1", orden: 1, tipo: "Hada", nombre: "Magearna - Gladio", niveles: { j01: "3/5", j02: "-" } },
    { id: "2", orden: 2, tipo: "Fuego", nombre: "Charizard - Lionel (Archi)", niveles: { j01: "-", j02: "1/5" } }
];

let callbackUsuariosLocal = null;
let callbackCompisLocal = null;

function ordenarUsuarios(lista) {
    return [...lista].sort((a, b) => (a.orden ?? Number.MAX_SAFE_INTEGER) - (b.orden ?? Number.MAX_SAFE_INTEGER));
}

function ordenarCompis(lista) {
    return [...lista].sort((a, b) => {
        const ordenA = a.orden ?? Number.MAX_SAFE_INTEGER;
        const ordenB = b.orden ?? Number.MAX_SAFE_INTEGER;
        if (ordenA !== ordenB) return ordenA - ordenB;
        return a.tipo.localeCompare(b.tipo);
    });
}

// ==========================================
// SUSCRIPCIONES EN TIEMPO REAL
// ==========================================
export function suscribirUsuarios(onUpdate) {
    if (db) {
        return db.collection("usuarios").onSnapshot((snapshot) => {
            const lista = [];
            snapshot.forEach((doc) => lista.push({ id: doc.id, ...doc.data() }));
            onUpdate(ordenarUsuarios(lista));
        });
    } else {
        callbackUsuariosLocal = onUpdate;
        onUpdate(ordenarUsuarios(usuariosLocales));
        return () => {};
    }
}

export function suscribirCompis(onUpdate) {
    if (db) {
        return db.collection("compis").onSnapshot((snapshot) => {
            const lista = [];
            snapshot.forEach((doc) => lista.push({ id: doc.id, ...doc.data() }));
            onUpdate(ordenarCompis(lista));
        });
    } else {
        callbackCompisLocal = onUpdate;
        onUpdate(ordenarCompis(compisLocales));
        return () => {};
    }
}

// ==========================================
// OPERACIONES SOBRE NIVELES
// ==========================================
export async function actualizarNivelCompi(compiId, usuarioId, nuevoNivel) {
    if (db) {
        const batch = db.batch();
        const compiRef = db.collection("compis").doc(compiId);
        const usuarioRef = db.collection("usuarios").doc(usuarioId);

        batch.update(compiRef, {
            [`niveles.${usuarioId}`]: nuevoNivel
        });
        batch.update(usuarioRef, {
            ultimaModificacion: firebase.firestore.FieldValue.serverTimestamp()
        });

        await batch.commit();
    } else {
        const compi = compisLocales.find(c => c.id === compiId);
        if (compi) {
            if (!compi.niveles) compi.niveles = {};
            compi.niveles[usuarioId] = nuevoNivel;
            if (callbackCompisLocal) callbackCompisLocal(ordenarCompis(compisLocales));
        }

        const usuario = usuariosLocales.find(u => u.id === usuarioId);
        if (usuario) {
            usuario.ultimaModificacion = new Date().toISOString();
            if (callbackUsuariosLocal) callbackUsuariosLocal(ordenarUsuarios(usuariosLocales));
        }
    }
}

// ==========================================
// OPERACIONES SOBRE USUARIOS
// ==========================================
export async function crearUsuario(nombre, usuariosActuales) {
    const maxOrden = usuariosActuales.length > 0
        ? Math.max(...usuariosActuales.map(u => u.orden || 0))
        : 0;
    const maxNumeroId = usuariosActuales.reduce((max, u) => {
        const match = /^j(\d+)$/i.exec(u.id);
        return match ? Math.max(max, Number(match[1])) : max;
    }, 0);

    const nuevoOrden = maxOrden + 1;
    const siguienteNum = Math.max(nuevoOrden, maxNumeroId + 1);
    const nuevoId = `j${String(siguienteNum).padStart(2, '0')}`;

    const nuevoUsuario = {
        nombreJuego: nombre,
        nombreWeb: nombre,
        rol: "jugador",
        orden: nuevoOrden
    };

    if (db) {
        await db.collection("usuarios").doc(nuevoId).set(nuevoUsuario);
    } else {
        usuariosLocales.push({ id: nuevoId, ...nuevoUsuario });
        if (callbackUsuariosLocal) callbackUsuariosLocal(ordenarUsuarios(usuariosLocales));
    }
}

export async function eliminarUsuario(usuarioId) {
    if (db) {
        await db.collection("usuarios").doc(usuarioId).delete();
    } else {
        usuariosLocales = usuariosLocales.filter(u => u.id !== usuarioId);
        if (callbackUsuariosLocal) callbackUsuariosLocal(ordenarUsuarios(usuariosLocales));
    }
}

// ==========================================
// OPERACIONES SOBRE COMPIS
// ==========================================
export async function crearCompi(tipo, nombre, extras, compisActuales) {
    const compisDelMismoTipo = compisActuales.filter(c => limpiarTexto(c.tipo) === limpiarTexto(tipo));
    const ultimoOrdenTipo = compisDelMismoTipo.length > 0
        ? Math.max(...compisDelMismoTipo.map(c => c.orden || 0))
        : compisActuales.length + 1;

    const nuevoCompi = {
        orden: ultimoOrdenTipo + 0.01,
        tipo: tipo,
        nombre: nombre,
        reclutamiento: extras?.reclutamiento || "-",
        entornoEX: extras?.entornoEX || "No",
        bajaResiliencia: extras?.bajaResiliencia || "No",
        aplicaVulnerabilidad: extras?.aplicaVulnerabilidad || "No",
        niveles: {}
    };

    if (db) {
        await db.collection("compis").add(nuevoCompi);
    } else {
        compisLocales.push({ id: Date.now().toString(), ...nuevoCompi });
        if (callbackCompisLocal) callbackCompisLocal(ordenarCompis(compisLocales));
    }
}

export async function actualizarCompi(compiId, datosActualizados) {
    const payload = {
        tipo: datosActualizados.tipo,
        nombre: datosActualizados.nombre,
        reclutamiento: datosActualizados.reclutamiento || "-",
        entornoEX: datosActualizados.entornoEX || "No",
        bajaResiliencia: datosActualizados.bajaResiliencia || "No",
        aplicaVulnerabilidad: datosActualizados.aplicaVulnerabilidad || "No"
    };

    if (db) {
        await db.collection("compis").doc(compiId).update(payload);
    } else {
        const idx = compisLocales.findIndex(c => c.id === compiId);
        if (idx !== -1) {
            compisLocales[idx] = { ...compisLocales[idx], ...payload };
            if (callbackCompisLocal) callbackCompisLocal(ordenarCompis(compisLocales));
        }
    }
}

export async function eliminarCompi(compiId) {
    if (db) {
        await db.collection("compis").doc(compiId).delete();
    } else {
        compisLocales = compisLocales.filter(c => c.id !== compiId);
        if (callbackCompisLocal) callbackCompisLocal(ordenarCompis(compisLocales));
    }
}
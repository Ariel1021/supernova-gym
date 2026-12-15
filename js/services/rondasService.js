import { db } from '../config/firebase.js';

const COLECCION = 'eventos_rondas';
const DOC_ACTUAL = 'actual';

let eventoLocal = null;
let callbackLocal = null;

function notificarLocal() {
    if (callbackLocal) {
        callbackLocal(eventoLocal ? structuredClone(eventoLocal) : null);
    }
}

/**
 * Devuelve la condición que corresponde a un combate en una ronda dada.
 * Rondas 1..3 -> null (sin condición especial)
 * Rondas 4+   -> ciclo de 3 condiciones base: índice (numeroRonda - 4) % 3
 */
export function obtenerCondicionParaRonda(combateConfig, numeroRonda) {
    if (numeroRonda <= 3) return null;
    const condiciones = combateConfig?.condicionesBase || [];
    if (condiciones.length === 0) return '-';
    const indice = (numeroRonda - 4) % condiciones.length;
    return condiciones[indice] || '-';
}

/**
 * Cantidad de filas de registros por combate según el número de ronda:
 * - Rondas 1 a 3: 1 fila
 * - Rondas 4 a 6: 3 filas
 * - Rondas 7+:    4 filas
 */
export function obtenerCantidadFilasRonda(numeroRonda) {
    if (numeroRonda <= 3) return 1;
    if (numeroRonda <= 6) return 3;
    return 4;
}

/**
 * Calcula los tickets obtenibles hasta la fecha según el día del evento:
 * Fórmula: 9 + (día * 3)
 */
export function calcularObteniblesHastaLaFecha(dia) {
    const d = Math.max(1, Number(dia) || 1);
    return 9 + d * 3;
}

function construirRondaVacia(numeroRonda, estadoInicial = 'pendiente') {
    const filas = obtenerCantidadFilasRonda(numeroRonda);
    const combates = {};

    for (let i = 0; i < 8; i++) {
        combates[String(i)] = {
            estado: estadoInicial, // 'completado' | 'pendiente' | 'sin_comenzar'
            registros: Array.from({ length: filas }, () => ({
                usuarioId: '',
                tickets: ''
            }))
        };
    }

    return {
        numero: numeroRonda,
        combates
    };
}

// ==========================================
// SUSCRIPCIÓN EN TIEMPO REAL
// ==========================================
export function suscribirEventoRondas(onUpdate) {
    if (db) {
        return db.collection(COLECCION).doc(DOC_ACTUAL).onSnapshot((doc) => {
            if (!doc.exists) {
                onUpdate(null);
                return;
            }
            onUpdate({ id: doc.id, ...doc.data() });
        });
    } else {
        callbackLocal = onUpdate;
        onUpdate(eventoLocal);
        return () => {};
    }
}

// ==========================================
// GUARDAR CONFIGURACIÓN INICIAL (8 COMBATES + REGLA RONDA 7)
// ==========================================
export async function guardarConfiguracionEvento(combatesConfig, reglaRonda7, eventoActual, reiniciarRondas = true) {
    const rondas = (!reiniciarRondas && eventoActual?.rondas?.length)
        ? eventoActual.rondas
        : [
            construirRondaVacia(1, 'pendiente'),
            construirRondaVacia(2, 'sin_comenzar'),
            construirRondaVacia(3, 'sin_comenzar')
        ];

    const ticketsConfig = (!reiniciarRondas && eventoActual?.ticketsConfig?.dia)
        ? { dia: Number(eventoActual.ticketsConfig.dia) || 1 }
        : { dia: 1 };

    const payload = {
        combates: combatesConfig,
        reglaRonda7: reglaRonda7 || 'A PARTIR DE AQUÍ SÓLO SIRVE EL DAÑO SUPEREFICAZ',
        rondas,
        ticketsConfig,
        actualizadoEn: new Date().toISOString()
    };

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).set(payload);
    } else {
        eventoLocal = payload;
        notificarLocal();
    }
}

// ==========================================
// AGREGAR / QUITAR FILAS DE JUGADORES EN UNA RONDA
// ==========================================
export async function agregarFilaEnRonda(eventoActual, numeroRonda) {
    if (!eventoActual) return;

    const rondasActualizadas = eventoActual.rondas.map(ronda => {
        if (ronda.numero !== numeroRonda) return ronda;

        const nuevosCombates = {};
        for (let i = 0; i < 8; i++) {
            const key = String(i);
            const combate = ronda.combates[key];
            nuevosCombates[key] = {
                ...combate,
                registros: [...(combate.registros || []), { usuarioId: '', tickets: '' }]
            };
        }

        return { ...ronda, combates: nuevosCombates };
    });

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({ rondas: rondasActualizadas });
    } else {
        eventoLocal = { ...eventoActual, rondas: rondasActualizadas };
        notificarLocal();
    }
}

export async function quitarFilaEnRonda(eventoActual, numeroRonda) {
    if (!eventoActual) return;

    const rondasActualizadas = eventoActual.rondas.map(ronda => {
        if (ronda.numero !== numeroRonda) return ronda;

        const nuevosCombates = {};
        for (let i = 0; i < 8; i++) {
            const key = String(i);
            const combate = ronda.combates[key];
            const regs = combate.registros || [];
            nuevosCombates[key] = {
                ...combate,
                registros: regs.length > 1 ? regs.slice(0, -1) : regs
            };
        }

        return { ...ronda, combates: nuevosCombates };
    });

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({ rondas: rondasActualizadas });
    } else {
        eventoLocal = { ...eventoActual, rondas: rondasActualizadas };
        notificarLocal();
    }
}

// ==========================================
// AGREGAR / QUITAR RONDAS
// ==========================================
export async function agregarSiguienteRonda(eventoActual) {
    if (!eventoActual) return;

    const rondasActuales = [...(eventoActual.rondas || [])];
    const siguienteNumero = rondasActuales.length > 0
        ? Math.max(...rondasActuales.map(r => r.numero)) + 1
        : 1;

    const ultimaRonda = rondasActuales[rondasActuales.length - 1];
    const todosCompletadosEnActual = ultimaRonda
        ? Object.values(ultimaRonda.combates || {}).every(c => c.estado === 'completado')
        : true;
    const estadoNuevo = todosCompletadosEnActual ? 'pendiente' : 'sin_comenzar';

    rondasActuales.push(construirRondaVacia(siguienteNumero, estadoNuevo));

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({
            rondas: rondasActuales
        });
    } else {
        eventoLocal = { ...eventoActual, rondas: rondasActuales };
        notificarLocal();
    }
}

export async function eliminarUltimaRonda(eventoActual) {
    if (!eventoActual || !eventoActual.rondas || eventoActual.rondas.length <= 3) return;

    const rondasActuales = eventoActual.rondas.slice(0, -1);

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({
            rondas: rondasActuales
        });
    } else {
        eventoLocal = { ...eventoActual, rondas: rondasActuales };
        notificarLocal();
    }
}

// ==========================================
// ACTUALIZAR ESTADO Y REGISTROS (SOLO ADMIN)
// ==========================================
export async function actualizarEstadoCombate(eventoActual, numeroRonda, combateIdx, nuevoEstado) {
    if (!eventoActual) return;

    const rondasActualizadas = eventoActual.rondas.map(ronda => {
        if (ronda.numero !== numeroRonda) return ronda;
        const key = String(combateIdx);
        return {
            ...ronda,
            combates: {
                ...ronda.combates,
                [key]: {
                    ...ronda.combates[key],
                    estado: nuevoEstado
                }
            }
        };
    });

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({
            rondas: rondasActualizadas
        });
    } else {
        eventoLocal = { ...eventoActual, rondas: rondasActualizadas };
        notificarLocal();
    }
}

export async function actualizarRegistroCombate(eventoActual, numeroRonda, combateIdx, filaIdx, campo, valor) {
    if (!eventoActual) return;

    const rondasActualizadas = eventoActual.rondas.map(ronda => {
        if (ronda.numero !== numeroRonda) return ronda;
        const key = String(combateIdx);
        const combate = ronda.combates[key];
        const nuevosRegistros = combate.registros.map((reg, idx) => {
            if (idx !== filaIdx) return reg;
            return {
                ...reg,
                [campo]: valor
            };
        });

        return {
            ...ronda,
            combates: {
                ...ronda.combates,
                [key]: {
                    ...combate,
                    registros: nuevosRegistros
                }
            }
        };
    });

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({
            rondas: rondasActualizadas
        });
    } else {
        eventoLocal = { ...eventoActual, rondas: rondasActualizadas };
        notificarLocal();
    }
}

// ==========================================
// ACTUALIZAR DÍA DEL EVENTO PARA TICKETS (ADMIN)
// ==========================================
export async function actualizarParametrosTickets(eventoActual, { dia }) {
    if (!eventoActual) return;

    const diaNormalizado = Math.max(1, Math.floor(Number(dia) || 1));
    const ticketsConfig = {
        dia: diaNormalizado
    };

    if (db) {
        await db.collection(COLECCION).doc(DOC_ACTUAL).update({
            ticketsConfig
        });
    } else {
        eventoLocal = { ...eventoActual, ticketsConfig };
        notificarLocal();
    }
}
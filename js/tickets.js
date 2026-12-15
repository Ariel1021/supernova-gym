import { firebaseConectado } from './config/firebase.js';
import { observarEstadoSesion, cerrarSesion } from './services/authService.js';
import { suscribirUsuarios } from './services/firestoreService.js';
import {
    suscribirEventoRondas,
    actualizarParametrosTickets,
    calcularObteniblesHastaLaFecha
} from './services/rondasService.js?v=4';
import { renderizarTablaTickets } from './ui/ticketsRenderer.js?v=1';
import { renderizarMiniMenu } from './ui/navbar.js';

const TOTAL_EVENTO_FIJO = 30;
let timerGuardadoDia = null;

const state = {
    sesion: null,
    usuarios: [],
    evento: null,
    datosIniciados: false
};

const dom = {
    infoUsuarioActivo: document.getElementById('infoUsuarioActivo'),
    estadoConexion: document.getElementById('estadoConexion'),
    btnCerrarSesion: document.getElementById('btnCerrarSesion'),
    inputDiaEvento: document.getElementById('inputDiaEvento'),
    inputObteniblesFecha: document.getElementById('inputObteniblesFecha'),
    inputTotalObtenibles: document.getElementById('inputTotalObtenibles'),
    estadoGuardadoDia: document.getElementById('estadoGuardadoDia'),
    mensajeSinDatosTickets: document.getElementById('mensajeSinDatosTickets'),
    contenedorTablaTickets: document.getElementById('contenedorTablaTickets')
};

function esAdmin() {
    return state.sesion?.rol === 'admin';
}

function normalizarDia(valor) {
    const numero = Number(valor);
    if (!Number.isFinite(numero) || numero < 1) return 1;
    return Math.floor(numero);
}

function actualizarBadgeConexion() {
    if (firebaseConectado) {
        dom.estadoConexion.textContent = 'Conectado a la nube';
        dom.estadoConexion.className = 'text-xs bg-green-600 text-white px-2 py-1 rounded';
    } else {
        dom.estadoConexion.textContent = 'Modo Local (Sin Firebase)';
        dom.estadoConexion.className = 'text-xs bg-yellow-600 text-white px-2 py-1 rounded';
    }
}

function mostrarEstadoGuardado(texto, esError = false) {
    dom.estadoGuardadoDia.textContent = texto;
    dom.estadoGuardadoDia.className = `text-xs ${esError ? 'text-red-400' : 'text-emerald-400'}`;
    dom.estadoGuardadoDia.classList.remove('hidden');
}

function sincronizarInputsParametros(diaActual) {
    const adminActivo = esAdmin();
    dom.inputDiaEvento.disabled = !adminActivo || !state.evento;

    if (document.activeElement !== dom.inputDiaEvento) {
        dom.inputDiaEvento.value = diaActual;
    }
    dom.inputObteniblesFecha.value = calcularObteniblesHastaLaFecha(diaActual);
    dom.inputTotalObtenibles.value = TOTAL_EVENTO_FIJO;
}

function renderizarConDia(dia) {
    const diaNormalizado = normalizarDia(dia);
    const ticketsConfig = {
        dia: diaNormalizado,
        obteniblesHastaLaFecha: calcularObteniblesHastaLaFecha(diaNormalizado),
        totalObtenibles: TOTAL_EVENTO_FIJO
    };

    sincronizarInputsParametros(diaNormalizado);

    if (!state.evento || !state.evento.rondas || state.evento.rondas.length === 0) {
        dom.mensajeSinDatosTickets.classList.remove('hidden');
        dom.contenedorTablaTickets.classList.add('hidden');
        return;
    }

    dom.mensajeSinDatosTickets.classList.add('hidden');
    dom.contenedorTablaTickets.classList.remove('hidden');

    renderizarTablaTickets({
        evento: state.evento,
        usuarios: state.usuarios,
        ticketsConfig
    });
}

function refrescarVista() {
    const diaGuardado = state.evento?.ticketsConfig?.dia || 1;
    renderizarConDia(diaGuardado);
}

async function guardarDiaEnNube(diaNormalizado) {
    if (!esAdmin() || !state.evento) return;

    mostrarEstadoGuardado('Guardando...');
    try {
        await actualizarParametrosTickets(state.evento, {
            dia: diaNormalizado
        });
        mostrarEstadoGuardado('Guardado');
        setTimeout(() => dom.estadoGuardadoDia.classList.add('hidden'), 1800);
    } catch (error) {
        console.error('Error al guardar el día del evento:', error);
        mostrarEstadoGuardado('Error al guardar', true);
    }
}

function registrarEventos() {
    dom.btnCerrarSesion.addEventListener('click', async () => {
        await cerrarSesion();
        window.location.href = 'login.html';
    });

    dom.inputDiaEvento.addEventListener('input', () => {
        const valorCrudo = dom.inputDiaEvento.value;
        if (valorCrudo === '') return;

        const diaNormalizado = normalizarDia(valorCrudo);
        renderizarConDia(diaNormalizado);

        clearTimeout(timerGuardadoDia);
        timerGuardadoDia = setTimeout(() => {
            guardarDiaEnNube(diaNormalizado);
        }, 400);
    });

    dom.inputDiaEvento.addEventListener('blur', () => {
        const diaNormalizado = normalizarDia(dom.inputDiaEvento.value);
        dom.inputDiaEvento.value = diaNormalizado;
        renderizarConDia(diaNormalizado);
    });
}

function iniciar() {
    actualizarBadgeConexion();
    registrarEventos();

    observarEstadoSesion((sesion) => {
        if (!sesion || !sesion.autenticado) {
            window.location.href = 'login.html';
            return;
        }

        state.sesion = sesion;
        renderizarMiniMenu(sesion.rol);

        const etiquetasRol = { admin: 'Admin', jugador: 'Jugador', invitado: 'Solo lectura' };
        const nombreMostrar = sesion.perfil?.nombreWeb || sesion.perfil?.nombreJuego || 'Invitado';
        dom.infoUsuarioActivo.textContent = `${nombreMostrar} (${etiquetasRol[sesion.rol] || sesion.rol})`;

        if (!state.datosIniciados) {
            state.datosIniciados = true;

            suscribirUsuarios((usuarios) => {
                state.usuarios = usuarios;
                refrescarVista();
            });

            suscribirEventoRondas((evento) => {
                state.evento = evento;
                refrescarVista();
            });
        } else {
            refrescarVista();
        }
    });
}

iniciar();
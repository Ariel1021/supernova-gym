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

const state = {
    sesion: null,
    usuarios: [],
    evento: null
};

const dom = {
    infoUsuarioActivo: document.getElementById('infoUsuarioActivo'),
    estadoConexion: document.getElementById('estadoConexion'),
    btnCerrarSesion: document.getElementById('btnCerrarSesion'),
    inputDiaEvento: document.getElementById('inputDiaEvento'),
    inputObteniblesFecha: document.getElementById('inputObteniblesFecha'),
    inputTotalObtenibles: document.getElementById('inputTotalObtenibles'),
    btnGuardarTicketsConfig: document.getElementById('btnGuardarTicketsConfig'),
    mensajeSinDatosTickets: document.getElementById('mensajeSinDatosTickets'),
    contenedorTablaTickets: document.getElementById('contenedorTablaTickets')
};

function esAdmin() {
    return state.sesion?.rol === 'admin';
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

function sincronizarInputsParametros(ticketsConfig) {
    const adminActivo = esAdmin();
    dom.inputDiaEvento.disabled = !adminActivo;
    dom.inputTotalObtenibles.disabled = !adminActivo;
    dom.btnGuardarTicketsConfig.classList.toggle('hidden', !adminActivo || !state.evento);

    const diaActual = Number(ticketsConfig.dia) || 1;
    dom.inputDiaEvento.value = diaActual;
    dom.inputObteniblesFecha.value = calcularObteniblesHastaLaFecha(diaActual);
    dom.inputTotalObtenibles.value = ticketsConfig.totalObtenibles ?? 30;
}

function refrescarVista() {
    const diaGuardado = state.evento?.ticketsConfig?.dia || 1;
    const ticketsConfig = {
        dia: diaGuardado,
        obteniblesHastaLaFecha: calcularObteniblesHastaLaFecha(diaGuardado),
        totalObtenibles: state.evento?.ticketsConfig?.totalObtenibles ?? 30
    };

    sincronizarInputsParametros(ticketsConfig);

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

function registrarEventos() {
    dom.btnCerrarSesion.addEventListener('click', async () => {
        await cerrarSesion();
        window.location.href = 'login.html';
    });

    // Actualizar vista previa de obtenibles al cambiar el día
    dom.inputDiaEvento.addEventListener('input', () => {
        dom.inputObteniblesFecha.value = calcularObteniblesHastaLaFecha(dom.inputDiaEvento.value);
    });

    dom.btnGuardarTicketsConfig.addEventListener('click', async () => {
        if (!esAdmin() || !state.evento) return;

        dom.btnGuardarTicketsConfig.disabled = true;
        dom.btnGuardarTicketsConfig.textContent = 'Guardando...';

        try {
            await actualizarParametrosTickets(state.evento, {
                dia: dom.inputDiaEvento.value,
                totalObtenibles: dom.inputTotalObtenibles.value
            });
        } catch (error) {
            console.error('Error al guardar parámetros de tickets:', error);
            alert('No se pudieron guardar los parámetros.');
        } finally {
            dom.btnGuardarTicketsConfig.disabled = false;
            dom.btnGuardarTicketsConfig.textContent = 'Guardar Parámetros';
        }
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
        const nombreMostrar = sesion.perfil?.nombreJuego || 'Invitado';
        dom.infoUsuarioActivo.textContent = `${nombreMostrar} (${etiquetasRol[sesion.rol] || sesion.rol})`;

        suscribirUsuarios((usuarios) => {
            state.usuarios = usuarios;
            refrescarVista();
        });

        suscribirEventoRondas((evento) => {
            state.evento = evento;
            refrescarVista();
        });
    });
}

iniciar();
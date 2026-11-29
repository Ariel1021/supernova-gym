import { firebaseConectado } from './config/firebase.js';
import { TODOS_LOS_TIPOS, obtenerNombreVisible } from './utils/formatters.js';
import {
    suscribirUsuarios,
    suscribirCompis,
    actualizarNivelCompi,
    crearUsuario,
    eliminarUsuario,
    crearCompi,
    eliminarCompi
} from './services/firestoreService.js';
import { renderizarTabla } from './ui/tableRenderer.js';
import {
    abrirModalJugador,
    abrirModalCompi,
    cerrarModales,
    configurarEventosModales
} from './ui/modals.js';

import { inicializarListenersTooltip } from './ui/compiTooltip.js';

// ==========================================
// ESTADO DE LA APLICACIÓN
// ==========================================
const state = {
    usuarios: [],
    compis: [],
    isEditMode: false
};

// ==========================================
// ELEMENTOS DEL DOM
// ==========================================
const dom = {
    estadoConexion: document.getElementById('estadoConexion'),
    filtroJugador: document.getElementById('filtroJugador'),
    filtroTipo: document.getElementById('filtroTipo'),
    btnEdit: document.getElementById('btnEdit'),
    btnAbrirAgregarJugador: document.getElementById('btnAbrirAgregarJugador'),
    btnAbrirQuitarJugador: document.getElementById('btnAbrirQuitarJugador'),
    btnAbrirAgregarCompi: document.getElementById('btnAbrirAgregarCompi'),
    btnAbrirQuitarCompi: document.getElementById('btnAbrirQuitarCompi'),
    btnsCerrarModal: document.querySelectorAll('.btn-cerrar-modal')
};

// ==========================================
// FUNCIONES DE ACTUALIZACIÓN DE VISTA
// ==========================================
function actualizarBadgeConexion() {
    if (firebaseConectado) {
        dom.estadoConexion.textContent = "Conectado a la nube";
        dom.estadoConexion.className = "text-xs bg-green-600 text-white px-2 py-1 rounded";
    } else {
        dom.estadoConexion.textContent = "Modo Local (Sin Firebase)";
        dom.estadoConexion.className = "text-xs bg-yellow-600 text-white px-2 py-1 rounded";
    }
}

function inicializarFiltroTipos() {
    TODOS_LOS_TIPOS.forEach(tipo => {
        const opt = document.createElement('option');
        opt.value = tipo;
        opt.textContent = tipo;
        dom.filtroTipo.appendChild(opt);
    });
}

function actualizarFiltroJugadores() {
    const valorSeleccionado = dom.filtroJugador.value;
    dom.filtroJugador.innerHTML = '<option value="Todos">Todos los jugadores</option>';

    state.usuarios.forEach(usuario => {
        const opt = document.createElement('option');
        opt.value = usuario.id;
        opt.textContent = obtenerNombreVisible(usuario);
        dom.filtroJugador.appendChild(opt);
    });

    const sigueExistiendo = state.usuarios.some(u => u.id === valorSeleccionado);
    dom.filtroJugador.value = sigueExistiendo ? valorSeleccionado : "Todos";
}

function refrescarTabla() {
    renderizarTabla({
        usuarios: state.usuarios,
        compis: state.compis,
        filtroJugadorId: dom.filtroJugador.value,
        filtroTipo: dom.filtroTipo.value,
        isEditMode: state.isEditMode,
        onCambioNivel: (compiId, usuarioId, nuevoNivel) => {
            actualizarNivelCompi(compiId, usuarioId, nuevoNivel);
        }
    });
}

function toggleEditMode() {
    state.isEditMode = !state.isEditMode;
    dom.btnEdit.textContent = state.isEditMode
        ? "Guardar Cambios (Desactivar Edición)"
        : "Activar Modo Edición";
    dom.btnEdit.className = state.isEditMode
        ? "w-full bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-2.5 px-4 rounded shadow transition-colors"
        : "w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded shadow transition-colors";
    refrescarTabla();
}

// ==========================================
// REGISTRO DE EVENTOS E INICIALIZACIÓN
// ==========================================
function registrarEventos() {
    dom.filtroJugador.addEventListener('change', refrescarTabla);
    dom.filtroTipo.addEventListener('change', refrescarTabla);
    dom.btnEdit.addEventListener('click', toggleEditMode);

    dom.btnAbrirAgregarJugador.addEventListener('click', () => abrirModalJugador('agregar', state.usuarios));
    dom.btnAbrirQuitarJugador.addEventListener('click', () => abrirModalJugador('quitar', state.usuarios));
    dom.btnAbrirAgregarCompi.addEventListener('click', () => abrirModalCompi('agregar', state.compis));
    dom.btnAbrirQuitarCompi.addEventListener('click', () => abrirModalCompi('quitar', state.compis));

    dom.btnsCerrarModal.forEach(btn => btn.addEventListener('click', cerrarModales));

    configurarEventosModales({
        getUsuarios: () => state.usuarios,
        getCompis: () => state.compis,
        onCrearUsuario: crearUsuario,
        onEliminarUsuario: eliminarUsuario,
        onCrearCompi: crearCompi,
        onEliminarCompi: eliminarCompi
    });
}

function iniciarApp() {
    actualizarBadgeConexion();
    inicializarFiltroTipos();
    inicializarListenersTooltip();
    registrarEventos();

    suscribirUsuarios((nuevosUsuarios) => {
        state.usuarios = nuevosUsuarios;
        actualizarFiltroJugadores();
        refrescarTabla();
    });

    suscribirCompis((nuevosCompis) => {
        state.compis = nuevosCompis;
        refrescarTabla();
    });
}

iniciarApp();
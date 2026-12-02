import { firebaseConectado } from './config/firebase.js';
import { observarEstadoSesion, cerrarSesion } from './services/authService.js';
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
import { renderizarTabla } from './ui/tableRenderer.js?v=4';
import { inicializarListenersTooltip } from './ui/compiTooltip.js';
import {
    abrirModalJugador,
    abrirModalCompi,
    cerrarModales,
    configurarEventosModales
} from './ui/modals.js';

// ==========================================
// ESTADO DE LA APLICACIÓN
// ==========================================
const state = {
    sesion: null,
    usuarios: [],
    compis: [],
    isEditMode: false,
    datosIniciados: false
};

// ==========================================
// ELEMENTOS DEL DOM
// ==========================================
const dom = {
    infoUsuarioActivo: document.getElementById('infoUsuarioActivo'),
    estadoConexion: document.getElementById('estadoConexion'),
    btnCerrarSesion: document.getElementById('btnCerrarSesion'),
    panelGestionAdmin: document.getElementById('panelGestionAdmin'),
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
// PERMISOS Y VISTA DE SESIÓN
// ==========================================
function aplicarPermisosDeRol(sesion) {
    const etiquetasRol = {
        admin: 'Admin',
        jugador: 'Jugador',
        invitado: 'Solo lectura'
    };
    const nombreMostrar = sesion.perfil?.nombreJuego || 'Invitado';
    dom.infoUsuarioActivo.textContent = `${nombreMostrar} (${etiquetasRol[sesion.rol] || sesion.rol})`;

    // Gestión de jugadores y compis: exclusiva de admin
    if (sesion.rol === 'admin') {
        dom.panelGestionAdmin.classList.remove('hidden');
    } else {
        dom.panelGestionAdmin.classList.add('hidden');
    }

    // Modo edición: oculto para invitado
    if (sesion.rol === 'invitado') {
        state.isEditMode = false;
        dom.btnEdit.classList.add('hidden');
    } else {
        dom.btnEdit.classList.remove('hidden');
    }
}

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
        sesionActual: state.sesion,
        onCambioNivel: (compiId, usuarioId, nuevoNivel) => {
            actualizarNivelCompi(compiId, usuarioId, nuevoNivel);
        }
    });
}

function toggleEditMode() {
    if (!state.sesion || state.sesion.rol === 'invitado') return;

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
    dom.btnCerrarSesion.addEventListener('click', async () => {
        await cerrarSesion();
        window.location.href = 'login.html';
    });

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

    observarEstadoSesion((sesion) => {
        if (!sesion || !sesion.autenticado) {
            window.location.href = 'login.html';
            return;
        }

        state.sesion = sesion;
        aplicarPermisosDeRol(sesion);

        const btnAjustes = document.getElementById('btnAjustes');
        if (btnAjustes) {
            btnAjustes.classList.toggle('hidden', sesion.rol === 'invitado');
        }

        if (!state.datosIniciados) {
            state.datosIniciados = true;

            suscribirUsuarios((nuevosUsuarios) => {
                state.usuarios = nuevosUsuarios;
                actualizarFiltroJugadores();
                refrescarTabla();
            });

            suscribirCompis((nuevosCompis) => {
                state.compis = nuevosCompis;
                refrescarTabla();
            });
        } else {
            refrescarTabla();
        }
    });
}

iniciarApp();
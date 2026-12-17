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
    actualizarCompi,
    eliminarCompi
} from './services/firestoreService.js';
import { renderizarTabla } from './ui/tableRenderer.js';
import { inicializarListenersTooltip } from './ui/compiTooltip.js';
import {
    abrirModalAgregarJugador,
    abrirModalCompi,
    cerrarModales,
    configurarEventosModales
} from './ui/modals.js';
import { renderizarMiniMenu } from './ui/navbar.js';

const state = {
    sesion: null,
    usuarios: [],
    compis: [],
    filtrosActivos: [],
    isEditMode: false,
    datosIniciados: false
};

const ETIQUETAS_CATEGORIA = {
    jugador: 'Jugador',
    tipo: 'Tipo',
    reclutamiento: 'Reclutamiento',
    entornoEX: 'Entorno EX',
    bajaResiliencia: 'Baja Resiliencia',
    aplicaVulnerabilidad: 'Vulnerabilidad'
};

const dom = {
    infoUsuarioActivo: document.getElementById('infoUsuarioActivo'),
    estadoConexion: document.getElementById('estadoConexion'),
    btnCerrarSesion: document.getElementById('btnCerrarSesion'),
    panelGestionAdmin: document.getElementById('panelGestionAdmin'),
    selectCategoriaFiltro: document.getElementById('selectCategoriaFiltro'),
    selectValorFiltro: document.getElementById('selectValorFiltro'),
    btnAgregarFiltroOr: document.getElementById('btnAgregarFiltroOr'),
    btnAgregarFiltroAnd: document.getElementById('btnAgregarFiltroAnd'),
    btnLimpiarFiltros: document.getElementById('btnLimpiarFiltros'),
    contenedorChipsFiltros: document.getElementById('contenedorChipsFiltros'),
    btnEdit: document.getElementById('btnEdit'),
    btnAbrirAgregarJugador: document.getElementById('btnAbrirAgregarJugador'),
    btnAbrirAgregarCompi: document.getElementById('btnAbrirAgregarCompi'),
    btnsCerrarModal: document.querySelectorAll('.btn-cerrar-modal')
};

function actualizarOpcionesValorFiltro() {
    const categoria = dom.selectCategoriaFiltro.value;
    dom.selectValorFiltro.innerHTML = '';

    let opciones = [];

    if (categoria === 'jugador') {
        opciones = state.usuarios.map(u => ({
            valor: u.id,
            texto: obtenerNombreVisible(u)
        }));
    } else if (categoria === 'tipo') {
        opciones = TODOS_LOS_TIPOS.map(t => ({
            valor: t,
            texto: t
        }));
    } else if (categoria === 'reclutamiento') {
        const unicos = [...new Set(
            state.compis
                .map(c => (c.reclutamiento || '').trim())
                .filter(v => v && v !== '-')
        )].sort((a, b) => a.localeCompare(b));

        opciones = unicos.map(r => ({ valor: r, texto: r }));
    } else {
        opciones = [
            { valor: 'Si', texto: 'Sí' },
            { valor: 'No', texto: 'No' }
        ];
    }

    opciones.forEach(op => {
        const opt = document.createElement('option');
        opt.value = op.valor;
        opt.textContent = op.texto;
        dom.selectValorFiltro.appendChild(opt);
    });
}

function renderizarChipsFiltros() {
    const hayFiltros = state.filtrosActivos.length > 0;
    dom.contenedorChipsFiltros.classList.toggle('hidden', !hayFiltros);
    dom.btnLimpiarFiltros.classList.toggle('hidden', !hayFiltros);
    dom.contenedorChipsFiltros.innerHTML = '';

    state.filtrosActivos.forEach((filtro, idx) => {
        const esAnd = filtro.modo === 'and' && filtro.categoria !== 'jugador';
        const chip = document.createElement('span');
        chip.className = esAnd
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-950/90 text-red-200 border border-red-500/60'
            : 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-950/90 text-emerald-200 border border-emerald-500/60';

        const textoCategoria = ETIQUETAS_CATEGORIA[filtro.categoria] || filtro.categoria;
        const badgeModo = filtro.categoria === 'jugador'
            ? ''
            : `<span class="text-[10px] font-bold opacity-80">${esAnd ? 'Y' : 'O'}</span>`;

        chip.innerHTML = `
            ${badgeModo}
            <span class="font-semibold">${textoCategoria}:</span>
            <span>${filtro.etiqueta}</span>
            <button type="button" data-idx="${idx}" class="ml-1 hover:text-white font-bold leading-none" title="Quitar filtro">✕</button>
        `;

        chip.querySelector('button').addEventListener('click', () => {
            state.filtrosActivos.splice(idx, 1);
            renderizarChipsFiltros();
            refrescarTabla();
        });

        dom.contenedorChipsFiltros.appendChild(chip);
    });
}

function agregarFiltroActivo(modo = 'or') {
    const categoria = dom.selectCategoriaFiltro.value;
    const valor = dom.selectValorFiltro.value;
    if (!valor) return;

    const opcionSeleccionada = dom.selectValorFiltro.options[dom.selectValorFiltro.selectedIndex];
    const etiqueta = opcionSeleccionada ? opcionSeleccionada.textContent : valor;

    const modoFinal = categoria === 'jugador' ? 'or' : modo;
    const existente = state.filtrosActivos.find(f => f.categoria === categoria && f.valor === valor);

    if (existente) {
        existente.modo = modoFinal;
    } else {
        state.filtrosActivos.push({ categoria, valor, etiqueta, modo: modoFinal });
    }

    renderizarChipsFiltros();
    refrescarTabla();
}
function aplicarPermisosDeRol(sesion) {
    const etiquetasRol = {
        admin: 'Admin',
        jugador: 'Jugador',
        invitado: 'Solo lectura'
    };
    const nombreMostrar = sesion.perfil?.nombreWeb || sesion.perfil?.nombreJuego || 'Invitado';
    dom.infoUsuarioActivo.textContent = `${nombreMostrar} (${etiquetasRol[sesion.rol] || sesion.rol})`;

    if (sesion.rol === 'admin') {
        dom.panelGestionAdmin.classList.remove('hidden');
    } else {
        dom.panelGestionAdmin.classList.add('hidden');
    }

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

function refrescarTabla() {
    renderizarTabla({
        usuarios: state.usuarios,
        compis: state.compis,
        filtrosActivos: state.filtrosActivos,
        isEditMode: state.isEditMode,
        sesionActual: state.sesion,
        onCambioNivel: (compiId, usuarioId, nuevoNivel) => {
            actualizarNivelCompi(compiId, usuarioId, nuevoNivel);
        },
        onEditarCompi: (compi) => {
            if (state.sesion?.rol !== 'admin') return;
            abrirModalCompi(compi);
        },
        onEliminarCompi: async (compi) => {
            if (state.sesion?.rol !== 'admin') return;
            if (confirm(`¿Seguro que querés eliminar el compi "${compi.nombre}"?`)) {
                await eliminarCompi(compi.id);
            }
        },
        onEliminarJugador: async (usuarioId) => {
            if (state.sesion?.rol !== 'admin') return;
            await eliminarUsuario(usuarioId);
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
        ? "w-full sm:w-auto bg-yellow-600 hover:bg-yellow-500 text-white text-sm font-bold py-2 px-4 rounded shadow transition-colors"
        : "w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold py-2 px-4 rounded shadow transition-colors";
    refrescarTabla();
}

function registrarEventos() {
    dom.btnCerrarSesion.addEventListener('click', async () => {
        await cerrarSesion();
        window.location.href = 'login.html';
    });

    dom.selectCategoriaFiltro.addEventListener('change', actualizarOpcionesValorFiltro);
    dom.btnAgregarFiltroOr.addEventListener('click', () => agregarFiltroActivo('or'));
    dom.btnAgregarFiltroAnd.addEventListener('click', () => agregarFiltroActivo('and'));
    dom.btnLimpiarFiltros.addEventListener('click', () => {
        state.filtrosActivos = [];
        renderizarChipsFiltros();
        refrescarTabla();
    });

    dom.btnEdit.addEventListener('click', toggleEditMode);

    dom.btnAbrirAgregarJugador.addEventListener('click', () => abrirModalAgregarJugador());
    dom.btnAbrirAgregarCompi.addEventListener('click', () => abrirModalCompi());

    dom.btnsCerrarModal.forEach(btn => btn.addEventListener('click', cerrarModales));

    configurarEventosModales({
        getUsuarios: () => state.usuarios,
        getCompis: () => state.compis,
        onCrearUsuario: crearUsuario,
        onCrearCompi: crearCompi,
        onActualizarCompi: actualizarCompi
    });
}

function iniciarApp() {
    actualizarBadgeConexion();
    actualizarOpcionesValorFiltro();
    inicializarListenersTooltip();
    registrarEventos();

    observarEstadoSesion((sesion) => {
        if (!sesion || !sesion.autenticado) {
            window.location.href = 'login.html';
            return;
        }

        state.sesion = sesion;
        aplicarPermisosDeRol(sesion);
        renderizarMiniMenu(sesion.rol);

        if (!state.datosIniciados) {
            state.datosIniciados = true;

            suscribirUsuarios((nuevosUsuarios) => {
                state.usuarios = nuevosUsuarios;
                state.filtrosActivos = state.filtrosActivos.filter(f =>
                    f.categoria !== 'jugador' || nuevosUsuarios.some(u => u.id === f.valor)
                );
                actualizarOpcionesValorFiltro();
                renderizarChipsFiltros();
                refrescarTabla();
            });

            suscribirCompis((nuevosCompis) => {
                state.compis = nuevosCompis;
                actualizarOpcionesValorFiltro();
                refrescarTabla();
            });
        } else {
            refrescarTabla();
        }
    });
}

iniciarApp();
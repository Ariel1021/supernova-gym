import { firebaseConectado } from './config/firebase.js';
import { observarEstadoSesion, cerrarSesion } from './services/authService.js';
import { suscribirUsuarios } from './services/firestoreService.js';
import { TODOS_LOS_TIPOS } from './utils/formatters.js';
import {
    suscribirEventoRondas,
    guardarConfiguracionEvento,
    agregarSiguienteRonda,
    eliminarUltimaRonda,
    actualizarEstadoCombate,
    actualizarRegistroCombate,
    agregarFilaEnRonda,
    quitarFilaEnRonda
} from './services/rondasService.js?v=4';
import { renderizarTablaRondas } from './ui/rondasRenderer.js?v=2';
import { renderizarMiniMenu } from './ui/navbar.js';

const CONDICIONES_SUGERIDAS = [
    'Pegar en Especial',
    'Pegar en Fisico',
    'Daño rival - Mov. Aumentado'
];

const state = {
    sesion: null,
    usuarios: [],
    evento: null,
    datosIniciados: false,
    rondasEditablesManual: new Set()
};

const dom = {
    infoUsuarioActivo: document.getElementById('infoUsuarioActivo'),
    estadoConexion: document.getElementById('estadoConexion'),
    btnCerrarSesion: document.getElementById('btnCerrarSesion'),
    panelAdminRondas: document.getElementById('panelAdminRondas'),
    btnConfigurarEvento: document.getElementById('btnConfigurarEvento'),
    btnAgregarRonda: document.getElementById('btnAgregarRonda'),
    btnQuitarUltimaRonda: document.getElementById('btnQuitarUltimaRonda'),
    mensajeSinEvento: document.getElementById('mensajeSinEvento'),
    contenedorTablaRondas: document.getElementById('contenedorTablaRondas'),
    modalConfigurarEvento: document.getElementById('modalConfigurarEvento'),
    gridConfigCombates: document.getElementById('gridConfigCombates'),
    checkReiniciarRondas: document.getElementById('checkReiniciarRondas'),
    btnCerrarModalConfig: document.getElementById('btnCerrarModalConfig'),
    btnCancelarModalConfig: document.getElementById('btnCancelarModalConfig'),
    inputReglaRonda7: document.getElementById('inputReglaRonda7'),
    btnGuardarEvento: document.getElementById('btnGuardarEvento')
};

function esAdmin() {
    return state.sesion?.rol === 'admin';
}

function escaparAtributo(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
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

function refrescarVista() {
    const adminActivo = esAdmin();
    dom.panelAdminRondas.classList.toggle('hidden', !adminActivo);

    if (!state.evento || !state.evento.combates) {
        dom.mensajeSinEvento.classList.remove('hidden');
        dom.contenedorTablaRondas.classList.add('hidden');
        dom.btnAgregarRonda.classList.add('hidden');
        dom.btnQuitarUltimaRonda.classList.add('hidden');
        return;
    }

    dom.mensajeSinEvento.classList.add('hidden');
    dom.contenedorTablaRondas.classList.remove('hidden');

    if (adminActivo) {
        dom.btnAgregarRonda.classList.remove('hidden');
        const totalRondas = state.evento.rondas?.length || 0;
        dom.btnQuitarUltimaRonda.classList.toggle('hidden', totalRondas <= 3);
    }

    renderizarTablaRondas({
        evento: state.evento,
        usuarios: state.usuarios,
        esAdmin: adminActivo,
        rondasEditablesManual: state.rondasEditablesManual,
        onToggleEditarRonda: (numeroRonda) => {
            if (state.rondasEditablesManual.has(numeroRonda)) {
                state.rondasEditablesManual.delete(numeroRonda);
            } else {
                state.rondasEditablesManual.add(numeroRonda);
            }
            refrescarVista();
        },
        onCambioEstado: (numeroRonda, combateIdx, nuevoEstado) => {
            actualizarEstadoCombate(state.evento, numeroRonda, combateIdx, nuevoEstado);
        },
        onCambioRegistro: (numeroRonda, combateIdx, filaIdx, campo, valor) => {
            actualizarRegistroCombate(state.evento, numeroRonda, combateIdx, filaIdx, campo, valor);
        },
        onAgregarFila: (numeroRonda) => {
            agregarFilaEnRonda(state.evento, numeroRonda);
        },
        onQuitarFila: (numeroRonda) => {
            quitarFilaEnRonda(state.evento, numeroRonda);
        }
    });
}

function abrirModalConfiguracion() {
    if (!esAdmin()) return;

    dom.inputReglaRonda7.value = state.evento?.reglaRonda7 || 'A PARTIR DE AQUÍ SÓLO SIRVE EL DAÑO SUPEREFICAZ';

    dom.gridConfigCombates.innerHTML = '';
    const combatesPrevios = state.evento?.combates || [];

    for (let i = 0; i < 8; i++) {
        const previo = combatesPrevios[i] || {
            rival: '',
            debilidad: TODOS_LOS_TIPOS[i % TODOS_LOS_TIPOS.length],
            condicionesBase: [...CONDICIONES_SUGERIDAS]
        };

        const card = document.createElement('div');
        card.className = 'bg-gray-900 border border-gray-700 rounded-lg p-3.5 space-y-2.5';

        const opcionesTipo = TODOS_LOS_TIPOS.map(t =>
            `<option value="${escaparAtributo(t)}" ${t === previo.debilidad ? 'selected' : ''}>${escaparAtributo(t)}</option>`
        ).join('');

        card.innerHTML = `
            <div class="flex items-center justify-between border-b border-gray-700 pb-1.5">
                <span class="text-xs font-bold uppercase tracking-wider text-indigo-400">Combate #${i + 1}</span>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block text-[11px] text-gray-400 mb-1">Rival</label>
                    <input type="text" data-combate="${i}" data-campo="rival" value="${escaparAtributo(previo.rival)}" placeholder="Ej. Lider Roco"
                        class="w-full p-2 bg-gray-800 border border-gray-600 rounded text-xs text-white outline-none focus:border-indigo-400">
                </div>
                <div>
                    <label class="block text-[11px] text-gray-400 mb-1">Debilidad</label>
                    <select data-combate="${i}" data-campo="debilidad"
                        class="w-full p-2 bg-gray-800 border border-gray-600 rounded text-xs text-white outline-none">
                        ${opcionesTipo}
                    </select>
                </div>
            </div>
            <div class="space-y-1.5 pt-1">
                <label class="block text-[11px] text-gray-400">Condiciones cíclicas (Rondas 4, 5 y 6)</label>
                <input type="text" list="listaCondiciones" data-combate="${i}" data-cond="0" value="${escaparAtributo(previo.condicionesBase?.[0])}" placeholder="Condición Ronda 4 (Extra 1)"
                    class="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-xs text-white outline-none focus:border-indigo-400">
                <input type="text" list="listaCondiciones" data-combate="${i}" data-cond="1" value="${escaparAtributo(previo.condicionesBase?.[1])}" placeholder="Condición Ronda 5 (Extra 2)"
                    class="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-xs text-white outline-none focus:border-indigo-400">
                <input type="text" list="listaCondiciones" data-combate="${i}" data-cond="2" value="${escaparAtributo(previo.condicionesBase?.[2])}" placeholder="Condición Ronda 6 (Extra 3)"
                    class="w-full p-1.5 bg-gray-800 border border-gray-600 rounded text-xs text-white outline-none focus:border-indigo-400">
            </div>
        `;

        dom.gridConfigCombates.appendChild(card);
    }

    if (!document.getElementById('listaCondiciones')) {
        const datalist = document.createElement('datalist');
        datalist.id = 'listaCondiciones';
        CONDICIONES_SUGERIDAS.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c;
            datalist.appendChild(opt);
        });
        document.body.appendChild(datalist);
    }

    dom.checkReiniciarRondas.checked = !state.evento;
    dom.modalConfigurarEvento.classList.remove('hidden');
}

function cerrarModalConfiguracion() {
    dom.modalConfigurarEvento.classList.add('hidden');
}

async function manejarGuardarEvento() {
    if (!esAdmin()) return;

    const reglaRonda7 = dom.inputReglaRonda7.value.trim() || 'A PARTIR DE AQUÍ SÓLO SIRVE EL DAÑO SUPEREFICAZ';
    const combatesConfig = [];

    for (let i = 0; i < 8; i++) {
        const rival = dom.gridConfigCombates.querySelector(`[data-combate="${i}"][data-campo="rival"]`).value.trim();
        const debilidad = dom.gridConfigCombates.querySelector(`[data-combate="${i}"][data-campo="debilidad"]`).value;
        const c0 = dom.gridConfigCombates.querySelector(`[data-combate="${i}"][data-cond="0"]`).value.trim();
        const c1 = dom.gridConfigCombates.querySelector(`[data-combate="${i}"][data-cond="1"]`).value.trim();
        const c2 = dom.gridConfigCombates.querySelector(`[data-combate="${i}"][data-cond="2"]`).value.trim();

        if (!rival || !c0 || !c1 || !c2) {
            alert(`Completá el rival y las 3 condiciones del Combate #${i + 1}.`);
            return;
        }

        combatesConfig.push({
            indice: i,
            rival,
            debilidad,
            condicionesBase: [c0, c1, c2]
        });
    }

    dom.btnGuardarEvento.disabled = true;
    dom.btnGuardarEvento.textContent = 'Guardando...';

    try {
        await guardarConfiguracionEvento(
            combatesConfig,
            reglaRonda7,
            state.evento,
            dom.checkReiniciarRondas.checked
        );
        if (dom.checkReiniciarRondas.checked) {
            state.rondasEditablesManual.clear();
        }
        cerrarModalConfiguracion();
    } catch (error) {
        console.error('Error al guardar el evento:', error);
        alert('No se pudo guardar el evento. Revisá los permisos de Firestore.');
    } finally {
        dom.btnGuardarEvento.disabled = false;
        dom.btnGuardarEvento.textContent = 'Guardar Evento';
    }
}

function registrarEventos() {
    dom.btnCerrarSesion.addEventListener('click', async () => {
        await cerrarSesion();
        window.location.href = 'login.html';
    });

    dom.btnConfigurarEvento.addEventListener('click', abrirModalConfiguracion);
    dom.btnCerrarModalConfig.addEventListener('click', cerrarModalConfiguracion);
    dom.btnCancelarModalConfig.addEventListener('click', cerrarModalConfiguracion);
    dom.btnGuardarEvento.addEventListener('click', manejarGuardarEvento);

    dom.btnAgregarRonda.addEventListener('click', async () => {
        if (!esAdmin() || !state.evento) return;
        dom.btnAgregarRonda.disabled = true;
        try {
            await agregarSiguienteRonda(state.evento);
        } finally {
            dom.btnAgregarRonda.disabled = false;
        }
    });

    dom.btnQuitarUltimaRonda.addEventListener('click', async () => {
        if (!esAdmin() || !state.evento) return;
        if (!confirm('¿Eliminar la última ronda agregada y sus registros?')) return;
        dom.btnQuitarUltimaRonda.disabled = true;
        try {
            const rondas = state.evento.rondas || [];
            const ultimaRonda = rondas[rondas.length - 1];
            await eliminarUltimaRonda(state.evento);
            if (ultimaRonda) {
                state.rondasEditablesManual.delete(ultimaRonda.numero);
            }
        } finally {
            dom.btnQuitarUltimaRonda.disabled = false;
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
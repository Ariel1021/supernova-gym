import {
    TODOS_LOS_TIPOS,
    TIPOS_RECLUTAMIENTO,
    limpiarTexto,
    obtenerNombreVisible
} from '../utils/formatters.js';

let compiEditandoId = null;

export function cerrarModales() {
    compiEditandoId = null;
    document.getElementById('modalJugador').classList.add('hidden');
    document.getElementById('modalCompi').classList.add('hidden');
}

export function abrirModalAgregarJugador() {
    const modal = document.getElementById('modalJugador');
    const inputNombre = document.getElementById('inputNombreJugador');
    inputNombre.value = "";
    modal.classList.remove('hidden');
    inputNombre.focus();
}

function poblarSelectsCompi() {
    const selectTipo = document.getElementById('selectTipoCompi');
    const selectReclutamiento = document.getElementById('selectReclutamientoCompi');

    selectTipo.innerHTML = "";
    TODOS_LOS_TIPOS.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        selectTipo.appendChild(opt);
    });

    selectReclutamiento.innerHTML = "";
    TIPOS_RECLUTAMIENTO.forEach(rec => {
        const opt = document.createElement('option');
        opt.value = rec;
        opt.textContent = rec;
        selectReclutamiento.appendChild(opt);
    });
}

export function abrirModalCompi(compiAEditar = null) {
    const modal = document.getElementById('modalCompi');
    const titulo = document.getElementById('modalCompiTitulo');
    const selectTipo = document.getElementById('selectTipoCompi');
    const inputNombre = document.getElementById('inputNombreCompi');
    const selectReclutamiento = document.getElementById('selectReclutamientoCompi');
    const selectEntornoEX = document.getElementById('selectEntornoEX');
    const selectBajaResiliencia = document.getElementById('selectBajaResiliencia');
    const selectAplicaVulnerabilidad = document.getElementById('selectAplicaVulnerabilidad');
    const btn = document.getElementById('btnConfirmarCompi');

    poblarSelectsCompi();

    if (compiAEditar) {
        compiEditandoId = compiAEditar.id;
        titulo.textContent = "Editar Compi";
        selectTipo.value = compiAEditar.tipo || TODOS_LOS_TIPOS[0];
        inputNombre.value = compiAEditar.nombre || "";
        selectReclutamiento.value = compiAEditar.reclutamiento || "-";
        selectEntornoEX.value = compiAEditar.entornoEX || "No";
        selectBajaResiliencia.value = compiAEditar.bajaResiliencia || "No";
        selectAplicaVulnerabilidad.value = compiAEditar.aplicaVulnerabilidad || "No";
        btn.textContent = "Guardar Cambios";
        btn.className = "px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded transition";
    } else {
        compiEditandoId = null;
        titulo.textContent = "Agregar Nuevo Compi";
        inputNombre.value = "";
        selectEntornoEX.value = "No";
        selectBajaResiliencia.value = "No";
        selectAplicaVulnerabilidad.value = "No";
        btn.textContent = "Agregar";
        btn.className = "px-4 py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded transition";
    }

    modal.classList.remove('hidden');
    inputNombre.focus();
}

export function configurarEventosModales({ getUsuarios, getCompis, onCrearUsuario, onCrearCompi, onActualizarCompi }) {
    document.getElementById('btnConfirmarJugador').addEventListener('click', async () => {
        const nombre = document.getElementById('inputNombreJugador').value.trim();
        const usuarios = getUsuarios();
        const yaExiste = usuarios.some(u => limpiarTexto(obtenerNombreVisible(u)) === limpiarTexto(nombre));

        if (!nombre) return;
        if (yaExiste) {
            alert('Ya existe un jugador con ese nombre.');
            return;
        }

        await onCrearUsuario(nombre, usuarios);
        cerrarModales();
    });

    document.getElementById('btnConfirmarCompi').addEventListener('click', async () => {
        const tipo = document.getElementById('selectTipoCompi').value;
        const nombre = document.getElementById('inputNombreCompi').value.trim();

        if (!tipo || !nombre) return;

        const datos = {
            tipo,
            nombre,
            reclutamiento: document.getElementById('selectReclutamientoCompi').value || "-",
            entornoEX: document.getElementById('selectEntornoEX').value,
            bajaResiliencia: document.getElementById('selectBajaResiliencia').value,
            aplicaVulnerabilidad: document.getElementById('selectAplicaVulnerabilidad').value
        };

        if (compiEditandoId) {
            await onActualizarCompi(compiEditandoId, datos);
        } else {
            await onCrearCompi(tipo, nombre, datos, getCompis());
        }

        cerrarModales();
    });
}
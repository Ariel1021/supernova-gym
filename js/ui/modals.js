import {
    TODOS_LOS_TIPOS,
    TIPOS_RECLUTAMIENTO,
    limpiarTexto,
    obtenerNombreVisible
} from '../utils/formatters.js';

let accionActualJugador = 'agregar';
let accionActualCompi = 'agregar';

export function cerrarModales() {
    document.getElementById('modalJugador').classList.add('hidden');
    document.getElementById('modalCompi').classList.add('hidden');
}

export function abrirModalJugador(accion, usuarios) {
    accionActualJugador = accion;
    const modal = document.getElementById('modalJugador');
    const titulo = document.getElementById('modalJugadorTitulo');
    const campoNombre = document.getElementById('campoNombreJugador');
    const campoSelect = document.getElementById('campoSelectJugador');
    const inputNombre = document.getElementById('inputNombreJugador');
    const selectJugador = document.getElementById('selectEliminarJugador');
    const btn = document.getElementById('btnConfirmarJugador');

    inputNombre.value = "";
    modal.classList.remove('hidden');

    if (accion === 'agregar') {
        titulo.textContent = "Agregar Nuevo Jugador";
        campoNombre.classList.remove('hidden');
        campoSelect.classList.add('hidden');
        btn.textContent = "Agregar";
        btn.className = "px-4 py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded transition";
    } else {
        titulo.textContent = "Eliminar Jugador";
        campoNombre.classList.add('hidden');
        campoSelect.classList.remove('hidden');
        btn.textContent = "Eliminar";
        btn.className = "px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded transition";

        selectJugador.innerHTML = "";
        usuarios.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = obtenerNombreVisible(u);
            selectJugador.appendChild(opt);
        });
    }
}

export function abrirModalCompi(accion, compis) {
    accionActualCompi = accion;
    const modal = document.getElementById('modalCompi');
    const titulo = document.getElementById('modalCompiTitulo');
    const camposAgregar = document.getElementById('camposAgregarCompi');
    const camposQuitar = document.getElementById('camposQuitarCompi');
    const selectTipo = document.getElementById('selectTipoCompi');
    const inputNombre = document.getElementById('inputNombreCompi');
    const selectReclutamiento = document.getElementById('selectReclutamientoCompi');
    const selectEliminar = document.getElementById('selectEliminarCompi');
    const btn = document.getElementById('btnConfirmarCompi');

    // Limpiar y reiniciar campos del formulario
    inputNombre.value = "";
    document.getElementById('selectEntornoEX').value = "No";
    document.getElementById('selectBajaResiliencia').value = "No";
    document.getElementById('selectAplicaVulnerabilidad').value = "No";

    modal.classList.remove('hidden');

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

    if (accion === 'agregar') {
        titulo.textContent = "Agregar Nuevo Compi";
        camposAgregar.classList.remove('hidden');
        camposQuitar.classList.add('hidden');
        btn.textContent = "Agregar";
        btn.className = "px-4 py-2 bg-green-600 hover:bg-green-500 text-white font-bold rounded transition";
    } else {
        titulo.textContent = "Eliminar Compi";
        camposAgregar.classList.add('hidden');
        camposQuitar.classList.remove('hidden');
        btn.textContent = "Eliminar";
        btn.className = "px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded transition";

        selectEliminar.innerHTML = "";
        compis.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.id;
            opt.textContent = `[${c.tipo}] ${c.nombre}`;
            selectEliminar.appendChild(opt);
        });
    }
}

export function configurarEventosModales({ getUsuarios, getCompis, onCrearUsuario, onEliminarUsuario, onCrearCompi, onEliminarCompi }) {
    document.getElementById('btnConfirmarJugador').addEventListener('click', async () => {
        if (accionActualJugador === 'agregar') {
            const nombre = document.getElementById('inputNombreJugador').value.trim();
            const usuarios = getUsuarios();
            const yaExiste = usuarios.some(u => limpiarTexto(obtenerNombreVisible(u)) === limpiarTexto(nombre));

            if (nombre && !yaExiste) {
                await onCrearUsuario(nombre, usuarios);
            }
        } else {
            const usuarioId = document.getElementById('selectEliminarJugador').value;
            if (usuarioId) {
                await onEliminarUsuario(usuarioId);
            }
        }
        cerrarModales();
    });

    document.getElementById('btnConfirmarCompi').addEventListener('click', async () => {
        if (accionActualCompi === 'agregar') {
            const tipo = document.getElementById('selectTipoCompi').value;
            const nombre = document.getElementById('inputNombreCompi').value.trim();

            if (tipo && nombre) {
                const extras = {
                    reclutamiento: document.getElementById('selectReclutamientoCompi').value || "-",
                    entornoEX: document.getElementById('selectEntornoEX').value,
                    bajaResiliencia: document.getElementById('selectBajaResiliencia').value,
                    aplicaVulnerabilidad: document.getElementById('selectAplicaVulnerabilidad').value
                };

                await onCrearCompi(tipo, nombre, extras, getCompis());
            }
        } else {
            const compiId = document.getElementById('selectEliminarCompi').value;
            if (compiId) {
                await onEliminarCompi(compiId);
            }
        }
        cerrarModales();
    });
}
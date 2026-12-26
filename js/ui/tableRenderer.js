import {
    OPCIONES_NIVEL,
    limpiarTexto,
    sinTildes,
    obtenerNombreVisible,
    obtenerClaseColorNivel,
    formatearFecha
} from '../utils/formatters.js';

import {
    vincularTooltipACelda,
    vincularTooltipAJugador
} from './compiTooltip.js';

function puedeEditarColumna(sesionActual, usuarioId) {
    if (!sesionActual) return false;
    if (sesionActual.rol === 'admin') return true;
    if (sesionActual.rol === 'jugador') return sesionActual.perfil?.id === usuarioId;
    return false;
}

function obtenerUsuariosVisibles(usuarios, filtrosActivos) {
    const jugadoresFiltrados = filtrosActivos
        .filter(f => f.categoria === 'jugador')
        .map(f => f.valor);

    if (jugadoresFiltrados.length === 0) return usuarios;
    return usuarios.filter(u => jugadoresFiltrados.includes(u.id));
}

function compiCumpleFiltro(compi, filtro) {
    const valorBuscado = limpiarTexto(filtro.valor);

    switch (filtro.categoria) {
        case 'tipo':
            return limpiarTexto(compi.tipo) === valorBuscado;
        case 'reclutamiento':
            return limpiarTexto(compi.reclutamiento || '-') === valorBuscado;
        case 'entornoEX':
            return limpiarTexto(compi.entornoEX || 'No') === valorBuscado;
        case 'bajaResiliencia':
            return limpiarTexto(compi.bajaResiliencia || 'No') === valorBuscado;
        case 'aplicaVulnerabilidad':
            return limpiarTexto(compi.aplicaVulnerabilidad || 'No') === valorBuscado;
        default:
            return true;
    }
}

function filtrarCompis(compis, filtrosActivos) {
    const filtrosCompi = filtrosActivos.filter(f => f.categoria !== 'jugador');
    if (filtrosCompi.length === 0) return compis;

    const filtrosOr = filtrosCompi.filter(f => f.modo !== 'and');
    const filtrosAnd = filtrosCompi.filter(f => f.modo === 'and');

    return compis.filter(compi => {
        const cumpleOr = filtrosOr.length === 0 || filtrosOr.some(f => compiCumpleFiltro(compi, f));
        const cumpleAnd = filtrosAnd.length === 0 || filtrosAnd.every(f => compiCumpleFiltro(compi, f));
        return cumpleOr && cumpleAnd;
    });
}
function construirColgroup(usuariosVisibles, esVistaReducida) {
    const colgroup = document.createElement('colgroup');

    const colTipo = document.createElement('col');
    colTipo.className = 'w-[46px] min-w-[46px] md:w-[64px] md:min-w-[64px]';
    colgroup.appendChild(colTipo);

    const colCompi = document.createElement('col');
    colCompi.className = 'w-[112px] min-w-[112px] md:w-[208px] md:min-w-[208px]';
    colgroup.appendChild(colCompi);

    usuariosVisibles.forEach(() => {
        const colJugador = document.createElement('col');
        colJugador.className = esVistaReducida
            ? 'col-jugador-individual'
            : 'col-jugador';
        colgroup.appendChild(colJugador);
    });

    return colgroup;
}
function renderizarEncabezado(thead, usuariosVisibles, esVistaReducida, { esAdmin, onEliminarJugador }) {
    thead.innerHTML = '';
    const tr = document.createElement('tr');

    const thTipo = document.createElement('th');
    thTipo.className = 'px-0.5 py-2 text-center text-[11px] md:text-xs font-bold text-gray-300 w-[46px] min-w-[46px] max-w-[46px] md:w-[64px] md:min-w-[64px] md:max-w-[64px] border-r border-b border-gray-600 sticky top-0 left-0 bg-gray-900 z-30';
    thTipo.textContent = 'Tipo';
    tr.appendChild(thTipo);

    const thCompi = document.createElement('th');
    thCompi.className = 'px-2 py-2 text-left text-[11px] md:text-xs font-bold text-gray-300 w-[112px] min-w-[112px] max-w-[112px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] border-r border-b border-gray-600 sticky top-0 left-[46px] md:left-[64px] bg-gray-900 z-30';
    thCompi.textContent = 'Compi';
    tr.appendChild(thCompi);

    const estiloClaseNombre = esVistaReducida
        ? "text-xs font-semibold text-gray-300 text-center px-1.5 py-1"
        : "nombre-jugador text-[11px] md:text-xs font-semibold text-gray-300 mx-auto";

    const claseAnchoExtra = esVistaReducida
        ? "col-jugador-individual"
        : "col-jugador";

    usuariosVisibles.forEach(usuario => {
        const th = document.createElement('th');
        th.className = `relative group border-r border-b border-gray-600 sticky top-0 bg-gray-900 z-20 align-middle ${claseAnchoExtra}`;

        const nombreVisible = obtenerNombreVisible(usuario);
        const fechaFormateada = formatearFecha(usuario.ultimaModificacion);

        const divNombre = document.createElement('div');
        divNombre.className = `${estiloClaseNombre} cursor-pointer select-none`;
        divNombre.textContent = nombreVisible;
        vincularTooltipAJugador(divNombre, fechaFormateada);
        th.appendChild(divNombre);

        if (esAdmin && onEliminarJugador) {
            const btnEliminar = document.createElement('button');
            btnEliminar.type = 'button';
            btnEliminar.textContent = '✕';
            btnEliminar.title = `Eliminar a ${nombreVisible}`;
            btnEliminar.className = 'absolute top-0.5 right-0.5 w-4 h-4 flex items-center justify-center rounded bg-red-900/80 hover:bg-red-600 text-red-200 hover:text-white text-[9px] font-bold opacity-75 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity';
            btnEliminar.addEventListener('click', (e) => {
                e.stopPropagation();
                if (confirm(`¿Seguro que querés eliminar al jugador "${nombreVisible}"?`)) {
                    onEliminarJugador(usuario.id);
                }
            });
            th.appendChild(btnEliminar);
        }

        tr.appendChild(th);
    });

    thead.appendChild(tr);
}
function crearCeldaTipo(compi, rowSpan) {
    const tipoLimpio = sinTildes(compi.tipo);
    const rutaImagen = `assets/tipos/${tipoLimpio.toUpperCase()}.png`;

    const tdTipo = document.createElement('td');
    tdTipo.rowSpan = rowSpan;
    tdTipo.className = `px-0.5 py-1 text-[10px] md:text-xs font-bold text-center align-middle border-r border-b border-gray-600 w-[46px] min-w-[46px] max-w-[46px] md:w-[64px] md:min-w-[64px] md:max-w-[64px] sticky left-0 z-10 tipo-${tipoLimpio}`;

    tdTipo.innerHTML = `
        <div class="tipo-celda">
            <img src="${rutaImagen}" alt="${compi.tipo}" class="tipo-icono" onerror="this.style.display='none'">
            <span class="leading-tight break-words">${compi.tipo}</span>
        </div>
    `;

    return tdTipo;
}

function crearCeldaNombreCompi(compi, opcionesAdmin) {
    const tdNombre = document.createElement('td');
    tdNombre.className = "px-2 py-1 text-[11px] md:text-xs text-gray-200 border-r border-b border-gray-600 font-medium w-[112px] min-w-[112px] max-w-[112px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] sticky left-[46px] md:left-[64px] bg-gray-800 z-10 cursor-pointer select-none";
    tdNombre.innerHTML = `
        <span class="border-b border-dotted border-gray-500 hover:border-blue-400 hover:text-white transition-colors leading-tight inline-block">
            ${compi.nombre}
        </span>
    `;

    vincularTooltipACelda(tdNombre, compi, opcionesAdmin);
    return tdNombre;
}

function crearCeldaNivel({ compi, usuario, esVistaReducida, isEditMode, sesionActual, onCambioNivel }) {
    const tdNivel = document.createElement('td');
    const claseAnchoCelda = esVistaReducida
        ? "col-jugador-individual"
        : "col-jugador";
    tdNivel.className = `px-1 py-1 text-[11px] md:text-xs text-center border-r border-b border-gray-700 ${claseAnchoCelda}`;

    const nivelActual = (compi.niveles && compi.niveles[usuario.id]) ? compi.niveles[usuario.id] : "-";

    if (isEditMode && puedeEditarColumna(sesionActual, usuario.id)) {
        const select = document.createElement('select');
        select.className = "border border-gray-500 p-0.5 rounded bg-gray-700 text-white text-xs w-full text-center outline-none";
        select.onchange = (e) => onCambioNivel(compi.id, usuario.id, e.target.value);

        OPCIONES_NIVEL.forEach(opcion => {
            const opt = document.createElement('option');
            opt.value = opcion;
            opt.textContent = opcion;
            if (opcion === nivelActual) opt.selected = true;
            select.appendChild(opt);
        });
        tdNivel.appendChild(select);
    } else {
        const claseColor = obtenerClaseColorNivel(nivelActual);
        tdNivel.className += ` ${claseColor}`;
        tdNivel.textContent = nivelActual;
    }

    return tdNivel;
}

export function renderizarTabla({
    usuarios,
    compis,
    filtrosActivos = [],
    isEditMode,
    sesionActual,
    onCambioNivel,
    onEditarCompi,
    onEliminarCompi,
    onEliminarJugador
}) {
    const thead = document.getElementById('tableHead');
    const tbody = document.getElementById('tableBody');
    const tablaElement = document.querySelector('table');

    tablaElement.className = 'mx-auto w-max border-separate border-spacing-0 bg-gray-800 transicion-suave';

    const esAdmin = sesionActual?.rol === 'admin';
    const usuariosVisibles = obtenerUsuariosVisibles(usuarios, filtrosActivos);
    const esVistaReducida = usuariosVisibles.length > 0 && usuariosVisibles.length <= 4;

    const colgroupAnterior = tablaElement.querySelector('colgroup');
    if (colgroupAnterior) colgroupAnterior.remove();
    tablaElement.insertBefore(construirColgroup(usuariosVisibles, esVistaReducida), thead);

    renderizarEncabezado(thead, usuariosVisibles, esVistaReducida, {
        esAdmin,
        onEliminarJugador
    });

    const compisFiltrados = filtrarCompis(compis, filtrosActivos);

    tbody.innerHTML = '';

    if (compisFiltrados.length === 0) {
        const trVacio = document.createElement('tr');
        const tdVacio = document.createElement('td');
        tdVacio.colSpan = 2 + usuariosVisibles.length;
        tdVacio.className = 'py-8 px-4 text-center text-sm text-gray-400';
        tdVacio.textContent = 'Ningún compi coincide con los filtros seleccionados.';
        trVacio.appendChild(tdVacio);
        tbody.appendChild(trVacio);
        return;
    }

    let currentTipo = "";

    compisFiltrados.forEach((compi) => {
        const tr = document.createElement('tr');
        tr.className = "cell-hover";

        if (limpiarTexto(compi.tipo) !== limpiarTexto(currentTipo)) {
            currentTipo = compi.tipo;
            const tipoRowSpan = compisFiltrados.filter(c => limpiarTexto(c.tipo) === limpiarTexto(currentTipo)).length;
            tr.appendChild(crearCeldaTipo(compi, tipoRowSpan));
        }

        tr.appendChild(crearCeldaNombreCompi(compi, {
            esAdmin,
            onEditarCompi,
            onEliminarCompi
        }));

        usuariosVisibles.forEach(usuario => {
            tr.appendChild(crearCeldaNivel({
                compi,
                usuario,
                esVistaReducida,
                isEditMode,
                sesionActual,
                onCambioNivel
            }));
        });

        tbody.appendChild(tr);
    });
}
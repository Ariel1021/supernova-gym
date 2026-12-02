import {
    OPCIONES_NIVEL,
    limpiarTexto,
    sinTildes,
    obtenerNombreVisible,
    obtenerClaseColorNivel
} from '../utils/formatters.js';

import { 
    vincularTooltipACelda
} from './compiTooltip.js';

function puedeEditarColumna(sesionActual, usuarioId) {
    if (!sesionActual) return false;
    if (sesionActual.rol === 'admin') return true;
    if (sesionActual.rol === 'jugador') return sesionActual.perfil?.id === usuarioId;
    return false;
}

function construirColgroup(usuarios, filtroJugadorId) {
    const colgroup = document.createElement('colgroup');

    // Columna 1: Tipo (64px exactos)
    const colTipo = document.createElement('col');
    colTipo.style.width = '64px';
    colTipo.style.minWidth = '64px';
    colgroup.appendChild(colTipo);

    // Columna 2: Compi (144px en móvil, 208px en desktop)
    const colCompi = document.createElement('col');
    colCompi.className = 'w-[144px] min-w-[144px] md:w-[208px] md:min-w-[208px]';
    colgroup.appendChild(colCompi);

    // Columnas de jugadores
    usuarios.forEach(usuario => {
        if (filtroJugadorId === "Todos" || filtroJugadorId === usuario.id) {
            const colJugador = document.createElement('col');
            colJugador.style.width = (filtroJugadorId !== "Todos") ? '100px' : '40px';
            colJugador.style.minWidth = (filtroJugadorId !== "Todos") ? '100px' : '40px';
            colgroup.appendChild(colJugador);
        }
    });

    return colgroup;
}

function construirEncabezadoHTML(usuarios, filtroJugadorId) {
    let trHead = '<tr>';
    trHead += '<th style="left: 0px;" class="px-1 py-2 text-center text-xs font-bold text-gray-300 w-[64px] min-w-[64px] max-w-[64px] border-r border-b border-gray-600 sticky bg-gray-900 z-20">Tipo</th>';
    trHead += '<th style="left: 64px;" class="px-2.5 py-2 text-left text-xs font-bold text-gray-300 w-[144px] min-w-[144px] max-w-[144px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] border-r border-b border-gray-600 sticky bg-gray-900 z-20">Compi</th>';

    const estiloClaseNombre = (filtroJugadorId !== "Todos")
        ? "text-xs font-semibold text-gray-300 text-center px-1.5 py-1"
        : "nombre-jugador text-xs font-semibold text-gray-300 mx-auto";

    usuarios.forEach(usuario => {
        if (filtroJugadorId === "Todos" || filtroJugadorId === usuario.id) {
            const claseAnchoExtra = (filtroJugadorId !== "Todos") ? "col-jugador-individual" : "w-[40px] min-w-[40px]";
            trHead += `<th class="border-r border-b border-gray-600 ${claseAnchoExtra}"><div class="${estiloClaseNombre}">${obtenerNombreVisible(usuario)}</div></th>`;
        }
    });

    trHead += '</tr>';
    return trHead;
}

function crearCeldaTipo(compi, rowSpan) {
    const tipoLimpio = sinTildes(compi.tipo);
    const rutaImagen = `assets/tipos/${tipoLimpio.toUpperCase()}.png`;

    const tdTipo = document.createElement('td');
    tdTipo.rowSpan = rowSpan;
    tdTipo.style.left = '0px';
    tdTipo.className = `px-1 py-1.5 text-xs font-bold text-center align-middle border-r border-b border-gray-600 w-[64px] min-w-[64px] max-w-[64px] sticky z-10 tipo-${tipoLimpio}`;

    tdTipo.innerHTML = `
        <div class="tipo-celda">
            <img src="${rutaImagen}" alt="${compi.tipo}" class="tipo-icono" onerror="this.style.display='none'">
            <span class="text-[11px] leading-tight">${compi.tipo}</span>
        </div>
    `;

    return tdTipo;
}

function crearCeldaNombreCompi(compi) {
    const tdNombre = document.createElement('td');
    tdNombre.style.left = '64px';
    tdNombre.className = "px-2.5 py-1.5 text-xs text-gray-200 border-r border-b border-gray-600 font-medium w-[144px] min-w-[144px] max-w-[144px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] sticky bg-gray-800 z-10 cursor-pointer select-none";
    tdNombre.innerHTML = `
        <span class="border-b border-dotted border-gray-500 hover:border-blue-400 hover:text-white transition-colors leading-snug inline-block">
            ${compi.nombre}
        </span>
    `;

    vincularTooltipACelda(tdNombre, compi);
    return tdNombre;
}

function crearCeldaNivel({ compi, usuario, filtroJugadorId, isEditMode, sesionActual, onCambioNivel }) {
    const tdNivel = document.createElement('td');
    const claseAnchoCelda = (filtroJugadorId !== "Todos") ? "col-jugador-individual" : "w-[40px] min-w-[40px]";
    tdNivel.className = `px-1 py-1.5 text-xs text-center border-r border-b border-gray-700 ${claseAnchoCelda}`;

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

export function renderizarTabla({ usuarios, compis, filtroJugadorId, filtroTipo, isEditMode, sesionActual, onCambioNivel }) {
    const thead = document.getElementById('tableHead');
    const tbody = document.getElementById('tableBody');
    const tablaElement = document.querySelector('table');

    tablaElement.className = 'w-max border-separate border-spacing-0 bg-gray-800 transicion-suave';

    // Reemplazar colgroup previo para asegurar anchos exactos en todas las filas
    const colgroupAnterior = tablaElement.querySelector('colgroup');
    if (colgroupAnterior) colgroupAnterior.remove();
    tablaElement.insertBefore(construirColgroup(usuarios, filtroJugadorId), thead);

    thead.innerHTML = construirEncabezadoHTML(usuarios, filtroJugadorId);

    const compisFiltrados = compis.filter(c => {
        if (filtroTipo === "Todos") return true;
        return limpiarTexto(c.tipo) === limpiarTexto(filtroTipo);
    });

    tbody.innerHTML = '';
    let currentTipo = "";

    compisFiltrados.forEach((compi) => {
        const tr = document.createElement('tr');
        tr.className = "cell-hover";

        if (limpiarTexto(compi.tipo) !== limpiarTexto(currentTipo)) {
            currentTipo = compi.tipo;
            const tipoRowSpan = compisFiltrados.filter(c => limpiarTexto(c.tipo) === limpiarTexto(currentTipo)).length;
            tr.appendChild(crearCeldaTipo(compi, tipoRowSpan));
        }

        tr.appendChild(crearCeldaNombreCompi(compi));

        usuarios.forEach(usuario => {
            if (filtroJugadorId === "Todos" || filtroJugadorId === usuario.id) {
                tr.appendChild(crearCeldaNivel({
                    compi,
                    usuario,
                    filtroJugadorId,
                    isEditMode,
                    sesionActual,
                    onCambioNivel
                }));
            }
        });

        tbody.appendChild(tr);
    });
}
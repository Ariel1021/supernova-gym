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

    // Columna 1: Tipo (46px en móvil, 64px en desktop)
    const colTipo = document.createElement('col');
    colTipo.className = 'w-[46px] min-w-[46px] md:w-[64px] md:min-w-[64px]';
    colgroup.appendChild(colTipo);

    // Columna 2: Compi (112px en móvil, 208px en desktop)
    const colCompi = document.createElement('col');
    colCompi.className = 'w-[112px] min-w-[112px] md:w-[208px] md:min-w-[208px]';
    colgroup.appendChild(colCompi);

    // Columnas de jugadores
    usuarios.forEach(usuario => {
        if (filtroJugadorId === "Todos" || filtroJugadorId === usuario.id) {
            const colJugador = document.createElement('col');
            colJugador.className = (filtroJugadorId !== "Todos")
                ? 'col-jugador-individual'
                : 'w-[34px] min-w-[34px] md:w-[40px] md:min-w-[40px]';
            colgroup.appendChild(colJugador);
        }
    });

    return colgroup;
}

function construirEncabezadoHTML(usuarios, filtroJugadorId) {
    let trHead = '<tr>';
    trHead += '<th class="px-0.5 py-1.5 text-center text-[11px] md:text-xs font-bold text-gray-300 w-[46px] min-w-[46px] max-w-[46px] md:w-[64px] md:min-w-[64px] md:max-w-[64px] border-r border-b border-gray-600 sticky left-0 bg-gray-900 z-20">Tipo</th>';
    trHead += '<th class="px-2 py-1.5 text-left text-[11px] md:text-xs font-bold text-gray-300 w-[112px] min-w-[112px] max-w-[112px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] border-r border-b border-gray-600 sticky left-[46px] md:left-[64px] bg-gray-900 z-20">Compi</th>';

    const estiloClaseNombre = (filtroJugadorId !== "Todos")
        ? "text-xs font-semibold text-gray-300 text-center px-1.5 py-1"
        : "nombre-jugador text-[11px] md:text-xs font-semibold text-gray-300 mx-auto";

    usuarios.forEach(usuario => {
        if (filtroJugadorId === "Todos" || filtroJugadorId === usuario.id) {
            const claseAnchoExtra = (filtroJugadorId !== "Todos")
                ? "col-jugador-individual"
                : "w-[34px] min-w-[34px] md:w-[40px] md:min-w-[40px]";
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
    tdTipo.className = `px-0.5 py-1 text-[10px] md:text-xs font-bold text-center align-middle border-r border-b border-gray-600 w-[46px] min-w-[46px] max-w-[46px] md:w-[64px] md:min-w-[64px] md:max-w-[64px] sticky left-0 z-10 tipo-${tipoLimpio}`;

    tdTipo.innerHTML = `
        <div class="tipo-celda">
            <img src="${rutaImagen}" alt="${compi.tipo}" class="tipo-icono" onerror="this.style.display='none'">
            <span class="leading-tight break-words">${compi.tipo}</span>
        </div>
    `;

    return tdTipo;
}

function crearCeldaNombreCompi(compi) {
    const tdNombre = document.createElement('td');
    tdNombre.className = "px-2 py-1 text-[11px] md:text-xs text-gray-200 border-r border-b border-gray-600 font-medium w-[112px] min-w-[112px] max-w-[112px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] sticky left-[46px] md:left-[64px] bg-gray-800 z-10 cursor-pointer select-none";
    tdNombre.innerHTML = `
        <span class="border-b border-dotted border-gray-500 hover:border-blue-400 hover:text-white transition-colors leading-tight inline-block">
            ${compi.nombre}
        </span>
    `;

    vincularTooltipACelda(tdNombre, compi);
    return tdNombre;
}

function crearCeldaNivel({ compi, usuario, filtroJugadorId, isEditMode, sesionActual, onCambioNivel }) {
    const tdNivel = document.createElement('td');
    const claseAnchoCelda = (filtroJugadorId !== "Todos")
        ? "col-jugador-individual"
        : "w-[34px] min-w-[34px] md:w-[40px] md:min-w-[40px]";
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

    // Asegurar que el scroll horizontal arranque siempre en el primer jugador
    const contenedorScroll = tablaElement.parentElement;
    if (contenedorScroll) {
        contenedorScroll.scrollLeft = 0;
    }
}
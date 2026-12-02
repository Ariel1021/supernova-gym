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

function construirEncabezadoHTML(usuarios, filtroJugadorId) {
    let trHead = '<tr>';
    trHead += '<th class="px-1 py-2 text-center text-xs font-bold text-gray-300 w-16 min-w-[4rem] max-w-[4rem] border-r border-b border-gray-600 sticky left-0 bg-gray-900 z-20">Tipo</th>';
    trHead += '<th class="px-2.5 py-2 text-left text-xs font-bold text-gray-300 w-36 min-w-[9rem] max-w-[9rem] md:w-52 md:min-w-[13rem] md:max-w-[13rem] border-r border-b border-gray-600 sticky left-16 bg-gray-900 z-20">Compi</th>';

    const estiloClaseNombre = (filtroJugadorId !== "Todos")
        ? "text-xs font-semibold text-gray-300 text-center px-1.5 py-1"
        : "nombre-jugador text-xs font-semibold text-gray-300 mx-auto";

    usuarios.forEach(usuario => {
        if (filtroJugadorId === "Todos" || filtroJugadorId === usuario.id) {
            const claseAnchoExtra = (filtroJugadorId !== "Todos") ? "col-jugador-individual" : "min-w-[38px]";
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
    tdTipo.className = `px-1 py-1.5 text-xs font-bold text-center align-middle border-r border-b border-gray-600 w-16 min-w-[4rem] max-w-[4rem] sticky left-0 z-10 tipo-${tipoLimpio}`;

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
    tdNombre.className = "px-2.5 py-1.5 text-xs text-gray-200 border-r border-b border-gray-600 font-medium w-36 min-w-[9rem] max-w-[9rem] md:w-52 md:min-w-[13rem] md:max-w-[13rem] sticky left-16 bg-gray-800 z-10 cursor-pointer select-none";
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
    const claseAnchoCelda = (filtroJugadorId !== "Todos") ? "col-jugador-individual" : "min-w-[38px]";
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

    tablaElement.classList.remove('table-fixed', 'divide-y', 'divide-gray-700');
    tablaElement.classList.add('border-separate', 'border-spacing-0');

    if (filtroJugadorId !== "Todos") {
        tablaElement.classList.remove('w-full', 'min-w-full');
        tablaElement.classList.add('w-auto');
    } else {
        tablaElement.classList.remove('w-auto');
        tablaElement.classList.add('min-w-full');
    }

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
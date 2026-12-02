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

function obtenerUsuariosVisibles(usuarios, filtrosActivos) {
    const jugadoresFiltrados = filtrosActivos
        .filter(f => f.categoria === 'jugador')
        .map(f => f.valor);

    if (jugadoresFiltrados.length === 0) return usuarios;
    return usuarios.filter(u => jugadoresFiltrados.includes(u.id));
}

function filtrarCompis(compis, filtrosActivos) {
    const tipos = filtrosActivos.filter(f => f.categoria === 'tipo').map(f => limpiarTexto(f.valor));
    const reclutamientos = filtrosActivos.filter(f => f.categoria === 'reclutamiento').map(f => limpiarTexto(f.valor));
    const entornosEX = filtrosActivos.filter(f => f.categoria === 'entornoEX').map(f => limpiarTexto(f.valor));
    const bajasResiliencia = filtrosActivos.filter(f => f.categoria === 'bajaResiliencia').map(f => limpiarTexto(f.valor));
    const vulnerabilidades = filtrosActivos.filter(f => f.categoria === 'aplicaVulnerabilidad').map(f => limpiarTexto(f.valor));

    return compis.filter(compi => {
        if (tipos.length > 0 && !tipos.includes(limpiarTexto(compi.tipo))) {
            return false;
        }
        if (reclutamientos.length > 0 && !reclutamientos.includes(limpiarTexto(compi.reclutamiento || '-'))) {
            return false;
        }
        if (entornosEX.length > 0 && !entornosEX.includes(limpiarTexto(compi.entornoEX || 'No'))) {
            return false;
        }
        if (bajasResiliencia.length > 0 && !bajasResiliencia.includes(limpiarTexto(compi.bajaResiliencia || 'No'))) {
            return false;
        }
        if (vulnerabilidades.length > 0 && !vulnerabilidades.includes(limpiarTexto(compi.aplicaVulnerabilidad || 'No'))) {
            return false;
        }
        return true;
    });
}

function construirColgroup(usuariosVisibles, esVistaReducida) {
    const colgroup = document.createElement('colgroup');

    // Columna 1: Tipo (46px en móvil, 64px en desktop)
    const colTipo = document.createElement('col');
    colTipo.className = 'w-[46px] min-w-[46px] md:w-[64px] md:min-w-[64px]';
    colgroup.appendChild(colTipo);

    // Columna 2: Compi (112px en móvil, 208px en desktop)
    const colCompi = document.createElement('col');
    colCompi.className = 'w-[112px] min-w-[112px] md:w-[208px] md:min-w-[208px]';
    colgroup.appendChild(colCompi);

    // Columnas de jugadores visibles
    usuariosVisibles.forEach(() => {
        const colJugador = document.createElement('col');
        colJugador.className = esVistaReducida
            ? 'col-jugador-individual'
            : 'col-jugador';
        colgroup.appendChild(colJugador);
    });

    return colgroup;
}

function construirEncabezadoHTML(usuariosVisibles, esVistaReducida) {
    let trHead = '<tr>';
    trHead += '<th class="px-0.5 py-2 text-center text-[11px] md:text-xs font-bold text-gray-300 w-[46px] min-w-[46px] max-w-[46px] md:w-[64px] md:min-w-[64px] md:max-w-[64px] border-r border-b border-gray-600 sticky top-0 left-0 bg-gray-900 z-30">Tipo</th>';
    trHead += '<th class="px-2 py-2 text-left text-[11px] md:text-xs font-bold text-gray-300 w-[112px] min-w-[112px] max-w-[112px] md:w-[208px] md:min-w-[208px] md:max-w-[208px] border-r border-b border-gray-600 sticky top-0 left-[46px] md:left-[64px] bg-gray-900 z-30">Compi</th>';

    const estiloClaseNombre = esVistaReducida
        ? "text-xs font-semibold text-gray-300 text-center px-1.5 py-1"
        : "nombre-jugador text-[11px] md:text-xs font-semibold text-gray-300 mx-auto";

    const claseAnchoExtra = esVistaReducida
        ? "col-jugador-individual"
        : "col-jugador";

    usuariosVisibles.forEach(usuario => {
        trHead += `<th class="border-r border-b border-gray-600 sticky top-0 bg-gray-900 z-20 align-middle ${claseAnchoExtra}"><div class="${estiloClaseNombre}">${obtenerNombreVisible(usuario)}</div></th>`;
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

export function renderizarTabla({ usuarios, compis, filtrosActivos = [], isEditMode, sesionActual, onCambioNivel }) {
    const thead = document.getElementById('tableHead');
    const tbody = document.getElementById('tableBody');
    const tablaElement = document.querySelector('table');

    tablaElement.className = 'mx-auto w-max border-separate border-spacing-0 bg-gray-800 transicion-suave';

    const usuariosVisibles = obtenerUsuariosVisibles(usuarios, filtrosActivos);
    const esVistaReducida = usuariosVisibles.length > 0 && usuariosVisibles.length <= 4;

    // Reemplazar colgroup previo para asegurar anchos exactos en todas las filas
    const colgroupAnterior = tablaElement.querySelector('colgroup');
    if (colgroupAnterior) colgroupAnterior.remove();
    tablaElement.insertBefore(construirColgroup(usuariosVisibles, esVistaReducida), thead);

    thead.innerHTML = construirEncabezadoHTML(usuariosVisibles, esVistaReducida);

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

        tr.appendChild(crearCeldaNombreCompi(compi));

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

    // Asegurar que el scroll horizontal arranque siempre en el primer jugador
    const contenedorScroll = tablaElement.parentElement;
    if (contenedorScroll) {
        contenedorScroll.scrollLeft = 0;
    }
}
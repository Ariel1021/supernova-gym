let tooltipEl = null;
let celdaActiva = null;
let timerOcultar = null;
let tooltipJugadorEl = null;
let cabeceraJugadorActiva = null;

function crearElementoTooltipJugador() {
    if (tooltipJugadorEl) return tooltipJugadorEl;

    tooltipJugadorEl = document.createElement('div');
    tooltipJugadorEl.id = 'jugadorTooltip';
    tooltipJugadorEl.className = 'fixed z-50 hidden px-3 py-2 rounded-lg bg-gray-950 border border-gray-600 shadow-2xl text-xs text-gray-200 pointer-events-none transition-opacity duration-150';
    document.body.appendChild(tooltipJugadorEl);

    document.addEventListener('click', (e) => {
        if (cabeceraJugadorActiva && !cabeceraJugadorActiva.contains(e.target)) {
            ocultarTooltipJugador();
        }
    });
    window.addEventListener('scroll', ocultarTooltipJugador, true);

    return tooltipJugadorEl;
}

export function mostrarTooltipJugador(elemento, textoFecha) {
    const el = crearElementoTooltipJugador();
    el.innerHTML = `<span class="text-gray-400">Ult. Modificación:</span> <span class="font-semibold text-blue-300">${textoFecha}</span>`;
    el.classList.remove('hidden');
    cabeceraJugadorActiva = elemento;

    const rect = elemento.getBoundingClientRect();
    const tooltipRect = el.getBoundingClientRect();
    const margen = 6;

    let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
    let top = rect.bottom + margen;

    if (left < margen) left = margen;
    if (left + tooltipRect.width > window.innerWidth - margen) {
        left = window.innerWidth - tooltipRect.width - margen;
    }
    if (top + tooltipRect.height > window.innerHeight - margen) {
        top = rect.top - tooltipRect.height - margen;
    }

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
}

export function ocultarTooltipJugador() {
    if (!tooltipJugadorEl) return;
    tooltipJugadorEl.classList.add('hidden');
    cabeceraJugadorActiva = null;
}

export function vincularTooltipAJugador(elemento, textoFecha) {
    elemento.addEventListener('mouseenter', () => mostrarTooltipJugador(elemento, textoFecha));
    elemento.addEventListener('mouseleave', ocultarTooltipJugador);

    elemento.addEventListener('click', (e) => {
        e.stopPropagation();
        if (cabeceraJugadorActiva === elemento && tooltipJugadorEl && !tooltipJugadorEl.classList.contains('hidden')) {
            ocultarTooltipJugador();
        } else {
            mostrarTooltipJugador(elemento, textoFecha);
        }
    });
}

function crearElementoTooltip() {
    if (tooltipEl) return tooltipEl;

    tooltipEl = document.createElement('div');
    tooltipEl.id = 'compiTooltip';
    tooltipEl.className = 'fixed z-50 hidden w-64 p-3 rounded-lg bg-gray-950 border border-gray-600 shadow-2xl text-xs text-gray-200 transition-opacity duration-150';

    tooltipEl.addEventListener('mouseenter', () => {
        clearTimeout(timerOcultar);
    });

    tooltipEl.addEventListener('mouseleave', () => {
        programarOcultarTooltip();
    });

    document.body.appendChild(tooltipEl);
    return tooltipEl;
}

function programarOcultarTooltip() {
    clearTimeout(timerOcultar);
    timerOcultar = setTimeout(() => {
        ocultarTooltipCompi();
    }, 160);
}

function formatearBadgeBooleano(valor) {
    const esSi = (valor || '').toLowerCase() === 'si' || (valor || '').toLowerCase() === 'sí';
    return esSi
        ? '<span class="px-1.5 py-0.5 rounded bg-emerald-900/80 text-emerald-200 font-semibold">Sí</span>'
        : '<span class="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">No</span>';
}

function renderizarContenido(compi, esAdmin) {
    const reclutamiento = compi.reclutamiento || '-';
    const entornoEX = formatearBadgeBooleano(compi.entornoEX);
    const bajaResiliencia = formatearBadgeBooleano(compi.bajaResiliencia);
    const aplicaVulnerabilidad = formatearBadgeBooleano(compi.aplicaVulnerabilidad);

    const bloqueAdmin = esAdmin ? `
        <div class="flex items-center gap-2 pt-2.5 mt-2.5 border-t border-gray-800">
            <button type="button" data-accion="editar-compi" class="flex-1 py-1.5 px-2 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-colors">
                ✎ Editar
            </button>
            <button type="button" data-accion="eliminar-compi" class="flex-1 py-1.5 px-2 rounded bg-red-700 hover:bg-red-600 text-white font-semibold transition-colors">
                🗑 Eliminar
            </button>
        </div>
    ` : '';

    return `
        <div class="font-bold text-white border-b border-gray-700 pb-1.5 mb-2 truncate">
            ${compi.nombre}
        </div>
        <div class="space-y-1.5">
            <div class="flex justify-between items-center gap-2">
                <span class="text-gray-400">Reclutamiento:</span>
                <span class="font-semibold text-blue-300 text-right">${reclutamiento}</span>
            </div>
            <div class="flex justify-between items-center">
                <span class="text-gray-400">Entorno EX:</span>
                ${entornoEX}
            </div>
            <div class="flex justify-between items-center">
                <span class="text-gray-400">Baja Resiliencia:</span>
                ${bajaResiliencia}
            </div>
            <div class="flex justify-between items-center">
                <span class="text-gray-400">Aplica Vulnerabilidad:</span>
                ${aplicaVulnerabilidad}
            </div>
        </div>
        ${bloqueAdmin}
    `;
}

function posicionarTooltip(celda) {
    const rect = celda.getBoundingClientRect();
    const tooltipRect = tooltipEl.getBoundingClientRect();
    const margen = 6;

    let left = rect.right + margen;
    let top = rect.top + (rect.height / 2) - (tooltipRect.height / 2);

    if (left + tooltipRect.width > window.innerWidth - margen) {
        left = Math.max(margen, rect.left);
        top = rect.bottom + margen;
    }

    if (top + tooltipRect.height > window.innerHeight - margen) {
        top = window.innerHeight - tooltipRect.height - margen;
    }
    if (top < margen) {
        top = margen;
    }

    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
}

export function mostrarTooltipCompi(celda, compi, { esAdmin = false, onEditarCompi, onEliminarCompi } = {}) {
    clearTimeout(timerOcultar);
    const el = crearElementoTooltip();
    el.innerHTML = renderizarContenido(compi, esAdmin);
    el.classList.remove('hidden');
    celdaActiva = celda;
    posicionarTooltip(celda);

    if (esAdmin) {
        const btnEditar = el.querySelector('[data-accion="editar-compi"]');
        const btnEliminar = el.querySelector('[data-accion="eliminar-compi"]');

        if (btnEditar && onEditarCompi) {
            btnEditar.addEventListener('click', (e) => {
                e.stopPropagation();
                ocultarTooltipCompi();
                onEditarCompi(compi);
            });
        }

        if (btnEliminar && onEliminarCompi) {
            btnEliminar.addEventListener('click', (e) => {
                e.stopPropagation();
                ocultarTooltipCompi();
                onEliminarCompi(compi);
            });
        }
    }
}

export function ocultarTooltipCompi() {
    clearTimeout(timerOcultar);
    if (!tooltipEl) return;
    tooltipEl.classList.add('hidden');
    celdaActiva = null;
}

export function inicializarListenersTooltip() {
    const el = crearElementoTooltip();

    document.addEventListener('click', (e) => {
        if (celdaActiva && !celdaActiva.contains(e.target) && !el.contains(e.target)) {
            ocultarTooltipCompi();
        }
    });

    window.addEventListener('scroll', ocultarTooltipCompi, true);
}

export function vincularTooltipACelda(celda, compi, opcionesAdmin = {}) {
    celda.addEventListener('mouseenter', () => mostrarTooltipCompi(celda, compi, opcionesAdmin));
    celda.addEventListener('mouseleave', () => programarOcultarTooltip());

    celda.addEventListener('click', (e) => {
        e.stopPropagation();
        if (celdaActiva === celda && !tooltipEl.classList.contains('hidden')) {
            ocultarTooltipCompi();
        } else {
            mostrarTooltipCompi(celda, compi, opcionesAdmin);
        }
    });
}
let tooltipEl = null;
let celdaActiva = null;

function crearElementoTooltip() {
    if (tooltipEl) return tooltipEl;

    tooltipEl = document.createElement('div');
    tooltipEl.id = 'compiTooltip';
    tooltipEl.className = 'fixed z-50 hidden w-64 p-3 rounded-lg bg-gray-950 border border-gray-600 shadow-2xl text-xs text-gray-200 pointer-events-none transition-opacity duration-150';
    document.body.appendChild(tooltipEl);

    return tooltipEl;
}

function formatearBadgeBooleano(valor) {
    const esSi = (valor || '').toLowerCase() === 'si' || (valor || '').toLowerCase() === 'sí';
    return esSi
        ? '<span class="px-1.5 py-0.5 rounded bg-emerald-900/80 text-emerald-200 font-semibold">Sí</span>'
        : '<span class="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">No</span>';
}

function renderizarContenido(compi) {
    const reclutamiento = compi.reclutamiento || '-';
    const entornoEX = formatearBadgeBooleano(compi.entornoEX);
    const bajaResiliencia = formatearBadgeBooleano(compi.bajaResiliencia);
    const aplicaVulnerabilidad = formatearBadgeBooleano(compi.aplicaVulnerabilidad);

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
    `;
}

function posicionarTooltip(celda) {
    const rect = celda.getBoundingClientRect();
    const tooltipRect = tooltipEl.getBoundingClientRect();
    const margen = 8;

    // Por defecto se muestra a la derecha de la celda del nombre
    let left = rect.right + margen;
    let top = rect.top + (rect.height / 2) - (tooltipRect.height / 2);

    // Si en pantallas chicas (móvil) no entra a la derecha, se muestra debajo alineado a la izquierda
    if (left + tooltipRect.width > window.innerWidth - margen) {
        left = Math.max(margen, rect.left);
        top = rect.bottom + margen;
    }

    // Evitar que se salga por arriba o por abajo de la pantalla
    if (top + tooltipRect.height > window.innerHeight - margen) {
        top = window.innerHeight - tooltipRect.height - margen;
    }
    if (top < margen) {
        top = margen;
    }

    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
}

export function mostrarTooltipCompi(celda, compi) {
    const el = crearElementoTooltip();
    el.innerHTML = renderizarContenido(compi);
    el.classList.remove('hidden');
    celdaActiva = celda;
    posicionarTooltip(celda);
}

export function ocultarTooltipCompi() {
    if (!tooltipEl) return;
    tooltipEl.classList.add('hidden');
    celdaActiva = null;
}

export function inicializarListenersTooltip() {
    crearElementoTooltip();

    // Cerrar al tocar fuera en móvil
    document.addEventListener('click', (e) => {
        if (celdaActiva && !celdaActiva.contains(e.target)) {
            ocultarTooltipCompi();
        }
    });

    // Cerrar al hacer scroll en la página o en la tabla para que no quede desfasado
    window.addEventListener('scroll', ocultarTooltipCompi, true);
}

export function vincularTooltipACelda(celda, compi) {
    // Escritorio: hover
    celda.addEventListener('mouseenter', () => mostrarTooltipCompi(celda, compi));
    celda.addEventListener('mouseleave', () => ocultarTooltipCompi());

    // Móvil / táctil: alternar al tocar
    celda.addEventListener('click', (e) => {
        e.stopPropagation();
        if (celdaActiva === celda && !tooltipEl.classList.contains('hidden')) {
            ocultarTooltipCompi();
        } else {
            mostrarTooltipCompi(celda, compi);
        }
    });
}
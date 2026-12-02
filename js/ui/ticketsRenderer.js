import { obtenerNombreVisible } from '../utils/formatters.js';

function determinarEstadoGlobalRonda(ronda) {
    const combates = Object.values(ronda.combates || {});
    if (combates.length === 0) return 'sin_comenzar';

    const todosCompletados = combates.every(c => c.estado === 'completado');
    if (todosCompletados) return 'completado';

    const todosSinComenzar = combates.every(c => c.estado === 'sin_comenzar');
    if (todosSinComenzar) return 'sin_comenzar';

    return 'pendiente';
}

function obtenerClasesFilaRonda(estadoGlobal) {
    if (estadoGlobal === 'completado') {
        return {
            etiqueta: 'bg-emerald-900 text-emerald-100',
            celda: 'bg-emerald-950/60 text-emerald-100',
            total: 'bg-emerald-900/80 text-emerald-100 font-bold'
        };
    }
    if (estadoGlobal === 'pendiente') {
        return {
            etiqueta: 'bg-amber-700 text-white',
            celda: 'bg-amber-950/50 text-amber-100',
            total: 'bg-amber-800/80 text-amber-100 font-bold'
        };
    }
    return {
        etiqueta: 'bg-blue-900 text-blue-100',
        celda: 'bg-blue-950/45 text-blue-200',
        total: 'bg-blue-900/70 text-blue-100 font-bold'
    };
}

function construirColgroup(usuarios) {
    const colgroup = document.createElement('colgroup');

    // Columna 1: Etiqueta de Ronda / Resumen
    const colEtiqueta = document.createElement('col');
    colEtiqueta.className = 'w-[140px] min-w-[140px] md:w-[190px] md:min-w-[190px]';
    colgroup.appendChild(colEtiqueta);

    // Columnas de jugadores (mismo ancho responsivo que en Compis)
    usuarios.forEach(() => {
        const colJugador = document.createElement('col');
        colJugador.className = 'col-jugador';
        colgroup.appendChild(colJugador);
    });

    // Columna final: Total por fila
    const colTotal = document.createElement('col');
    colTotal.className = 'w-[64px] min-w-[64px] md:w-[82px] md:min-w-[82px]';
    colgroup.appendChild(colTotal);

    return colgroup;
}

export function renderizarTablaTickets({ evento, usuarios, ticketsConfig }) {
    const tabla = document.getElementById('tablaTickets');
    const thead = document.getElementById('ticketsHead');
    const tbody = document.getElementById('ticketsBody');
    const tfoot = document.getElementById('ticketsFoot');

    const colgroupAnterior = tabla.querySelector('colgroup');
    if (colgroupAnterior) colgroupAnterior.remove();
    tabla.insertBefore(construirColgroup(usuarios), thead);

    // 1. Encabezado con nombres de jugadores
    thead.innerHTML = '';
    const trHead = document.createElement('tr');

    const thEsquina = document.createElement('th');
    thEsquina.className = 'sticky top-0 left-0 z-30 bg-gray-900 text-gray-200 font-bold text-xs md:text-sm text-left px-3 py-2 border-r border-b border-gray-600';
    thEsquina.textContent = 'Ronda / Resumen';
    trHead.appendChild(thEsquina);

    usuarios.forEach(usuario => {
        const thJugador = document.createElement('th');
        thJugador.className = 'sticky top-0 z-20 bg-gray-900 border-r border-b border-gray-600 align-middle col-jugador';
        thJugador.innerHTML = `<div class="nombre-jugador text-[11px] md:text-xs font-semibold text-gray-200 mx-auto">${obtenerNombreVisible(usuario)}</div>`;
        trHead.appendChild(thJugador);
    });

    const thTotal = document.createElement('th');
    thTotal.className = 'sticky top-0 z-20 bg-gray-900 text-gray-200 font-bold text-xs text-center px-2 py-2 border-b border-gray-600';
    thTotal.textContent = 'Total';
    trHead.appendChild(thTotal);

    thead.appendChild(trHead);

    // 2. Calcular consumo por ronda y acumulado por jugador
    const rondasOrdenadas = [...(evento.rondas || [])].sort((a, b) => a.numero - b.numero);
    const totalGastadoPorJugador = {};
    usuarios.forEach(u => { totalGastadoPorJugador[u.id] = 0; });

    tbody.innerHTML = '';

    rondasOrdenadas.forEach(ronda => {
        const estadoGlobal = determinarEstadoGlobalRonda(ronda);
        const clases = obtenerClasesFilaRonda(estadoGlobal);
        const gastadoEnRondaPorJugador = {};
        usuarios.forEach(u => { gastadoEnRondaPorJugador[u.id] = 0; });

        // Sumar tickets de los 8 combates de esta ronda
        Object.values(ronda.combates || {}).forEach(combate => {
            (combate.registros || []).forEach(reg => {
                if (reg.usuarioId && reg.tickets !== '' && !isNaN(Number(reg.tickets))) {
                    const cant = Number(reg.tickets);
                    if (gastadoEnRondaPorJugador[reg.usuarioId] !== undefined) {
                        gastadoEnRondaPorJugador[reg.usuarioId] += cant;
                        totalGastadoPorJugador[reg.usuarioId] += cant;
                    }
                }
            });
        });

        const tr = document.createElement('tr');
        tr.className = 'cell-hover';

        const tdLabel = document.createElement('td');
        tdLabel.className = `sticky left-0 z-10 font-bold text-xs px-3 py-1.5 border-r border-b border-gray-600 ${clases.etiqueta}`;
        tdLabel.textContent = ronda.numero >= 4
            ? `Ronda ${ronda.numero} (Extra ${ronda.numero - 3})`
            : `Ronda ${ronda.numero}`;
        tr.appendChild(tdLabel);

        let sumaFilaRonda = 0;

        usuarios.forEach(usuario => {
            const valor = gastadoEnRondaPorJugador[usuario.id] || 0;
            sumaFilaRonda += valor;

            const tdVal = document.createElement('td');
            tdVal.className = `text-center text-xs px-1 py-1.5 border-r border-b border-gray-700 col-jugador ${clases.celda}`;
            // Si la ronda aún no comenzó y tiene 0, se deja vacía como en la planilla
            tdVal.textContent = (estadoGlobal === 'sin_comenzar' && valor === 0) ? '' : valor;
            tr.appendChild(tdVal);
        });

        const tdTotalRonda = document.createElement('td');
        tdTotalRonda.className = `text-center text-xs px-2 py-1.5 border-b border-gray-600 ${clases.total}`;
        tdTotalRonda.textContent = sumaFilaRonda;
        tr.appendChild(tdTotalRonda);

        tbody.appendChild(tr);
    });

    // 3. Pie de tabla con los 3 totales (Gastados, Disponibles hasta la fecha, Total Disponibles)
    tfoot.innerHTML = '';
    const obteniblesFecha = Number(ticketsConfig.obteniblesHastaLaFecha) || 0;
    const totalObtenibles = Number(ticketsConfig.totalObtenibles) || 0;

    const filasResumen = [
        {
            titulo: 'Total gastados',
            claseEtiqueta: 'bg-gray-900 text-gray-100',
            claseCelda: 'bg-gray-900/90 text-gray-100 font-bold',
            calcular: (uid) => totalGastadoPorJugador[uid] || 0,
            totalGlobal: usuarios.reduce((acc, u) => acc + (totalGastadoPorJugador[u.id] || 0), 0)
        },
        {
            titulo: `Disponibles (hasta fecha: ${obteniblesFecha})`,
            claseEtiqueta: 'bg-gray-900 text-amber-300',
            calcular: (uid) => obteniblesFecha - (totalGastadoPorJugador[uid] || 0),
            obtenerClaseDinamica: (disp) => disp > 0
                ? 'bg-amber-950/60 text-amber-300 font-bold'
                : (disp < 0 ? 'bg-red-950/70 text-red-300 font-bold' : 'bg-gray-900/90 text-gray-400'),
            totalGlobal: usuarios.reduce((acc, u) => acc + (obteniblesFecha - (totalGastadoPorJugador[u.id] || 0)), 0)
        },
        {
            titulo: `Total disponibles (evento: ${totalObtenibles})`,
            claseEtiqueta: 'bg-gray-950 text-emerald-300',
            calcular: (uid) => totalObtenibles - (totalGastadoPorJugador[uid] || 0),
            obtenerClaseDinamica: (disp) => disp > 0
                ? 'bg-emerald-950/60 text-emerald-300 font-bold'
                : (disp < 0 ? 'bg-red-950/70 text-red-300 font-bold' : 'bg-gray-950 text-gray-400'),
            totalGlobal: usuarios.reduce((acc, u) => acc + (totalObtenibles - (totalGastadoPorJugador[u.id] || 0)), 0)
        }
    ];

    filasResumen.forEach(fila => {
        const trRes = document.createElement('tr');

        const tdTitulo = document.createElement('td');
        tdTitulo.className = `sticky left-0 z-10 font-bold text-xs px-3 py-2 border-r border-t border-gray-600 ${fila.claseEtiqueta}`;
        tdTitulo.textContent = fila.titulo;
        trRes.appendChild(tdTitulo);

        usuarios.forEach(usuario => {
            const valor = fila.calcular(usuario.id);
            const claseCelda = fila.obtenerClaseDinamica
                ? fila.obtenerClaseDinamica(valor)
                : fila.claseCelda;

            const td = document.createElement('td');
            td.className = `text-center text-xs px-1 py-2 border-r border-t border-gray-600 col-jugador ${claseCelda}`;
            td.textContent = valor;
            trRes.appendChild(td);
        });

        const tdTotalGlobal = document.createElement('td');
        tdTotalGlobal.className = `text-center text-xs font-extrabold px-2 py-2 border-t border-gray-600 ${fila.claseEtiqueta}`;
        tdTotalGlobal.textContent = fila.totalGlobal;
        trRes.appendChild(tdTotalGlobal);

        tfoot.appendChild(trRes);
    });
}
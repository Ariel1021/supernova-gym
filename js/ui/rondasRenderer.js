import { sinTildes, obtenerNombreVisible } from '../utils/formatters.js';
import { obtenerCondicionParaRonda } from '../services/rondasService.js';

const ESTADOS_CONFIG = {
    completado: {
        claseCondicion: 'bg-emerald-800 text-emerald-100 border-emerald-500',
        claseCelda: 'bg-emerald-950/65 text-emerald-100'
    },
    pendiente: {
        claseCondicion: 'bg-amber-600 text-gray-950 font-bold border-amber-300',
        claseCelda: 'bg-amber-950/50 text-amber-100'
    },
    sin_comenzar: {
        claseCondicion: 'bg-blue-800 text-blue-100 border-blue-400',
        claseCelda: 'bg-blue-950/50 text-blue-100'
    }
};

function obtenerEstiloEstado(estado) {
    return ESTADOS_CONFIG[estado] || ESTADOS_CONFIG.sin_comenzar;
}

function construirColgroup() {
    const colgroup = document.createElement('colgroup');

    const colEtiqueta = document.createElement('col');
    colEtiqueta.className = 'w-[125px] min-w-[125px] md:w-[155px] md:min-w-[155px]';
    colgroup.appendChild(colEtiqueta);

    for (let i = 0; i < 8; i++) {
        const colJugador = document.createElement('col');
        colJugador.className = 'w-[120px] min-w-[120px] md:w-[138px] md:min-w-[138px]';
        colgroup.appendChild(colJugador);

        const colTickets = document.createElement('col');
        colTickets.className = 'w-[44px] min-w-[44px] md:w-[50px] md:min-w-[50px]';
        colgroup.appendChild(colTickets);
    }

    return colgroup;
}

function renderizarEncabezado(thead, combatesConfig) {
    thead.innerHTML = '';

    const trRivales = document.createElement('tr');
    const thTitulo = document.createElement('th');
    thTitulo.rowSpan = 2;
    thTitulo.className = 'sticky top-0 left-0 z-30 bg-black text-white font-extrabold text-sm md:text-base tracking-wider text-center border-r border-b border-gray-600 px-2 py-3';
    thTitulo.textContent = 'RONDAS';
    trRivales.appendChild(thTitulo);

    combatesConfig.forEach((combate) => {
        const thRival = document.createElement('th');
        thRival.colSpan = 2;
        thRival.className = 'sticky top-0 z-20 bg-gray-900 text-gray-100 font-bold text-xs md:text-sm text-center border-r border-b border-gray-600 px-2 py-1.5';
        thRival.textContent = combate.rival || `Combate ${combate.indice + 1}`;
        trRivales.appendChild(thRival);
    });

    const trDebilidades = document.createElement('tr');
    combatesConfig.forEach((combate) => {
        const tipoLimpio = sinTildes(combate.debilidad || 'Normal');
        const rutaIcono = `assets/tipos/${tipoLimpio.toUpperCase()}.png`;

        const thDebilidad = document.createElement('th');
        thDebilidad.colSpan = 2;
        thDebilidad.className = `sticky top-[33px] z-20 font-bold text-xs text-center border-r border-b border-gray-600 px-2 py-1.5 tipo-${tipoLimpio}`;
        thDebilidad.innerHTML = `
            <div class="flex items-center justify-center gap-1.5">
                <img src="${rutaIcono}" alt="${combate.debilidad}" class="w-4 h-4 object-contain drop-shadow" onerror="this.style.display='none'">
                <span>Debilidad ${combate.debilidad}</span>
            </div>
        `;
        trDebilidades.appendChild(thDebilidad);
    });

    thead.appendChild(trRivales);
    thead.appendChild(trDebilidades);
}

function crearPlantillaSelectEstado() {
    const select = document.createElement('select');
    select.className = 'bg-black/25 rounded px-1 py-0.5 font-semibold text-center text-[10px] md:text-[11px] cursor-pointer outline-none w-full mt-0.5';
    select.title = 'Cambiar estado del combate';

    const opciones = [
        { valor: 'completado', texto: '✓ Completado' },
        { valor: 'pendiente', texto: '⏳ Pendiente' },
        { valor: 'sin_comenzar', texto: '• Sin comenzar' }
    ];

    opciones.forEach(op => {
        const opt = document.createElement('option');
        opt.value = op.valor;
        opt.textContent = op.texto;
        opt.className = 'bg-gray-900 text-white';
        select.appendChild(opt);
    });

    return select;
}

function crearPlantillaSelectJugador(usuarios) {
    const select = document.createElement('select');
    select.className = 'w-full bg-gray-900/80 border border-gray-600/80 rounded px-1 py-0.5 text-[11px] md:text-xs text-gray-100 outline-none focus:border-blue-400';

    const optVacio = document.createElement('option');
    optVacio.value = '';
    optVacio.textContent = '-';
    select.appendChild(optVacio);

    usuarios.forEach(u => {
        const opt = document.createElement('option');
        opt.value = u.id;
        opt.textContent = obtenerNombreVisible(u);
        select.appendChild(opt);
    });

    return select;
}

function crearCeldaJugador({ usuarioId, mapaUsuarios, editable, plantillaSelect, alCambiarJugador }) {
    if (!editable) {
        const usuario = mapaUsuarios.get(usuarioId);
        const span = document.createElement('span');
        span.textContent = usuario ? obtenerNombreVisible(usuario) : '-';
        return span;
    }

    const select = plantillaSelect.cloneNode(true);
    select.value = usuarioId || '';
    select.addEventListener('change', (e) => alCambiarJugador(e.target.value));
    return select;
}

function crearCeldaTickets({ tickets, editable, alCambiarTickets }) {
    if (!editable) {
        const span = document.createElement('span');
        span.textContent = (tickets !== '' && tickets !== null && tickets !== undefined) ? tickets : '';
        return span;
    }

    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = '99';
    input.placeholder = '-';
    input.value = (tickets !== '' && tickets !== null && tickets !== undefined) ? tickets : '';
    input.className = 'w-full bg-gray-900/80 border border-gray-600/80 rounded px-1 py-0.5 text-[11px] md:text-xs text-center text-gray-100 outline-none focus:border-blue-400';

    input.addEventListener('change', (e) => {
        const val = e.target.value === '' ? '' : Number(e.target.value);
        alCambiarTickets(val);
    });

    return input;
}

export function renderizarTablaRondas({
    evento,
    usuarios,
    esAdmin,
    rondasEditablesManual = new Set(),
    onToggleEditarRonda,
    onCambioEstado,
    onCambioRegistro,
    onAgregarFila,
    onQuitarFila
}) {
    const tabla = document.getElementById('tablaRondas');
    const thead = document.getElementById('rondasHead');
    const tbody = document.getElementById('rondasBody');

    const colgroupAnterior = tabla.querySelector('colgroup');
    if (colgroupAnterior) colgroupAnterior.remove();
    tabla.insertBefore(construirColgroup(), thead);

    renderizarEncabezado(thead, evento.combates);
    tbody.innerHTML = '';

    const mapaUsuarios = new Map(usuarios.map(u => [u.id, u]));
    const plantillaSelectJugador = esAdmin ? crearPlantillaSelectJugador(usuarios) : null;
    const plantillaSelectEstado = esAdmin ? crearPlantillaSelectEstado() : null;

    const rondasOrdenadas = [...(evento.rondas || [])].sort((a, b) => a.numero - b.numero);

    rondasOrdenadas.forEach((ronda) => {
        const esExtra = ronda.numero >= 4;
        const etiquetaRonda = esExtra
            ? `Ronda ${ronda.numero} (Extra ${ronda.numero - 3})`
            : `Ronda ${ronda.numero}`;

        const todosCompletados = evento.combates.every((_, idx) =>
            (ronda.combates?.[String(idx)]?.estado || 'sin_comenzar') === 'completado'
        );
        const rondaForzadaEditable = esAdmin && rondasEditablesManual.has(ronda.numero);
        const rondaConEdicionActiva = esAdmin && (!todosCompletados || rondaForzadaEditable);

        // Franja divisoria violeta configurable antes de la Ronda 7
        if (ronda.numero === 7) {
            const trAviso = document.createElement('tr');
            const tdIzq = document.createElement('td');
            tdIzq.className = 'sticky left-0 z-10 bg-purple-900 border-r border-b border-gray-600 py-1.5';
            trAviso.appendChild(tdIzq);

            const tdBanner = document.createElement('td');
            tdBanner.colSpan = 16;
            tdBanner.className = 'bg-purple-800 text-white font-bold text-xs md:text-sm text-center tracking-wide uppercase py-1.5 border-b border-gray-600';
            tdBanner.textContent = evento.reglaRonda7 || 'A PARTIR DE AQUÍ SÓLO SIRVE EL DAÑO SUPEREFICAZ';
            trAviso.appendChild(tdBanner);
            tbody.appendChild(trAviso);
        }

        const maxFilas = Math.max(
            ...evento.combates.map((_, idx) => (ronda.combates?.[String(idx)]?.registros?.length || 1))
        );
        const tieneFilaCondicion = esExtra || esAdmin;
        const totalFilasBloque = maxFilas + (tieneFilaCondicion ? 1 : 0);

        // Celda unificada de la columna RONDAS (sin textos 'ESTADO:' ni 'CONDICIÓN:')
        const tdRonda = document.createElement('td');
        tdRonda.rowSpan = totalFilasBloque;
        tdRonda.className = 'sticky left-0 z-10 bg-gray-700 text-gray-100 font-bold italic text-xs md:text-sm text-center align-middle border-r border-b border-gray-600 px-2 py-2';

        const divTextoRonda = document.createElement('div');
        divTextoRonda.textContent = etiquetaRonda;
        tdRonda.appendChild(divTextoRonda);

        if (esAdmin) {
            const divAcciones = document.createElement('div');
            divAcciones.className = 'flex flex-wrap items-center justify-center gap-1 mt-1.5 not-italic';

            if (rondaConEdicionActiva) {
                const btnMas = document.createElement('button');
                btnMas.type = 'button';
                btnMas.textContent = '+ Fila';
                btnMas.title = 'Agregar fila de jugador en esta ronda';
                btnMas.className = 'px-1.5 py-0.5 bg-gray-800 hover:bg-green-700 text-gray-200 hover:text-white border border-gray-500 rounded text-[10px] font-semibold transition-colors';
                btnMas.addEventListener('click', () => onAgregarFila(ronda.numero));
                divAcciones.appendChild(btnMas);

                if (maxFilas > 1) {
                    const btnMenos = document.createElement('button');
                    btnMenos.type = 'button';
                    btnMenos.textContent = '- Fila';
                    btnMenos.title = 'Quitar última fila de esta ronda';
                    btnMenos.className = 'px-1.5 py-0.5 bg-gray-800 hover:bg-red-700 text-gray-200 hover:text-white border border-gray-500 rounded text-[10px] font-semibold transition-colors';
                    btnMenos.addEventListener('click', () => onQuitarFila(ronda.numero));
                    divAcciones.appendChild(btnMenos);
                }
            }

            if (todosCompletados && onToggleEditarRonda) {
                const btnEditar = document.createElement('button');
                btnEditar.type = 'button';
                btnEditar.textContent = rondaForzadaEditable ? 'Listo' : '✎ Editar';
                btnEditar.title = rondaForzadaEditable
                    ? 'Bloquear edición de esta ronda'
                    : 'Habilitar edición puntual en esta ronda completada';
                btnEditar.className = rondaForzadaEditable
                    ? 'px-2 py-0.5 bg-amber-600 hover:bg-amber-500 text-gray-950 rounded text-[10px] font-bold transition-colors'
                    : 'px-2 py-0.5 bg-gray-800 hover:bg-indigo-600 text-gray-200 hover:text-white border border-gray-500 rounded text-[10px] font-semibold transition-colors';
                btnEditar.addEventListener('click', () => onToggleEditarRonda(ronda.numero));
                divAcciones.appendChild(btnEditar);
            }

            if (divAcciones.children.length > 0) {
                tdRonda.appendChild(divAcciones);
            }
        }

        let tdRondaInsertada = false;

        // Fila de condiciones y selector de estado de cada combate
        if (tieneFilaCondicion) {
            const trCondicion = document.createElement('tr');
            trCondicion.appendChild(tdRonda);
            tdRondaInsertada = true;

            evento.combates.forEach((combateConfig, idx) => {
                const datosCombate = ronda.combates?.[String(idx)] || { estado: 'sin_comenzar', registros: [] };
                const estilo = obtenerEstiloEstado(datosCombate.estado);
                const textoCondicion = obtenerCondicionParaRonda(combateConfig, ronda.numero);

                const tdCond = document.createElement('td');
                tdCond.colSpan = 2;
                tdCond.className = `border-r border-b border-gray-600 px-1.5 py-1 text-center text-[11px] md:text-xs transition-colors ${estilo.claseCondicion}`;

                const contenedor = document.createElement('div');
                contenedor.className = 'flex flex-col items-center justify-center gap-0.5';

                if (textoCondicion) {
                    const divCond = document.createElement('div');
                    divCond.className = 'font-bold leading-tight';
                    divCond.textContent = textoCondicion;
                    contenedor.appendChild(divCond);
                }

                if (esAdmin) {
                    const selectorEstado = plantillaSelectEstado.cloneNode(true);
                    selectorEstado.value = datosCombate.estado || 'sin_comenzar';
                    selectorEstado.addEventListener('change', (e) => {
                        onCambioEstado(ronda.numero, idx, e.target.value);
                    });
                    contenedor.appendChild(selectorEstado);
                }

                tdCond.appendChild(contenedor);
                trCondicion.appendChild(tdCond);
            });

            tbody.appendChild(trCondicion);
        }

        // Filas de registros (Jugador | Tickets)
        for (let filaIdx = 0; filaIdx < maxFilas; filaIdx++) {
            const trFila = document.createElement('tr');

            if (!tdRondaInsertada) {
                trFila.appendChild(tdRonda);
                tdRondaInsertada = true;
            }

            evento.combates.forEach((_, combateIdx) => {
                const datosCombate = ronda.combates?.[String(combateIdx)] || { estado: 'sin_comenzar', registros: [] };
                const estadoCombate = datosCombate.estado || 'sin_comenzar';
                const estilo = obtenerEstiloEstado(estadoCombate);
                const registro = datosCombate.registros?.[filaIdx] || { usuarioId: '', tickets: '' };

                // Solo editable para admins cuando el combate está 'pendiente' o la ronda fue desbloqueada con 'Editar'
                const celdaEditable = esAdmin && (estadoCombate === 'pendiente' || rondaForzadaEditable);

                const tdJugador = document.createElement('td');
                tdJugador.className = `border-r border-b border-gray-700 px-1.5 py-1 text-center text-xs font-medium ${estilo.claseCelda}`;
                tdJugador.appendChild(crearCeldaJugador({
                    usuarioId: registro.usuarioId,
                    mapaUsuarios,
                    editable: celdaEditable,
                    plantillaSelect: plantillaSelectJugador,
                    alCambiarJugador: (nuevoUsuarioId) => {
                        onCambioRegistro(ronda.numero, combateIdx, filaIdx, 'usuarioId', nuevoUsuarioId);
                    }
                }));

                const tdTickets = document.createElement('td');
                tdTickets.className = `border-r border-b border-gray-600 px-1 py-1 text-center text-xs font-semibold ${estilo.claseCelda}`;
                tdTickets.appendChild(crearCeldaTickets({
                    tickets: registro.tickets,
                    editable: celdaEditable,
                    alCambiarTickets: (nuevosTickets) => {
                        onCambioRegistro(ronda.numero, combateIdx, filaIdx, 'tickets', nuevosTickets);
                    }
                }));

                trFila.appendChild(tdJugador);
                trFila.appendChild(tdTickets);
            });

            tbody.appendChild(trFila);
        }
    });
}
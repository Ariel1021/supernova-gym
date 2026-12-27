export const TODOS_LOS_TIPOS = [
    "Acero", "Agua", "Bicho", "Dragón", "Eléctrico", "Fantasma",
    "Fuego", "Hada", "Hielo", "Lucha", "Normal", "Planta",
    "Psíquico", "Roca", "Siniestro", "Tierra", "Veneno", "Volador"
];

export const TIPOS_RECLUTAMIENTO = [
    "-",
    "General",
    "Pokefestival",
    "Pokefestival EX",
    "Maestro",
    "Maestro EX",
    "Archi",
    "Variado",
    "Temporada",
    "Especial",
    "Evento"
];

export const OPCIONES_NIVEL = [
    "-", "1/5", "2/5", "3/5", "4/5", "5/5",
    "6/10", "7/10", "8/10", "9/10", "10/10"
];

const COLORES_NIVEL = {
    "1/5": "bg-emerald-950/40 text-emerald-200",
    "2/5": "bg-emerald-900/60 text-emerald-200",
    "3/5": "bg-emerald-800 text-emerald-100",
    "4/5": "bg-emerald-700 text-white font-semibold",
    "5/5": "bg-emerald-600 text-white font-bold",

    "6/10": "bg-blue-950/40 text-blue-200",
    "7/10": "bg-blue-900/60 text-blue-200",
    "8/10": "bg-blue-800 text-blue-100",
    "9/10": "bg-blue-700 text-white font-semibold",
    "10/10": "bg-blue-600 text-white font-bold"
};

export function limpiarTexto(texto) {
    return texto
        ? texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase()
        : "";
}

export function sinTildes(texto) {
    return texto
        ? texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
        : "";
}

export function obtenerNombreVisible(usuario) {
    return usuario.nombreJuego || usuario.nombreWeb || usuario.id;
}

export function obtenerClaseColorNivel(nivel) {
    return COLORES_NIVEL[nivel] || "text-gray-500";
}

export function formatearFecha(valor) {
    if (!valor) return 'Sin registros';

    let fecha = null;
    if (typeof valor.toDate === 'function') {
        fecha = valor.toDate();
    } else if (valor instanceof Date) {
        fecha = valor;
    } else if (typeof valor === 'string' || typeof valor === 'number') {
        const parsed = new Date(valor);
        if (!Number.isNaN(parsed.getTime())) fecha = parsed;
    }

    if (!fecha) return 'Sin registros';

    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = fecha.getFullYear();

    return `${dia}-${mes}-${anio}`;
}
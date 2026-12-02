const SECCIONES = [
    {
        id: 'compis',
        titulo: 'Compis',
        href: 'index.html',
        archivos: ['index.html', 'index.htm', '']
    },
    {
        id: 'rondas',
        titulo: 'Rondas',
        href: 'rondas.html',
        archivos: ['rondas.html']
    },
    {
        id: 'tickets',
        titulo: 'Tickets',
        href: 'tickets.html',
        archivos: ['tickets.html']
    },
    {
        id: 'ajustes',
        titulo: '⚙ Ajustes',
        href: 'ajustes.html',
        archivos: ['ajustes.html'],
        ocultarInvitado: true
    },
    {
        id: 'importar',
        titulo: '⬆ Importar',
        href: 'importar.html',
        archivos: ['importar.html'],
        soloAdmin: true
    }
];

/**
 * Renderiza el mini menú de navegación en el contenedor #miniMenuNav.
 * @param {string} rol - Rol de la sesión actual ('admin' | 'jugador' | 'invitado').
 */
export function renderizarMiniMenu(rol = 'invitado') {
    const contenedor = document.getElementById('miniMenuNav');
    if (!contenedor) return;

    const rutaActual = window.location.pathname.split('/').pop().toLowerCase();

    contenedor.className = 'flex flex-wrap items-center gap-1.5 bg-gray-900/90 p-1.5 rounded-lg border border-gray-700 mb-4 sm:mb-6';
    contenedor.innerHTML = '';

    SECCIONES.forEach((seccion) => {
        if (seccion.ocultarInvitado && rol === 'invitado') return;
        if (seccion.soloAdmin && rol !== 'admin') return;

        const estaActiva = seccion.archivos.includes(rutaActual);
        const enlace = document.createElement('a');
        enlace.href = seccion.href;
        enlace.textContent = seccion.titulo;

        if (estaActiva) {
            enlace.className = 'px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-bold bg-indigo-600 text-white shadow cursor-default';
            enlace.setAttribute('aria-current', 'page');
        } else {
            enlace.className = 'px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium text-gray-300 hover:text-white hover:bg-gray-800 transition-colors';
        }

        contenedor.appendChild(enlace);
    });
}
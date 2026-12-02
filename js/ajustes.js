import {
    observarEstadoSesion,
    formatearIdentificadorVisible,
    actualizarNombreWeb,
    actualizarIdentificadorAcceso,
    actualizarPassword
} from './services/authService.js';
import { renderizarMiniMenu } from './ui/navbar.js';

let perfilActivo = null;

const elements = {
    subtitulo: document.getElementById('subtituloUsuario'),
    alert: document.getElementById('ajustesAlert'),
    contenedor: document.getElementById('contenedorFormularios'),

    // Nombre web
    formNombre: document.getElementById('formNombreWeb'),
    inputNombre: document.getElementById('inputNombreWeb'),
    btnNombre: document.getElementById('btnGuardarNombre'),

    // Usuario / correo
    formIdentificador: document.getElementById('formIdentificador'),
    inputIdentificador: document.getElementById('inputIdentificador'),
    passConfirmarIdentificador: document.getElementById('passConfirmarIdentificador'),
    btnIdentificador: document.getElementById('btnGuardarIdentificador'),

    // Contraseña
    formPassword: document.getElementById('formPassword'),
    passActual: document.getElementById('passActual'),
    passNueva: document.getElementById('passNueva'),
    passRepetir: document.getElementById('passRepetir'),
    btnPassword: document.getElementById('btnGuardarPassword')
};

function mostrarAlerta(texto, tipo = 'exito') {
    const estilos = {
        error: 'bg-red-950/70 border-red-700 text-red-200',
        exito: 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
    };
    elements.alert.className = `mb-6 p-3.5 rounded text-sm border ${estilos[tipo]}`;
    elements.alert.textContent = texto;
    elements.alert.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function traducirError(error) {
    switch (error.code) {
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
            return 'La contraseña actual ingresada es incorrecta.';
        case 'auth/email-already-in-use':
            return 'Ese usuario o correo ya está registrado por otro jugador.';
        case 'auth/invalid-email':
            return 'El formato del usuario o correo no es válido (no uses espacios ni caracteres especiales).';
        case 'auth/operation-not-allowed':
            return 'Firebase bloqueó el cambio directo de correo/usuario. Revisá la opción "Email enumeration protection" en Firebase Console.';
        case 'auth/requires-recent-login':
            return 'Por seguridad, cerrá sesión y volvé a ingresar antes de hacer este cambio.';
        case 'auth/too-many-requests':
            return 'Demasiados intentos. Esperá unos minutos e intentá de nuevo.';
        default:
            return error.message || 'Ocurrió un error al guardar los cambios.';
    }
}

function actualizarVistaPerfil() {
    const rolTexto = perfilActivo.rol === 'admin' ? 'Administrador' : 'Jugador';
    elements.subtitulo.textContent = `${perfilActivo.nombreJuego} (${rolTexto})`;
    elements.inputNombre.value = perfilActivo.nombreJuego;
    elements.inputIdentificador.value = formatearIdentificadorVisible(perfilActivo.email);
}

// Guardia de sesión: solo usuarios logueados (no invitados)
observarEstadoSesion(({ autenticado, rol, perfil }) => {
    if (!autenticado || rol === 'invitado' || !perfil) {
        window.location.href = 'login.html';
        return;
    }

    perfilActivo = perfil;
    renderizarMiniMenu(rol);
    actualizarVistaPerfil();
    elements.contenedor.classList.remove('hidden');
});

// 1. Guardar nombre en la web
elements.formNombre.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nuevoNombre = elements.inputNombre.value.trim();
    if (!nuevoNombre) return;

    elements.btnNombre.disabled = true;
    elements.btnNombre.textContent = 'Guardando...';

    try {
        await actualizarNombreWeb(perfilActivo.id, nuevoNombre);
        perfilActivo.nombreJuego = nuevoNombre;
        actualizarVistaPerfil();
        mostrarAlerta('Nombre en la web actualizado correctamente.', 'exito');
    } catch (error) {
        console.error('Error al actualizar nombre:', error);
        mostrarAlerta(traducirError(error), 'error');
    } finally {
        elements.btnNombre.disabled = false;
        elements.btnNombre.textContent = 'Guardar nombre';
    }
});

// 2. Actualizar usuario de acceso o correo
elements.formIdentificador.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nuevoIdentificador = elements.inputIdentificador.value.trim();
    const passwordActual = elements.passConfirmarIdentificador.value;

    if (!nuevoIdentificador || !passwordActual) return;

    elements.btnIdentificador.disabled = true;
    elements.btnIdentificador.textContent = 'Actualizando...';

    try {
        const nuevoEmailAuth = await actualizarIdentificadorAcceso(
            perfilActivo,
            nuevoIdentificador,
            passwordActual
        );
        perfilActivo.email = nuevoEmailAuth;
        elements.passConfirmarIdentificador.value = '';
        actualizarVistaPerfil();
        mostrarAlerta('Usuario/correo de acceso actualizado correctamente.', 'exito');
    } catch (error) {
        console.error('Error al actualizar identificador:', error);
        mostrarAlerta(traducirError(error), 'error');
    } finally {
        elements.btnIdentificador.disabled = false;
        elements.btnIdentificador.textContent = 'Actualizar acceso';
    }
});

// 3. Cambiar contraseña
elements.formPassword.addEventListener('submit', async (e) => {
    e.preventDefault();
    const actual = elements.passActual.value;
    const nueva = elements.passNueva.value;
    const repetir = elements.passRepetir.value;

    if (nueva !== repetir) {
        mostrarAlerta('Las contraseñas nuevas no coinciden.', 'error');
        return;
    }

    elements.btnPassword.disabled = true;
    elements.btnPassword.textContent = 'Cambiando...';

    try {
        await actualizarPassword(actual, nueva);
        elements.formPassword.reset();
        mostrarAlerta('Contraseña actualizada correctamente.', 'exito');
    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        mostrarAlerta(traducirError(error), 'error');
    } finally {
        elements.btnPassword.disabled = false;
        elements.btnPassword.textContent = 'Cambiar contraseña';
    }
});
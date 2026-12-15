import { loginConEmail, entrarComoInvitado } from './services/authService.js';

const elements = {
    form: document.getElementById('loginForm'),
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    togglePassword: document.getElementById('togglePassword'),
    btnSubmit: document.getElementById('btnSubmit'),
    btnInvitado: document.getElementById('btnInvitado'),
    alert: document.getElementById('loginAlert')
};

function mostrarMensaje(texto, tipo = 'error') {
    const estilos = {
        error: 'bg-red-950/60 border-red-700 text-red-200',
        info: 'bg-blue-950/60 border-blue-700 text-blue-200',
        exito: 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
    };

    elements.alert.className = `mb-5 p-3 rounded text-sm border ${estilos[tipo]}`;
    elements.alert.textContent = texto;
    elements.alert.classList.remove('hidden');
}

function ocultarMensaje() {
    elements.alert.classList.add('hidden');
}

function setEstadoCarga(cargando) {
    elements.btnSubmit.disabled = cargando;
    elements.btnInvitado.disabled = cargando;
    elements.btnSubmit.textContent = cargando ? 'Verificando...' : 'Ingresar';
}

function validarFormulario(identificador, password) {
    if (!identificador) return 'Ingresá tu usuario o correo electrónico.';
    if (identificador.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identificador)) {
        return 'El formato del correo no es válido.';
    }
    if (!password) return 'Ingresá tu contraseña.';
    if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
    return null;
}

function traducirErrorAuth(error) {
    switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/invalid-email':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
            return 'Usuario/correo o contraseña incorrectos.';
        case 'auth/too-many-requests':
            return 'Demasiados intentos fallidos. Esperá unos minutos e intentá de nuevo.';
        case 'auth/network-request-failed':
            return 'Error de conexión. Verificá tu acceso a internet.';
        case 'auth/usuario-sin-perfil':
            return error.message;
        default:
            return 'No se pudo iniciar sesión. Intentá nuevamente.';
    }
}

// Alternar visibilidad de contraseña
elements.togglePassword.addEventListener('click', () => {
    const esPassword = elements.password.type === 'password';
    elements.password.type = esPassword ? 'text' : 'password';
    elements.togglePassword.textContent = esPassword ? 'Ocultar' : 'Mostrar';
    elements.togglePassword.setAttribute('aria-pressed', String(esPassword));
});

// Acceso con usuario/correo y contraseña
elements.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarMensaje();

    const identificador = elements.email.value.trim();
    const password = elements.password.value;

    const errorValidacion = validarFormulario(identificador, password);
    if (errorValidacion) {
        mostrarMensaje(errorValidacion, 'error');
        return;
    }

    setEstadoCarga(true);

    try {
        await loginConEmail(identificador, password);
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Error en login:', error);
        mostrarMensaje(traducirErrorAuth(error), 'error');
        setEstadoCarga(false);
    }
});

// Acceso como invitado (solo lectura)
elements.btnInvitado.addEventListener('click', async () => {
    ocultarMensaje();
    setEstadoCarga(true);

    try {
        await entrarComoInvitado();
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Error al ingresar como invitado:', error);
        mostrarMensaje('No se pudo iniciar el modo invitado.', 'error');
        setEstadoCarga(false);
    }
});
// Controlador de interfaz para login.html
// Preparado como ES Module para inyectar el servicio de autenticación más adelante

const elements = {
    form: document.getElementById('loginForm'),
    email: document.getElementById('email'),
    password: document.getElementById('password'),
    togglePassword: document.getElementById('togglePassword'),
    btnSubmit: document.getElementById('btnSubmit'),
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
    elements.btnSubmit.textContent = cargando ? 'Verificando...' : 'Ingresar';
}

function validarFormulario(email, password) {
    if (!email) return 'Ingresá tu correo electrónico.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'El formato del correo no es válido.';
    if (!password) return 'Ingresá tu contraseña.';
    if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
    return null;
}

// Alternar visibilidad de contraseña
elements.togglePassword.addEventListener('click', () => {
    const esPassword = elements.password.type === 'password';
    elements.password.type = esPassword ? 'text' : 'password';
    elements.togglePassword.textContent = esPassword ? 'Ocultar' : 'Mostrar';
});

// Manejo del envío del formulario
elements.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    ocultarMensaje();

    const email = elements.email.value.trim();
    const password = elements.password.value;

    const errorValidacion = validarFormulario(email, password);
    if (errorValidacion) {
        mostrarMensaje(errorValidacion, 'error');
        return;
    }

    setEstadoCarga(true);

    try {
        // Placeholder: aquí se conectará authService.login(email, password) en el siguiente paso
        await new Promise(resolve => setTimeout(resolve, 600));
        mostrarMensaje(`Validación correcta para ${email} (pendiente conectar a Firebase Auth).`, 'info');
    } catch (error) {
        mostrarMensaje('No se pudo iniciar sesión. Verificá tus credenciales.', 'error');
    } finally {
        setEstadoCarga(false);
    }
});
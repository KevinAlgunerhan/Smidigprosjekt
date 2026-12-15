const loginForm = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const rememberCheckbox = document.getElementById('remember');
const togglePasswordBtn = document.querySelector('.toggle-password');
const errorMessage = document.getElementById('error-message');

const savedEmail = localStorage.getItem('rememberedEmail');
if (savedEmail) {
  emailInput.value = savedEmail;
  rememberCheckbox.checked = true;
}

togglePasswordBtn.addEventListener('click', () => {
  const isPassword = passwordInput.type === 'password';
  passwordInput.type = isPassword ? 'text' : 'password';
  togglePasswordBtn.textContent = isPassword ? 'Skjul' : 'Vis';
  togglePasswordBtn.setAttribute('aria-label', isPassword ? 'Skjul passord' : 'Vis passord');
});

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.add('visible');
}

function clearError() {
  errorMessage.textContent = '';
  errorMessage.classList.remove('visible');
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearError();

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: emailInput.value.trim().toLowerCase(),
        password: passwordInput.value,
        remember: rememberCheckbox.checked
      })
    });
    const result = await response.json();

    if (!response.ok) {
      showError(result.error || 'Kunne ikke logge inn.');
      return;
    }

    if (rememberCheckbox.checked) {
      localStorage.setItem('rememberedEmail', emailInput.value.trim().toLowerCase());
    } else {
      localStorage.removeItem('rememberedEmail');
    }

    localStorage.setItem('currentUser', result.user.name);
    alert(`Velkommen, ${result.user.name}!`);
  } catch (error) {
    showError('Kunne ikke kontakte serveren. Start Node-serveren og kontroller MySQL.');
  }
});

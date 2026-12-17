const registerForm = document.getElementById('register-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirm-password');
const togglePasswordBtn = document.querySelector('.toggle-password');
const toggleConfirmPasswordBtn = document.querySelector('.toggle-confirm-password');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');

function showMessage(element, text) {
  element.textContent = text;
  element.classList.add('visible');
}

function clearMessages() {
  errorMessage.textContent = '';
  errorMessage.classList.remove('visible');
  successMessage.textContent = '';
  successMessage.classList.remove('visible');
}

function setupPasswordToggle(button, input) {
  button.addEventListener('click', () => {
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    button.textContent = isPassword ? 'Skjul' : 'Vis';
    button.setAttribute('aria-label', isPassword ? 'Skjul passord' : 'Vis passord');
  });
}

setupPasswordToggle(togglePasswordBtn, passwordInput);
setupPasswordToggle(toggleConfirmPasswordBtn, confirmPasswordInput);

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessages();

  const name = nameInput.value.trim();
  const email = emailInput.value.trim().toLowerCase();
  const phone = phoneInput.value.trim();
  const password = passwordInput.value;

  if (!name) {
    showMessage(errorMessage, 'Skriv inn navnet ditt.');
    return;
  }
  if (!phone) {
    showMessage(errorMessage, 'Skriv inn telefonnummeret ditt.');
    return;
  }
  if (password !== confirmPasswordInput.value) {
    showMessage(errorMessage, 'Passordene er ikke like.');
    return;
  }

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    const result = await response.json();

    if (!response.ok) {
      showMessage(errorMessage, result.error || 'Kunne ikke registrere brukeren.');
      return;
    }

    showMessage(successMessage, 'Brukeren er opprettet. Du kan nå logge inn.');
    registerForm.reset();
    window.setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
  } catch (error) {
    showMessage(errorMessage, 'Kunne ikke kontakte serveren. Start Node-serveren (npm start).');
  }
});

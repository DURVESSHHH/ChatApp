let mode = 'login'; // toggles between 'login' and 'register'

const form = document.getElementById('auth-form');
const titleEl = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const toggleLink = document.getElementById('toggle-link');
const errorText = document.getElementById('error-text');

toggleLink.addEventListener('click', () => {
  mode = mode === 'login' ? 'register' : 'login';
  titleEl.textContent = mode === 'login' ? 'Log in' : 'Register';
  submitBtn.textContent = mode === 'login' ? 'Log in' : 'Register';
  toggleLink.textContent = mode === 'login'
    ? "Don't have an account? Register"
    : 'Already have an account? Log in';
  errorText.textContent = '';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorText.textContent = '';

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`/api/auth/${mode}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      errorText.textContent = data.message || 'Something went wrong';
      return;
    }

    // On success (login or register), the server has set the auth cookie.
    window.location.href = '/index.html';
  } catch (err) {
    errorText.textContent = 'Could not reach the server';
  }
});

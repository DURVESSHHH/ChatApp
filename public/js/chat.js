const messagesEl = document.getElementById('messages');
const form = document.getElementById('message-form');
const input = document.getElementById('message-input');
const welcomeText = document.getElementById('welcome-text');
const logoutBtn = document.getElementById('logout-btn');

let currentUser = null;

function renderMessage({ sender, content, createdAt }) {
  const div = document.createElement('div');
  div.className = 'msg' + (sender === currentUser ? ' own' : '');
  const time = createdAt ? new Date(createdAt).toLocaleTimeString() : '';
  div.innerHTML = `
    <div class="meta"><span class="sender">${sender}</span> · ${time}</div>
    <div class="bubble"></div>
  `;
  div.querySelector('.bubble').textContent = content; // textContent avoids XSS
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderSystemMessage(text) {
  const div = document.createElement('div');
  div.className = 'system-msg';
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function init() {
  // Confirm the user is authenticated; redirect to login if not.
  const meRes = await fetch('/api/auth/me');
  if (!meRes.ok) {
    window.location.href = '/login.html';
    return;
  }
  const me = await meRes.json();
  currentUser = me.username;
  welcomeText.textContent = `Chat — logged in as ${currentUser}`;

  // Load existing chat history before connecting the socket.
  const historyRes = await fetch('/api/messages');
  const history = await historyRes.json();
  history.forEach(renderMessage);

  const socket = io();

  socket.on('connect_error', () => {
    window.location.href = '/login.html';
  });

  socket.on('chat message', renderMessage);
  socket.on('user joined', ({ username }) => renderSystemMessage(`${username} joined the chat`));
  socket.on('user left', ({ username }) => renderSystemMessage(`${username} left the chat`));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    socket.emit('chat message', text);
    input.value = '';
  });
}

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/login.html';
});

init();

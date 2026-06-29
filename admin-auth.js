const ADMIN_PASSWORD = 'huevos1';

const adminGate = document.getElementById('adminGate');
const adminApp = document.getElementById('adminApp');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminPassword = document.getElementById('adminPassword');
const adminLoginError = document.getElementById('adminLoginError');

let authenticated = false;
let adminBooted = false;

function showAdminApp() {
  authenticated = true;
  adminGate.hidden = true;
  adminApp.hidden = false;
}

function showLoginGate() {
  authenticated = false;
  adminGate.hidden = false;
  adminApp.hidden = true;
  adminPassword.value = '';
  adminLoginError.hidden = true;
  adminPassword.focus();
}

function bootAdminPanel() {
  if (adminBooted || typeof initAdminPanel !== 'function') return;
  adminBooted = true;
  initAdminPanel();
}

adminLoginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  adminLoginError.hidden = true;

  if (adminPassword.value !== ADMIN_PASSWORD) {
    adminLoginError.hidden = false;
    adminPassword.value = '';
    adminPassword.focus();
    return;
  }

  showAdminApp();
  bootAdminPanel();
});

document.querySelectorAll('a[href="index.html"]').forEach((link) => {
  link.addEventListener('click', () => {
    authenticated = false;
  });
});

window.addEventListener('pagehide', () => {
  authenticated = false;
});

window.addEventListener('pageshow', (e) => {
  if (e.persisted) showLoginGate();
});

sessionStorage.removeItem('rifa_admin_auth');

showLoginGate();

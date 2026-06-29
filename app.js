const COLORS_DARK = [
  '#4A148C', '#5E35B1', '#6A1B9A', '#7B1FA2',
  '#4527A0', '#512DA8', '#5B2C8B', '#4A148C',
];
const COLORS_LIGHT = [
  '#CE93D8', '#E1BEE7', '#D1C4E9', '#B39DDB',
  '#E8D5FF', '#F3E5F5', '#EDE7F6', '#D1C4E9',
];

const state = {
  folios: [],
  rotation: 0,
  spinning: false,
};

const canvas = document.getElementById('wheel');
const ctx = canvas.getContext('2d');
const btnSpin = document.getElementById('btnSpin');
const folioCount = document.getElementById('folioCount');
const resultFolio = document.getElementById('resultFolio');
const resultEl = document.getElementById('result');
const winnerName = document.getElementById('winnerName');

function loadFolios() {
  state.folios = getActiveFolios();
}

function getSliceFontSize(count) {
  if (count <= 20) return 20;
  if (count <= 40) return 16;
  if (count <= 60) return 14;
  if (count <= 80) return 12;
  return 11;
}

function drawSliceLabel(folio, textRadius, isLight) {
  const count = state.folios.length;
  const fontSize = getSliceFontSize(count);
  ctx.font = `800 ${fontSize}px Montserrat, sans-serif`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  const metrics = ctx.measureText(folio);
  const padX = count > 50 ? 4 : 6;
  const padY = count > 50 ? 3 : 4;
  const boxW = metrics.width + padX * 2;
  const boxH = fontSize + padY * 2;
  const boxX = textRadius - boxW;
  const boxY = -boxH / 2;
  const radius = count > 50 ? 3 : 5;

  ctx.fillStyle = isLight ? 'rgba(45, 27, 78, 0.92)' : 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, radius);
  ctx.fill();

  ctx.strokeStyle = isLight ? 'rgba(187, 134, 252, 0.5)' : 'rgba(74, 20, 140, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const textColor = isLight ? '#F8F4FF' : '#2D1B4E';
  ctx.fillStyle = textColor;
  ctx.fillText(folio, textRadius - padX, 0);
}

function drawWheel() {
  const dpr = window.devicePixelRatio || 1;
  const size = 600;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 8;
  const folios = state.folios;

  ctx.clearRect(0, 0, size, size);

  if (folios.length === 0) {
    ctx.fillStyle = '#1a1028';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BB86FC';
    ctx.font = 'bold 20px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sin folios activos', cx, cy);
    return;
  }

  const slice = (Math.PI * 2) / folios.length;

  folios.forEach((folio, i) => {
    const start = i * slice - Math.PI / 2;
    const end = start + slice;
    const isLight = i % 2 === 0;
    const palette = isLight ? COLORS_LIGHT : COLORS_DARK;
    const fill = palette[Math.floor(i / 2) % palette.length];

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + slice / 2);
    const textRadius = radius * (folios.length > 50 ? 0.78 : 0.72);
    drawSliceLabel(folio, textRadius, isLight);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#12081f';
  ctx.fill();
  ctx.strokeStyle = '#BB86FC';
  ctx.lineWidth = 4;
  ctx.stroke();
}

function renderFolioCount() {
  folioCount.textContent = state.folios.length;
}

function clearWinnerDisplay() {
  resultFolio.textContent = '—';
  resultEl.classList.remove('winner');
  winnerName.textContent = '';
  winnerName.hidden = true;
}

function showWinnerDetails(folio) {
  resultFolio.textContent = folio;

  const participant = getParticipantByFolio(folio);
  if (!participant) {
    winnerName.hidden = true;
    return;
  }

  const fullName = [participant.nombre, participant.apellido].filter(Boolean).join(' ');
  if (fullName) {
    winnerName.textContent = fullName;
    winnerName.hidden = false;
  } else {
    winnerName.hidden = true;
  }
}

function refresh() {
  loadFolios();
  drawWheel();
  renderFolioCount();
  btnSpin.disabled = state.folios.length === 0 || state.spinning;
}

function spin() {
  if (state.spinning || state.folios.length === 0) return;

  state.spinning = true;
  btnSpin.disabled = true;
  canvas.classList.add('spinning');
  clearWinnerDisplay();

  const winnerIndex = Math.floor(Math.random() * state.folios.length);
  const slice = 360 / state.folios.length;
  const sliceCenter = winnerIndex * slice + slice / 2;
  const targetAngle = 360 - sliceCenter;
  const extraSpins = 5 + Math.floor(Math.random() * 3);
  const totalRotation = state.rotation + extraSpins * 360 + targetAngle - (state.rotation % 360);

  canvas.style.transition = 'transform 5s cubic-bezier(0.17, 0.67, 0.12, 0.99)';
  canvas.style.transform = `rotate(${totalRotation}deg)`;
  state.rotation = totalRotation;

  setTimeout(() => {
    const winner = state.folios[winnerIndex];
    showWinnerDetails(winner);
    resultEl.classList.add('winner');

    removeActiveFolio(winner);

    canvas.style.transition = 'none';
    canvas.style.transform = 'rotate(0deg)';
    state.rotation = 0;
    void canvas.offsetHeight;

    loadFolios();
    drawWheel();
    renderFolioCount();

    state.spinning = false;
    canvas.classList.remove('spinning');
    btnSpin.disabled = state.folios.length === 0;
  }, 5200);
}

btnSpin.addEventListener('click', spin);
window.addEventListener('focus', refresh);
window.addEventListener('resize', () => {
  if (!state.spinning) drawWheel();
});
window.addEventListener('storage', (e) => {
  if (e.key === 'rifa_active_folios' || e.key === 'rifa_participants') refresh();
});

refresh();

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => drawWheel());
}

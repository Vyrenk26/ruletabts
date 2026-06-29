const COLUMN_MAP = {
  folio: ['folio', 'folios', 'numero', 'número', 'no', 'no.', '#'],
  nombre: ['nombre', 'nombres', 'name', 'first name', 'firstname'],
  apellido: ['apellido', 'apellidos', 'lastname', 'last name', 'surname'],
  contacto: ['contacto', 'telefono', 'teléfono', 'tel', 'phone', 'correo', 'email', 'e-mail', 'mail', 'whatsapp'],
};

const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const btnBrowse = document.getElementById('btnBrowse');
const chkReplace = document.getElementById('chkReplace');
const btnTemplate = document.getElementById('btnTemplate');
const btnClear = document.getElementById('btnClear');
const searchInput = document.getElementById('searchInput');
const statusMsg = document.getElementById('statusMsg');
const tableBody = document.getElementById('tableBody');
const statTotal = document.getElementById('statTotal');
const statFolios = document.getElementById('statFolios');
const activeFolioCount = document.getElementById('activeFolioCount');
const foliosGrid = document.getElementById('foliosGrid');
const inputFolio = document.getElementById('inputFolio');
const btnAddFolio = document.getElementById('btnAddFolio');
const btnPresetReal = document.getElementById('btnPresetReal');
const btnPresetSandbox = document.getElementById('btnPresetSandbox');
const btnResetFolios = document.getElementById('btnResetFolios');
const btnResetCounter = document.getElementById('btnResetCounter');
const resetCounterDialog = document.getElementById('resetCounterDialog');
const resetCountdown = document.getElementById('resetCountdown');
const btnResetCancel = document.getElementById('btnResetCancel');
const btnResetConfirm = document.getElementById('btnResetConfirm');

let filterQuery = '';
let activePreset = 'real';
let resetCountdownTimer = null;

function normalizeHeader(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function mapHeaders(headers) {
  const mapping = {};
  const normalized = headers.map(normalizeHeader);

  Object.entries(COLUMN_MAP).forEach(([field, aliases]) => {
    const idx = normalized.findIndex((h) => aliases.includes(h));
    if (idx !== -1) mapping[field] = idx;
  });

  return mapping;
}

function parseSheetRows(rows) {
  if (rows.length < 2) return [];

  const headers = rows[0];
  const mapping = mapHeaders(headers);

  if (mapping.folio === undefined) {
    throw new Error('No se encontró la columna "Folio". Revisa la plantilla.');
  }

  return rows.slice(1).reduce((acc, row) => {
    if (!row || row.every((cell) => cell === undefined || cell === null || String(cell).trim() === '')) {
      return acc;
    }

    acc.push({
      folio: row[mapping.folio],
      nombre: mapping.nombre !== undefined ? row[mapping.nombre] : '',
      apellido: mapping.apellido !== undefined ? row[mapping.apellido] : '',
      contacto: mapping.contacto !== undefined ? row[mapping.contacto] : '',
    });
    return acc;
  }, []);
}

function parseFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        resolve(parseSheetRows(rows));
      } catch (err) {
        reject(err);
      }
    };

    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsArrayBuffer(file);
  });
}

function showStatus(message, type = 'success') {
  statusMsg.hidden = false;
  statusMsg.textContent = message;
  statusMsg.className = `status-msg ${type}`;
}

function hideStatus() {
  statusMsg.hidden = true;
}

function matchesFilter(p, query) {
  if (!query) return true;
  const haystack = [p.folio, p.nombre, p.apellido, p.contacto]
    .join(' ')
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function renderActiveFolios() {
  const folios = getActiveFolios();
  activeFolioCount.textContent = folios.length;
  foliosGrid.innerHTML = '';

  if (folios.length === 0) {
    foliosGrid.innerHTML = '<p class="hint">No hay folios activos. Agrega uno o elige un preset.</p>';
    return;
  }

  folios.forEach((folio) => {
    const chip = document.createElement('span');
    chip.className = 'folio-chip' + (isSandboxFolio(folio) ? ' sandbox' : '');

    const label = document.createElement('span');
    label.textContent = folio;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove';
    removeBtn.type = 'button';
    removeBtn.textContent = '×';
    removeBtn.title = 'Quitar de folios activos';
    removeBtn.addEventListener('click', () => {
      removeActiveFolio(folio);
      renderActiveFolios();
      showStatus(`Folio ${folio} removido de la ruleta.`, 'info');
    });

    chip.append(label, removeBtn);
    foliosGrid.appendChild(chip);
  });
}

function addFolioFromInput() {
  const result = addActiveFolio(inputFolio.value);
  if (!result.ok) {
    showStatus(result.error, 'error');
    return;
  }
  inputFolio.value = '';
  renderActiveFolios();
  showStatus(`Folio agregado. Total: ${result.list.length} activos.`, 'success');
}

function applyPreset(preset) {
  activePreset = preset;
  setActiveFoliosPreset(preset);
  btnPresetReal.classList.toggle('active', preset === 'real');
  btnPresetSandbox.classList.toggle('active', preset === 'sandbox');
  renderActiveFolios();
  const label = preset === 'real' ? '000–099' : '100–200';
  showStatus(`Folios activos actualizados al preset ${label}.`, 'success');
}

function resetRouletteCounter() {
  const folios = setActiveFoliosPreset(activePreset);
  renderActiveFolios();
  showStatus(`Contador reiniciado: ${folios.length} folio(s) activos de nuevo en la ruleta.`, 'success');
}

function clearResetCountdown() {
  if (resetCountdownTimer !== null) {
    clearInterval(resetCountdownTimer);
    resetCountdownTimer = null;
  }
}

function closeResetCounterDialog() {
  clearResetCountdown();
  resetCounterDialog.close();
  btnResetConfirm.disabled = true;
  resetCountdown.classList.remove('ready');
  resetCountdown.innerHTML = 'Podrás confirmar en <strong>5</strong> segundos…';
}

function openResetCounterDialog() {
  clearResetCountdown();
  btnResetConfirm.disabled = true;
  resetCountdown.classList.remove('ready');

  let secondsLeft = 5;
  resetCountdown.innerHTML = `Podrás confirmar en <strong>${secondsLeft}</strong> segundos…`;
  resetCounterDialog.showModal();

  resetCountdownTimer = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft > 0) {
      resetCountdown.innerHTML = `Podrás confirmar en <strong>${secondsLeft}</strong> segundos…`;
      return;
    }

    clearResetCountdown();
    resetCountdown.classList.add('ready');
    resetCountdown.textContent = 'Ya puedes confirmar si estás seguro.';
    btnResetConfirm.disabled = false;
  }, 1000);
}

function renderTable() {
  const participants = getParticipants().filter((p) => matchesFilter(p, filterQuery));

  statTotal.textContent = getParticipants().length;

  const all = getParticipants();
  if (all.length === 0) {
    statFolios.textContent = '—';
  } else {
    statFolios.textContent = `${all[0].folio} – ${all[all.length - 1].folio}`;
  }

  if (participants.length === 0) {
    tableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="5">${getParticipants().length ? 'Sin resultados para la búsqueda.' : 'No hay participantes. Sube un archivo para comenzar.'}</td>
      </tr>`;
    return;
  }

  tableBody.innerHTML = participants
    .map(
      (p) => `
      <tr>
        <td class="folio-cell">${p.folio}</td>
        <td>${escapeHtml(p.nombre)}</td>
        <td>${escapeHtml(p.apellido)}</td>
        <td>${escapeHtml(p.contacto)}</td>
        <td>
          <button class="btn-icon-danger" type="button" data-folio="${p.folio}" title="Eliminar">×</button>
        </td>
      </tr>`
    )
    .join('');

  tableBody.querySelectorAll('.btn-icon-danger').forEach((btn) => {
    btn.addEventListener('click', () => {
      removeParticipant(btn.dataset.folio);
      renderTable();
      showStatus(`Participante ${btn.dataset.folio} eliminado.`, 'info');
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function handleFile(file) {
  if (!file) return;

  hideStatus();

  try {
    const rows = await parseFile(file);
    if (rows.length === 0) {
      showStatus('El archivo no contiene filas de datos.', 'error');
      return;
    }

    const { list, errors } = upsertParticipants(rows, chkReplace.checked);

    let msg = `${rows.length} fila(s) procesada(s). Total: ${list.length} participante(s).`;
    if (errors.length) {
      msg += ` Advertencias: ${errors.slice(0, 3).join('; ')}`;
      if (errors.length > 3) msg += ` (+${errors.length - 3} más)`;
    }

    showStatus(msg, errors.length ? 'warning' : 'success');
    renderTable();
    renderActiveFolios();
  } catch (err) {
    showStatus(err.message || 'Error al procesar el archivo.', 'error');
  }

  fileInput.value = '';
}

function downloadTemplate() {
  const rows = [
    ['Folio', 'Nombre', 'Apellido', 'Contacto'],
    ['001', 'María', 'García', 'maria@email.com'],
    ['002', 'Carlos', 'López', '555-123-4567'],
    ['003', 'Ana', 'Martínez', 'WhatsApp: 555 987 6543'],
  ];

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Participantes');
  XLSX.writeFile(workbook, 'plantilla_participantes.xlsx');
}

btnBrowse.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

dropZone.addEventListener('click', (e) => {
  if (e.target === btnBrowse) return;
  fileInput.click();
});

btnTemplate.addEventListener('click', downloadTemplate);

btnClear.addEventListener('click', () => {
  if (!getParticipants().length) return;
  if (!confirm('¿Eliminar todos los participantes cargados?')) return;
  clearParticipants();
  renderTable();
  showStatus('Todos los participantes fueron eliminados.', 'info');
});

searchInput.addEventListener('input', () => {
  filterQuery = searchInput.value.trim();
  renderTable();
});

btnAddFolio.addEventListener('click', addFolioFromInput);
inputFolio.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addFolioFromInput();
});
btnPresetReal.addEventListener('click', () => applyPreset('real'));
btnPresetSandbox.addEventListener('click', () => applyPreset('sandbox'));
btnResetFolios.addEventListener('click', () => applyPreset(activePreset));

btnResetCounter.addEventListener('click', openResetCounterDialog);
btnResetCancel.addEventListener('click', closeResetCounterDialog);
btnResetConfirm.addEventListener('click', () => {
  resetRouletteCounter();
  closeResetCounterDialog();
});

resetCounterDialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeResetCounterDialog();
});

resetCounterDialog.addEventListener('close', clearResetCountdown);

function initAdminPanel() {
  renderTable();
  renderActiveFolios();

  window.addEventListener('storage', (e) => {
    if (e.key === FOLIOS_KEY) renderActiveFolios();
  });
}

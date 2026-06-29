const STORAGE_KEY = 'rifa_participants';
const FOLIOS_KEY = 'rifa_active_folios';

const FOLIO_PRESETS = {
  real: () => rangeFolios(0, 99),
  sandbox: () => rangeFolios(100, 200),
};

function rangeFolios(from, to) {
  const list = [];
  for (let i = from; i <= to; i++) {
    const f = padFolio(i);
    if (f) list.push(f);
  }
  return list;
}

function padFolio(n) {
  const num = typeof n === 'number' ? n : parseInt(String(n).trim(), 10);
  if (Number.isNaN(num) || num < 0 || num > 999) return null;
  return String(num).padStart(3, '0');
}

function normalizeParticipant(row) {
  const folio = padFolio(row.folio);
  if (!folio) return null;

  const nombre = String(row.nombre ?? '').trim();
  const apellido = String(row.apellido ?? '').trim();
  const contacto = String(row.contacto ?? '').trim();

  if (!nombre && !apellido && !contacto) return null;

  return { folio, nombre, apellido, contacto };
}

function getParticipants() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveParticipants(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function getParticipantByFolio(folio) {
  const normalized = padFolio(folio);
  if (!normalized) return null;
  return getParticipants().find((p) => p.folio === normalized) ?? null;
}

function getParticipantFolios() {
  return getParticipants()
    .map((p) => p.folio)
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
}

function upsertParticipants(newRows, replace = false) {
  const map = new Map();

  if (!replace) {
    getParticipants().forEach((p) => map.set(p.folio, p));
  }

  const errors = [];
  newRows.forEach((row, i) => {
    const participant = normalizeParticipant(row);
    if (!participant) {
      errors.push(`Fila ${i + 1}: datos inválidos o incompletos`);
      return;
    }
    map.set(participant.folio, participant);
  });

  const list = [...map.values()].sort(
    (a, b) => parseInt(a.folio, 10) - parseInt(b.folio, 10)
  );
  saveParticipants(list);

  return { list, errors };
}

function removeParticipant(folio) {
  const normalized = padFolio(folio);
  const list = getParticipants().filter((p) => p.folio !== normalized);
  saveParticipants(list);
  return list;
}

function clearParticipants() {
  localStorage.removeItem(STORAGE_KEY);
}

function getActiveFolios() {
  try {
    const raw = localStorage.getItem(FOLIOS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  const defaults = FOLIO_PRESETS.real();
  saveActiveFolios(defaults);
  return defaults;
}

function saveActiveFolios(list) {
  const sorted = [...new Set(list)]
    .filter((f) => padFolio(f))
    .map((f) => padFolio(f))
    .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  localStorage.setItem(FOLIOS_KEY, JSON.stringify(sorted));
  return sorted;
}

function addActiveFolio(raw) {
  const folio = padFolio(raw);
  if (!folio) return { ok: false, error: 'Folio inválido' };

  const list = getActiveFolios();
  if (list.includes(folio)) return { ok: false, error: 'El folio ya está activo' };

  return { ok: true, list: saveActiveFolios([...list, folio]) };
}

function removeActiveFolio(folio) {
  const normalized = padFolio(folio);
  const list = getActiveFolios().filter((f) => f !== normalized);
  return saveActiveFolios(list);
}

function setActiveFoliosPreset(preset) {
  const fn = FOLIO_PRESETS[preset];
  if (!fn) return [];
  return saveActiveFolios(fn());
}

function syncActiveFoliosFromParticipants() {
  return saveActiveFolios(getParticipantFolios());
}

function isSandboxFolio(folio) {
  const n = parseInt(folio, 10);
  return n >= 100 && n <= 200;
}

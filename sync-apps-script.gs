/**
 * Respaldo en Google Drive para la app "GRE y TOEFL · Práctica diaria".
 * Guarda tu progreso en un archivo JSON de tu propio Drive.
 * Solo responde si la app le manda tu clave secreta (propiedad SYNC_KEY).
 */
const FILE_NAME = 'practica-gre-toefl-progreso.json';
const BACKUP_NAME = 'practica-gre-toefl-progreso-dia-anterior.json';
const WEEKLY_PREFIX = 'practica-gre-toefl-';
const WEEKLY_KEEP = 12; // semanas que se conservan

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return reply_({ok: false, error: 'bad_request'}); }
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty('SYNC_KEY');
  if (!secret) return reply_({ok: false, error: 'no_key_set'});
  if (!req || req.key !== secret) return reply_({ok: false, error: 'bad_key'});

  if (req.action === 'get') {
    const file = getFile_('FILE_ID', FILE_NAME, false);
    return reply_({ok: true, data: file ? read_(file) : null});
  }

  if (req.action === 'put') {
    if (!req.data || typeof req.data !== 'object') return reply_({ok: false, error: 'bad_request'});
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const file = getFile_('FILE_ID', FILE_NAME, true);
      const current = read_(file);
      const curAt = current && current.savedAt ? current.savedAt : 0;
      // Si Drive cambió desde la última vez que esta compu sincronizó, avisa en vez de sobrescribir.
      if (!req.force && curAt && curAt !== (req.base || 0) && curAt !== req.savedAt) {
        return reply_({ok: false, conflict: true, remoteSavedAt: curAt});
      }
      // Una vez al día guarda la versión anterior en un segundo archivo, por si acaso.
      const day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
      if (current && props.getProperty('BACKUP_DAY') !== day) {
        getFile_('BACKUP_ID', BACKUP_NAME, true).setContent(JSON.stringify(current));
        props.setProperty('BACKUP_DAY', day);
      }
      file.setContent(JSON.stringify(req.data));
      // Una vez por semana guarda una copia con nombre de la semana, junto al archivo de progreso.
      try { weeklyCopy_(file, req.data); } catch (err) {}
      return reply_({ok: true, savedAt: req.data.savedAt || 0});
    } finally {
      lock.releaseLock();
    }
  }
  return reply_({ok: false, error: 'bad_request'});
}

function doGet() {
  return reply_({ok: true, app: 'practica-sync'});
}

// Copia semanal: practica-gre-toefl-AAAA-semanaNN.json en la misma carpeta que el progreso.
// Se guarda en la primera sincronización de cada semana (lunes a domingo) y deja solo las últimas WEEKLY_KEEP.
function weeklyCopy_(file, data) {
  const props = PropertiesService.getScriptProperties();
  const tag = isoWeekTag_(new Date());
  if (props.getProperty('WEEKLY_TAG') === tag) return;
  const parents = file.getParents();
  const folder = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  const name = WEEKLY_PREFIX + tag + '.json';
  const same = folder.getFilesByName(name);
  if (same.hasNext()) same.next().setContent(JSON.stringify(data));
  else folder.createFile(name, JSON.stringify(data), MimeType.PLAIN_TEXT);
  props.setProperty('WEEKLY_TAG', tag);
  const re = new RegExp('^' + WEEKLY_PREFIX + '\\d{4}-semana\\d{2}\\.json$');
  const copies = [];
  const it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (re.test(f.getName())) copies.push(f); }
  copies.sort((a, b) => b.getName().localeCompare(a.getName()));
  copies.slice(WEEKLY_KEEP).forEach(f => f.setTrashed(true));
}

// Semana ISO en la zona horaria del script, por ejemplo 2026-semana51.
function isoWeekTag_(date) {
  const tz = Session.getScriptTimeZone();
  const p = Utilities.formatDate(date, tz, 'yyyy-MM-dd').split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow);
  const y = d.getUTCFullYear();
  const week = Math.ceil(((d - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return y + '-semana' + (week < 10 ? '0' : '') + week;
}

function getFile_(prop, name, create) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(prop);
  if (id) {
    try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  if (!create) return null;
  const f = DriveApp.createFile(name, 'null', MimeType.PLAIN_TEXT);
  props.setProperty(prop, f.getId());
  return f;
}

function read_(file) {
  try {
    const d = JSON.parse(file.getBlob().getDataAsString() || 'null');
    return d && typeof d === 'object' && d.version ? d : null;
  } catch (err) {
    return null;
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * InviteMint – Wedding invitation backend (Google Apps Script)
 * ------------------------------------------------------------
 * One script for ALL customers:
 *   • Stores every customer's invitation details in a master Google Sheet
 *   • Creates a separate RSVP & Wishes Google Sheet for each customer and shares it with them
 *   • Receives RSVPs and wishes from the invitation websites
 *   • Stores customer photos in Google Drive
 *
 * පළමු වතාවට:
 *   1. පහළ ADMIN_PASSWORD එක වෙනස් කරන්න
 *   2. උඩ function dropdown එකෙන් "setup" තෝරලා ▶ Run කරන්න (permissions allow කරන්න)
 *   3. Deploy > New deployment > Web app  (Execute as: Me, Who has access: Anyone)
 */

// ====== SETTINGS ======
const ADMIN_PASSWORD = 'change-this-password';   // ← admin panel එකට log වෙන password එක
const SHARE_AS = 'viewer';                        // customer ට sheet එක share වෙන විදිය: 'viewer' හෝ 'editor'
// ======================

const PROPS = PropertiesService.getScriptProperties();
const CACHE = CacheService.getScriptCache();
const HEADERS = ['Slug', 'Couple', 'Wedding Date', 'Template', 'Status', 'Customer Email', 'Sheet URL', 'Sheet ID', 'Created', 'Updated', 'Config JSON'];
const COL = { slug: 0, couple: 1, date: 2, template: 3, status: 4, email: 5, sheetUrl: 6, sheetId: 7, created: 8, updated: 9, config: 10 };
const RESERVED = ['admin', 'demo', 'preview', 'api', 'assets', 'templates', 'music', 'links'];

// ---------------------------------------------------------------------------
// One-time setup (run from the editor)
// ---------------------------------------------------------------------------
function setup() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), 'InviteMint');
  PROPS.setProperty('ROOT_FOLDER_ID', root.getId());
  PROPS.setProperty('SHEETS_FOLDER_ID', getOrCreateFolder_(root, 'Customer Sheets').getId());
  PROPS.setProperty('PHOTOS_FOLDER_ID', getOrCreateFolder_(root, 'Photos').getId());

  let masterId = PROPS.getProperty('MASTER_SHEET_ID');
  if (!masterId) {
    const ss = SpreadsheetApp.create('InviteMint – Customers (Master)');
    const sheet = ss.getSheets()[0];
    sheet.setName('Customers');
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#f3f3f3');
    sheet.setFrozenRows(1);
    masterId = ss.getId();
    PROPS.setProperty('MASTER_SHEET_ID', masterId);
    DriveApp.getFileById(masterId).moveTo(root);
  }
  Logger.log('✅ Setup complete');
  Logger.log('Master sheet: ' + SpreadsheetApp.openById(masterId).getUrl());
  Logger.log('Drive folder: ' + root.getUrl());
}

// ---------------------------------------------------------------------------
// HTTP entry points
// ---------------------------------------------------------------------------
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    switch (p.action) {
      case 'config': return json_({ ok: true, config: getPublicConfig_(p.slug) });
      case 'wishes': return json_({ ok: true, wishes: getWishes_(p.slug) });
      default: return json_({ ok: true, message: 'InviteMint API is running' });
    }
  } catch (err) {
    return json_({ ok: false, error: errMsg_(err) });
  }
}

function doPost(e) {
  try {
    const body = parseBody_(e);
    const action = String(body.action || '');

    if (action === 'rsvp') return json_(withLock_(() => addRsvp_(body)));
    if (action === 'wish') return json_(withLock_(() => addWish_(body)));

    if (action.indexOf('admin.') === 0) {
      if (String(body.password || '') !== ADMIN_PASSWORD) return json_({ ok: false, error: 'Wrong password' });
      switch (action) {
        case 'admin.list': return json_({ ok: true, customers: listCustomers_() });
        case 'admin.get': return json_(Object.assign({ ok: true }, getCustomerForAdmin_(body.slug)));
        case 'admin.save': return json_(withLock_(() => saveCustomer_(body)));
        case 'admin.upload': return json_({ ok: true, url: uploadPhoto_(body) });
      }
    }
    return json_({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return json_({ ok: false, error: errMsg_(err) });
  }
}

// ---------------------------------------------------------------------------
// Guests
// ---------------------------------------------------------------------------
function getPublicConfig_(slug) {
  slug = normSlug_(slug);
  const cached = CACHE.get('cfg_' + slug);
  if (cached) return JSON.parse(cached);
  const found = findCustomer_(slug);
  if (!found) throw new Error('Invitation not found');
  const config = JSON.parse(found.row[COL.config] || '{}');
  config.slug = slug;
  config.status = found.row[COL.status] || config.status || 'active';
  CACHE.put('cfg_' + slug, JSON.stringify(config), 21600); // 6 hours
  return config;
}

function addRsvp_(b) {
  const sheet = customerTab_(b.slug, 'RSVP');
  const attending = String(b.attendance) === 'No' ? 'No' : 'Yes';
  sheet.appendRow([
    new Date(),
    clean_(b.name, 150),
    attending,
    attending === 'Yes' ? Math.max(1, Math.min(50, Number(b.guests) || 1)) : 0,
    clean_(b.dietary, 500),
  ]);
  return { ok: true };
}

function addWish_(b) {
  const sheet = customerTab_(b.slug, 'Wishes');
  sheet.appendRow([new Date(), clean_(b.name, 150), clean_(b.message, 1000), 'Yes']);
  CACHE.remove('wishes_' + normSlug_(b.slug));
  return { ok: true };
}

/** Wishes shown on the website. Change "Show" to "No" in the sheet to hide one. */
function getWishes_(slug) {
  slug = normSlug_(slug);
  const cached = CACHE.get('wishes_' + slug);
  if (cached) return JSON.parse(cached);
  const sheet = customerTab_(slug, 'Wishes');
  const last = sheet.getLastRow();
  let wishes = [];
  if (last > 1) {
    const start = Math.max(2, last - 199);
    wishes = sheet.getRange(start, 1, last - start + 1, 4).getValues()
      .filter((r) => r[1] && r[2] && String(r[3]).toLowerCase() !== 'no')
      .map((r) => ({ name: String(r[1]), message: String(r[2]), time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]) }))
      .reverse();
  }
  CACHE.put('wishes_' + slug, JSON.stringify(wishes), 60);
  return wishes;
}

function customerTab_(slug, tabName) {
  const found = findCustomer_(normSlug_(slug));
  if (!found) throw new Error('Invitation not found');
  if (String(found.row[COL.status]) === 'disabled') throw new Error('Invitation is not active');
  const sheetId = found.row[COL.sheetId];
  if (!sheetId) throw new Error('RSVP sheet missing for this invitation');
  const ss = SpreadsheetApp.openById(sheetId);
  return ss.getSheetByName(tabName) || ss.insertSheet(tabName);
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------
function listCustomers_() {
  const values = master_().getDataRange().getValues().slice(1);
  return values.filter((r) => r[COL.slug]).map((r) => ({
    slug: String(r[COL.slug]),
    couple: String(r[COL.couple]),
    dateTime: String(r[COL.date]),
    template: String(r[COL.template]),
    status: String(r[COL.status]),
    customerEmail: String(r[COL.email]),
    sheetUrl: String(r[COL.sheetUrl]),
    updatedAt: r[COL.updated] instanceof Date ? r[COL.updated].toISOString() : String(r[COL.updated]),
  })).reverse();
}

function getCustomerForAdmin_(slug) {
  const found = findCustomer_(normSlug_(slug));
  if (!found) throw new Error('Invitation not found');
  const r = found.row;
  return {
    config: JSON.parse(r[COL.config] || '{}'),
    private: {
      customerEmail: String(r[COL.email]),
      sheetUrl: String(r[COL.sheetUrl]),
      createdAt: String(r[COL.created]),
      updatedAt: String(r[COL.updated]),
    },
  };
}

function saveCustomer_(b) {
  const config = b.config || {};
  const slug = normSlug_(config.slug);
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(slug)) throw new Error('Link name can only have a-z, 0-9 and "-" (at least 2 characters)');
  if (RESERVED.indexOf(slug) !== -1) throw new Error('"' + slug + '" is reserved. Please choose another link name.');
  config.slug = slug;

  const original = b.originalSlug ? normSlug_(b.originalSlug) : slug;
  const sheet = master_();
  let found = b.isNew ? null : findCustomer_(original);
  if (!b.isNew && !found) throw new Error('Customer "' + original + '" not found');
  if ((b.isNew || slug !== original) && findCustomer_(slug)) {
    throw new Error('Link name "' + slug + '" is already used by another customer');
  }

  const now = new Date();
  const couple = [config.bride && config.bride.name, config.groom && config.groom.name].filter(Boolean).join(' & ');
  const email = String(b.customerEmail || '').trim();
  let warning = '';

  // Each customer gets their own RSVP & Wishes spreadsheet
  let sheetId = found ? String(found.row[COL.sheetId] || '') : '';
  let sheetUrl = found ? String(found.row[COL.sheetUrl] || '') : '';
  if (!sheetId) {
    const created = createCustomerSheet_(couple || slug);
    sheetId = created.id;
    sheetUrl = created.url;
  }

  // Share with the customer (only when the email is new)
  const previousEmail = found ? String(found.row[COL.email] || '') : '';
  if (email && email.toLowerCase() !== previousEmail.toLowerCase()) {
    try {
      const file = DriveApp.getFileById(sheetId);
      if (SHARE_AS === 'editor') file.addEditor(email); else file.addViewer(email);
    } catch (err) {
      warning = 'Saved, but could not share the sheet with ' + email + ': ' + errMsg_(err);
    }
  }

  const row = [];
  row[COL.slug] = slug;
  row[COL.couple] = couple;
  row[COL.date] = String(config.dateTime || '');
  row[COL.template] = String(config.template || '');
  row[COL.status] = config.status === 'disabled' ? 'disabled' : 'active';
  row[COL.email] = email;
  row[COL.sheetUrl] = sheetUrl;
  row[COL.sheetId] = sheetId;
  row[COL.created] = found ? found.row[COL.created] : now;
  row[COL.updated] = now;
  row[COL.config] = JSON.stringify(config);

  // Text format for everything except the two date columns, so Sheets never changes the slug or wedding date
  const rowIndex = found ? found.index : sheet.getLastRow() + 1;
  const formats = HEADERS.map((_, i) => (i === COL.created || i === COL.updated) ? 'yyyy-mm-dd hh:mm' : '@');
  sheet.getRange(rowIndex, 1, 1, HEADERS.length).setNumberFormats([formats]).setValues([row]);

  CACHE.remove('cfg_' + slug);
  CACHE.remove('cfg_' + original);
  return { ok: true, slug: slug, sheetUrl: sheetUrl, warning: warning };
}

function createCustomerSheet_(couple) {
  const ss = SpreadsheetApp.create(couple + ' – RSVP & Wishes');

  const rsvp = ss.getSheets()[0];
  rsvp.setName('RSVP');
  rsvp.appendRow(['Timestamp', 'Name', 'Attending', 'Guests', 'Dietary Notes']);
  styleHeader_(rsvp, 5);
  rsvp.setColumnWidth(2, 220);
  rsvp.setColumnWidth(5, 300);

  const wishes = ss.insertSheet('Wishes');
  wishes.appendRow(['Timestamp', 'Name', 'Message', 'Show']);
  styleHeader_(wishes, 4);
  wishes.setColumnWidth(2, 200);
  wishes.setColumnWidth(3, 450);
  wishes.getRange('D1').setNote('Change to "No" to hide a wish from the website');

  const summary = ss.insertSheet('Summary');
  summary.getRange('A1:B6').setValues([
    ['Summary', ''],
    ['Total responses', '=COUNTA(RSVP!B2:B)'],
    ['Attending', '=COUNTIF(RSVP!C2:C,"Yes")'],
    ['Not attending', '=COUNTIF(RSVP!C2:C,"No")'],
    ['Total guests coming', '=SUMIF(RSVP!C2:C,"Yes",RSVP!D2:D)'],
    ['Wishes received', '=COUNTA(Wishes!B2:B)'],
  ]);
  summary.getRange('A1').setFontWeight('bold').setFontSize(14);
  summary.getRange('A2:A6').setFontWeight('bold');
  summary.setColumnWidth(1, 200);

  const file = DriveApp.getFileById(ss.getId());
  const folderId = PROPS.getProperty('SHEETS_FOLDER_ID');
  if (folderId) file.moveTo(DriveApp.getFolderById(folderId));
  return { id: ss.getId(), url: ss.getUrl() };
}

function uploadPhoto_(b) {
  const slug = normSlug_(b.slug) || 'unsorted';
  const mime = String(b.mimeType || 'image/jpeg');
  if (mime.indexOf('image/') !== 0) throw new Error('Only images can be uploaded');
  const bytes = Utilities.base64Decode(String(b.base64 || ''));
  if (!bytes.length) throw new Error('Empty file');
  const name = String(b.name || 'photo.jpg').replace(/[^\w.\- ]/g, '_');
  const photosRoot = DriveApp.getFolderById(PROPS.getProperty('PHOTOS_FOLDER_ID'));
  const folder = getOrCreateFolder_(photosRoot, slug);
  const file = folder.createFile(Utilities.newBlob(bytes, mime, name));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + file.getId() + '=w2000';
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function master_() {
  const id = PROPS.getProperty('MASTER_SHEET_ID');
  if (!id) throw new Error('Run setup() in the Apps Script editor first');
  return SpreadsheetApp.openById(id).getSheetByName('Customers');
}

function findCustomer_(slug) {
  if (!slug) return null;
  const values = master_().getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][COL.slug]).toLowerCase() === slug) return { index: i + 1, row: values[i] };
  }
  return null;
}

function normSlug_(s) {
  return String(s || '').trim().toLowerCase();
}

/** Stops guest text being treated as a spreadsheet formula, and limits length */
function clean_(value, max) {
  let s = String(value == null ? '' : value).slice(0, max || 500);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function styleHeader_(sheet, cols) {
  sheet.getRange(1, 1, 1, cols).setFontWeight('bold').setBackground('#f3f3f3');
  sheet.setFrozenRows(1);
}

function getOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function parseBody_(e) {
  const contents = e && e.postData && e.postData.contents;
  if (contents) {
    try { return JSON.parse(contents); } catch (_) { /* fall through */ }
  }
  return (e && e.parameter) || {};
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function errMsg_(err) {
  return String(err && err.message ? err.message : err);
}

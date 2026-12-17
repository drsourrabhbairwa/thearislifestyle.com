/**
 * ari's Lifestyle billing — Google Sheet backend.
 *
 * How to use (one time):
 * 1. Open the Google Sheet, then Extensions > Apps Script. Paste this whole file into Code.gs.
 * 2. Choose the function "setup" at the top and press Run. Allow the permissions.
 *    The log at the bottom shows your SHOP KEY. Keep it private.
 * 3. Deploy > New deployment > type "Web app".
 *    Execute as: Me. Who has access: Anyone. Press Deploy and copy the Web app URL.
 * 4. Open the billing page, paste the URL and the shop key once on each phone or computer.
 */

const SHEETS = {
  Products: ['id', 'name', 'stock', 'cost', 'low', 'mrp', 'order'],
  Invoices: ['no', 'date', 'ts', 'cust', 'phone', 'pay', 'sub', 'disc', 'taxable', 'rate', 'gst', 'total', 'profit', 'status', 'items', 'shop'],
  Settings: ['key', 'value']
};

const START_PRODUCTS = [
  ['p01', 'Leopard Box Bag (with compartment)', 4, 650, 1300, 1500, 1],
  ['p02', 'Leopard Box Bag (without compartment)', 6, 625, 1300, 1500, 2],
  ['p03', 'Kleim Box Bag', 6, 700, 1500, 1800, 3],
  ['p04', 'Mix Throw Box Bag', 40, 380, 800, 1000, 4],
  ['p05', 'H&M Tote Bag', 10, 440, 1100, 1500, 5],
  ['p06', 'Leopard Wallet', 2, 110, 220, 250, 6],
  ['p07', 'Leopard Pouch', 5, 150, 300, 400, 7],
  ['p08', 'Canvas Duffle', 2, 360, 800, 1000, 8],
  ['p09', 'Canvas Pouch', 2, 110, 250, 300, 9],
  ['p10', 'Laptop Bag', 5, 220, 450, 550, 10],
  ['p11', 'Throw Duffle Bag', 5, 600, 1300, 1600, 11],
  ['p12', 'Throw Wallet', 12, 65, 200, 250, 12],
  ['p13', 'Throw Pouch', 7, 100, 250, 300, 13],
  ['p14', 'The Kit', 7, 130, 300, 350, 14]
];

const START_SHOP = {
  name: "ari's Lifestyle", addr: '', phone: '+91 9461154970', email: 'thearislifestyle@gmail.com',
  web: 'thearislifestyle.com', insta: 'thearislifestyle', gstin: '', prefix: 'INV-',
  invest: '41770', gstOn: 'false', gstRate: '5',
  foot: 'Goods once sold will not be taken back.',
  thanks: 'Thank you for choosing us. Every piece here is picked with love, and we hope yours brings a little extra joy to your everyday. Come back soon, something beautiful will be waiting for you.'
};

/* ---------- one-time setup ---------- */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const head = SHEETS[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (name !== 'Products') sh.getRange(1, 1, sh.getMaxRows(), head.length).setNumberFormat('@');
  });
  const p = ss.getSheetByName('Products');
  if (p.getLastRow() < 2) p.getRange(2, 1, START_PRODUCTS.length, 7).setValues(START_PRODUCTS);
  const s = ss.getSheetByName('Settings');
  if (s.getLastRow() < 2) {
    const rows = Object.keys(START_SHOP).map(function (k) { return [k, START_SHOP[k]]; });
    s.getRange(2, 1, rows.length, 2).setValues(rows);
  }
  const first = ss.getSheetByName('Sheet1');
  if (first && ss.getSheets().length > 1 && first.getLastRow() === 0) ss.deleteSheet(first);

  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('SHOP_KEY');
  if (!key) {
    key = String(Math.floor(100000 + Math.random() * 900000));
    props.setProperty('SHOP_KEY', key);
  }
  Logger.log('Setup done. Your SHOP KEY is: ' + key);
}

/** Run this only if you want a new shop key (for example, if a staff member leaves). */
function newShopKey() {
  const key = String(Math.floor(100000 + Math.random() * 900000));
  PropertiesService.getScriptProperties().setProperty('SHOP_KEY', key);
  Logger.log('New SHOP KEY is: ' + key + '. Enter it again on every device.');
}

/* ---------- web app ---------- */
function doGet(e) {
  return handle_(e && e.parameter ? e.parameter : {});
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out_({ ok: false, error: 'Bad request' }); }
  return handle_(body);
}

function handle_(b) {
  const key = PropertiesService.getScriptProperties().getProperty('SHOP_KEY');
  if (!key || String(b.key || '') !== key) return out_({ ok: false, error: 'wrong_key' });
  const action = b.action || 'all';
  if (action === 'all') return out_({ ok: true, data: readAll_() });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out_({ ok: false, error: 'busy' });
  try {
    let result = null;
    if (action === 'saveBill') result = saveBill_(b.bill);
    else if (action === 'cancelBill') result = cancelBill_(String(b.no));
    else if (action === 'deleteBill') result = deleteBill_(String(b.no));
    else if (action === 'deleteAllBills') result = deleteAllBills_();
    else if (action === 'saveProduct') result = saveProduct_(b.product);
    else if (action === 'deleteProduct') result = deleteProduct_(String(b.id));
    else if (action === 'saveShop') result = saveShop_(b.shop);
    else return out_({ ok: false, error: 'Unknown action' });
    if (result && result.error) return out_({ ok: false, error: result.error, data: readAll_() });
    SpreadsheetApp.flush();
    return out_({ ok: true, result: result, data: readAll_() });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- reading ---------- */
function sheet_(name) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); }

function rows_(name) {
  const sh = sheet_(name);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const head = SHEETS[name];
  return sh.getRange(2, 1, last - 1, head.length).getValues().map(function (r, i) {
    const o = { _row: i + 2 };
    head.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}

function readAll_() {
  const num = function (v) { const n = Number(v); return isFinite(n) ? n : 0; };
  const products = rows_('Products').filter(function (p) { return p.id !== ''; }).map(function (p) {
    return { id: String(p.id), name: String(p.name), stock: num(p.stock), cost: num(p.cost), low: num(p.low), mrp: num(p.mrp), order: num(p.order) };
  });
  const invoices = rows_('Invoices').filter(function (v) { return v.no !== ''; }).map(function (v) {
    let items = [], shop = null;
    try { items = JSON.parse(v.items || '[]'); } catch (e) {}
    try { shop = v.shop ? JSON.parse(v.shop) : null; } catch (e) {}
    return {
      no: String(v.no), date: String(v.date), ts: num(v.ts), cust: String(v.cust), phone: String(v.phone), pay: String(v.pay),
      sub: num(v.sub), disc: num(v.disc), taxable: num(v.taxable), rate: num(v.rate), gst: num(v.gst), total: num(v.total),
      profit: num(v.profit), status: String(v.status || 'Paid'), items: items, shop: shop
    };
  });
  const shop = {};
  rows_('Settings').forEach(function (r) { if (r.key !== '') shop[String(r.key)] = String(r.value); });
  return { products: products, invoices: invoices, shop: shop, at: Date.now() };
}

/* ---------- writing ---------- */
function saveBill_(bill) {
  if (!bill || !bill.items || !bill.items.length) return { error: 'The bill has no items.' };
  const prods = rows_('Products');
  const byId = {};
  prods.forEach(function (p) { byId[String(p.id)] = p; });
  for (let i = 0; i < bill.items.length; i++) {
    const it = bill.items[i], p = byId[String(it.id)];
    if (!p) return { error: it.name + ' is no longer in the product list.' };
    if (Number(p.stock) < Number(it.qty)) return { error: 'Only ' + p.stock + ' of ' + p.name + ' left in stock.' };
  }
  const shop = {};
  rows_('Settings').forEach(function (r) { shop[String(r.key)] = String(r.value); });
  const prefix = shop.prefix || 'INV-';
  let max = 0;
  rows_('Invoices').forEach(function (v) {
    const k = parseInt(String(v.no).replace(/\D/g, ''), 10);
    if (k > max) max = k;
  });
  const n = String(max + 1);
  const no = prefix + (n.length < 4 ? ('0000' + n).slice(-4) : n);

  const ps = sheet_('Products');
  bill.items.forEach(function (it) {
    const p = byId[String(it.id)];
    ps.getRange(p._row, 3).setValue(Number(p.stock) - Number(it.qty));
  });
  const row = [no, bill.date, String(bill.ts), bill.cust || '', bill.phone || '', bill.pay || 'Cash',
    bill.sub, bill.disc, bill.taxable, bill.rate, bill.gst, bill.total, bill.profit, 'Paid',
    JSON.stringify(bill.items), JSON.stringify(shop)].map(String);
  const inv = sheet_('Invoices');
  inv.getRange(inv.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  return { no: no };
}

function cancelBill_(no) {
  const v = rows_('Invoices').filter(function (r) { return String(r.no) === no; })[0];
  if (!v) return { error: 'Bill ' + no + ' was not found.' };
  if (String(v.status) === 'Cancelled') return { no: no };
  let items = [];
  try { items = JSON.parse(v.items || '[]'); } catch (e) {}
  const prods = rows_('Products'), ps = sheet_('Products');
  items.forEach(function (it) {
    const p = prods.filter(function (x) { return String(x.id) === String(it.id); })[0];
    if (p) { ps.getRange(p._row, 3).setValue(Number(p.stock) + Number(it.qty)); p.stock = Number(p.stock) + Number(it.qty); }
  });
  sheet_('Invoices').getRange(v._row, SHEETS.Invoices.indexOf('status') + 1).setValue('Cancelled');
  return { no: no };
}

/** Delete a bill for ever. If it was not cancelled, its items go back into stock first. */
function deleteBill_(no) {
  const v = rows_('Invoices').filter(function (r) { return String(r.no) === no; })[0];
  if (!v) return { no: no };
  if (String(v.status) !== 'Cancelled') restock_(v);
  sheet_('Invoices').deleteRow(v._row);
  return { no: no };
}

/** Delete every bill (for clearing demo bills). Items of bills that were not cancelled go back into stock. */
function deleteAllBills_() {
  const list = rows_('Invoices');
  list.forEach(function (v) { if (String(v.status) !== 'Cancelled') restock_(v); });
  const sh = sheet_('Invoices');
  if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
  return { deleted: list.length };
}

function restock_(v) {
  let items = [];
  try { items = JSON.parse(v.items || '[]'); } catch (e) {}
  const prods = rows_('Products'), ps = sheet_('Products');
  items.forEach(function (it) {
    const p = prods.filter(function (x) { return String(x.id) === String(it.id); })[0];
    if (p) { p.stock = Number(p.stock) + Number(it.qty); ps.getRange(p._row, 3).setValue(p.stock); }
  });
}

function saveProduct_(p) {
  if (!p || !p.id) return { error: 'Product has no id.' };
  const row = [String(p.id), String(p.name || 'New product'), Number(p.stock) || 0, Number(p.cost) || 0, Number(p.low) || 0, Number(p.mrp) || 0, Number(p.order) || 0];
  const ex = rows_('Products').filter(function (x) { return String(x.id) === String(p.id); })[0];
  const sh = sheet_('Products');
  if (ex) sh.getRange(ex._row, 1, 1, 7).setValues([row]);
  else sh.appendRow(row);
  return { id: p.id };
}

function deleteProduct_(id) {
  const ex = rows_('Products').filter(function (x) { return String(x.id) === id; })[0];
  if (ex) sheet_('Products').deleteRow(ex._row);
  return { id: id };
}

function saveShop_(shop) {
  if (!shop) return { error: 'No shop details.' };
  const sh = sheet_('Settings');
  const rows = rows_('Settings');
  Object.keys(shop).forEach(function (k) {
    const val = String(shop[k] === undefined || shop[k] === null ? '' : shop[k]);
    const ex = rows.filter(function (r) { return String(r.key) === k; })[0];
    if (ex) sh.getRange(ex._row, 2).setValue(val);
    else { sh.appendRow([k, val]); rows.push({ key: k, _row: sh.getLastRow() }); }
  });
  return { ok: true };
}

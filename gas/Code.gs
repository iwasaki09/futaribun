/**
 * ふたりぶん — 2人の交際費アプリ（データ側：Google Apps Script）
 * 画面は GitHub Pages、ここは JSON API だけ。
 * 公開設定：実行ユーザー＝自分 / アクセス＝全員
 * 認証：招待リンクで登録した端末トークン（こうへい・まあり各1台＋ウィジェット）
 */

const PEOPLE = { k: 'こうへい', m: 'まあり' };
const DEFAULT_BUDGET = 20000;
const DEFAULT_CATEGORIES = ['食べ物', '飲み物', 'カフェ', '外食', '交通', '日用品', 'その他'];
const TZ = 'Asia/Tokyo';
const INVITE_TTL_SEC = 3 * 24 * 3600; // 招待は3日間有効（スクリプトのプロパティに期限つきで置く）

const SHEETS = {
  entries: ['id', 'created_at', 'date', 'store', 'total', 'input_by', 'payer', 'memo', 'deleted', 'updated_at'],
  items: ['entry_id', 'idx', 'name', 'category', 'amount', 'who'],
  budgets: ['from_month', 'k', 'm'],
  categories: ['order', 'name'],
  devices: ['token', 'person', 'created_at', 'label', 'revoked'],
  topups: ['id', 'created_at', 'month', 'person', 'amount', 'by', 'deleted'],
  settings: ['key', 'value']
};

/* ========== 入口 ========== */

function doGet() {
  return json_({ ok: true, app: 'futaribun' });
}

/** すべての操作は POST {api, token, ...} */
function doPost(e) {
  MEMO = {};
  let b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return json_({ ok: false, error: 'bad_json' }); }
  try {
    return json_({ ok: true, data: route_(b) });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function route_(b) {
  switch (b.api) {
    case 'redeem': return redeemInvite_(b.code, b.label);
    case 'shortcode': return createShortCode_(auth_(b.token));
    case 'redeemShort': return redeemShort_(b.code);
    case 'me': return { person: auth_(b.token), people: PEOPLE };
    case 'summary': auth_(b.token); return getSummary_(b.month);
    case 'month': auth_(b.token); return getMonthCached_(b.month);
    case 'entry': auth_(b.token); return getEntry_(b.id);
    case 'save': return bumped_(saveEntry_(auth_(b.token), b.entry));
    case 'delete': auth_(b.token); return bumped_(deleteEntry_(b.id));
    case 'read': auth_(b.token); return readReceipt_(b.image, b.mime);
    case 'draft': auth_(b.token); return getDraft_(b.id);
    case 'putDraft': auth_(b.token); return putDraft_(b.draft);
    case 'settings': auth_(b.token); return getSettings_();
    case 'budget': auth_(b.token); return bumped_(saveBudget_(b.k, b.m));
    case 'categories': auth_(b.token); return bumped_(saveCategories_(b.names));
    case 'payerTracking': auth_(b.token); return bumped_(setPayerTracking_(b.on));
    case 'invite': return createInvite_(auth_(b.token), b.person, b.label);
    case 'share': auth_(b.token); return getShareText_(b.month);
    case 'topup': return bumped_(addTopup_(auth_(b.token), b.person, b.amount, b.month));
    case 'topupDelete': auth_(b.token); return bumped_(deleteTopup_(b.id));
    default: throw new Error('unknown_api');
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ========== シート ========== */

// 1回の呼び出しの中では、スプレッドシートを開くのも各シートを読むのも1回だけにする（速さのため）
let MEMO = {};

function ss_() {
  if (MEMO.ss) return MEMO.ss;
  MEMO.ss = openSs_();
  return MEMO.ss;
}

function openSs_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  const ss = active || SpreadsheetApp.create('ふたりぶん データ');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function sheet_(name) {
  MEMO.sh = MEMO.sh || {};
  if (MEMO.sh[name]) return MEMO.sh[name];
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange('A:Z').setNumberFormat('@');
    sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (name === 'categories') {
      sh.getRange(2, 1, DEFAULT_CATEGORIES.length, 2).setValues(DEFAULT_CATEGORIES.map((c, i) => [String(i + 1), c]));
    }
    if (name === 'budgets') sh.appendRow(['2000-01', String(DEFAULT_BUDGET), String(DEFAULT_BUDGET)]);
  }
  MEMO.sh[name] = sh;
  return sh;
}

function rows_(name) {
  MEMO.rows = MEMO.rows || {};
  if (MEMO.rows[name]) return MEMO.rows[name];
  const values = sheet_(name).getDataRange().getValues();
  const head = values.shift();
  MEMO.rows[name] = values.map((r, i) => {
    const o = { _row: i + 2 };
    head.forEach((h, j) => { o[h] = r[j]; });
    return o;
  });
  return MEMO.rows[name];
}

/** 書き込んだシートは、次に読むときに読み直す */
function dirty_(name) { if (MEMO.rows) delete MEMO.rows[name]; }

/** 初回セットアップ：エディタから1回実行 */
function setup() {
  Object.keys(SHEETS).forEach(sheet_);
  const ss = ss_();
  ['シート1', 'Sheet1'].forEach(n => { const s = ss.getSheetByName(n); if (s && ss.getSheets().length > 1) ss.deleteSheet(s); });
  return 'ok';
}

/** こうへいの最初の登録用：エディタから実行すると招待コードがログに出る */
function makeFirstInvite() {
  const t = newInvite_('k', 'phone');
  Logger.log('INVITE_CODE=' + t.code + ' SHORT=' + t.short);
  return t.code;
}

/* ========== 認証（招待リンク＋端末トークン） ========== */

function auth_(token) {
  if (!token) throw new Error('not_registered');
  const cache = CacheService.getScriptCache();
  const hit = cache.get('tok_' + token);
  if (hit) return hit;
  const d = rows_('devices').find(r => r.token === token && String(r.revoked) !== 'true');
  if (!d) throw new Error('not_registered');
  cache.put('tok_' + token, String(d.person), 21600);
  return String(d.person);
}

/* 招待・コードは期限つきでスクリプトのプロパティに置く（CacheServiceは6時間までなので） */
function ticketPut_(key, obj, sec) {
  const props = PropertiesService.getScriptProperties();
  // 期限切れのものを掃除
  const all = props.getProperties(); const now = Date.now();
  Object.keys(all).forEach(k => {
    if (/^(inv_|sc_)/.test(k)) { try { if (JSON.parse(all[k]).exp < now) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); } }
  });
  obj.exp = now + sec * 1000;
  props.setProperty(key, JSON.stringify(obj));
}
function ticketGet_(key) {
  const raw = PropertiesService.getScriptProperties().getProperty(key);
  if (!raw) return null;
  const o = JSON.parse(raw);
  if (o.exp < Date.now()) { PropertiesService.getScriptProperties().deleteProperty(key); return null; }
  return o;
}
function ticketDel_(key) { if (key) PropertiesService.getScriptProperties().deleteProperty(key); }
function newShort_() {
  for (let i = 0; i < 30; i++) {
    const c = ('000000' + Math.floor(Math.random() * 1000000)).slice(-6);
    if (!ticketGet_('sc_' + c)) return c;
  }
  throw new Error('busy');
}

/** 招待：リンク用の長いコードと、ホーム画面のアプリで入れる6桁コードを1組で作る（どちらか一方を使えば両方なくなる） */
function newInvite_(person, label, sec) {
  if (!PEOPLE[person]) throw new Error('bad_person');
  sec = sec || INVITE_TTL_SEC;
  const code = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
  const short = newShort_();
  ticketPut_('inv_' + code, { person: person, label: label || 'phone', pair: 'sc_' + short }, sec);
  ticketPut_('sc_' + short, { person: person, label: label || 'phone', pair: 'inv_' + code }, sec);
  return { code: code, short: short };
}

/** 登録済み端末が招待リンクを作る（相手の招待・自分の機種変更・ウィジェット連携） */
function createInvite_(me, person, label) {
  person = person || me;
  label = label === 'widget' ? 'widget' : 'phone';
  if (label === 'widget' && person !== me) throw new Error('bad_person');
  const t = newInvite_(person, label);
  return { code: t.code, short: label === 'widget' ? '' : t.short, person: person, label: label, hours: INVITE_TTL_SEC / 3600, days: INVITE_TTL_SEC / 86400 };
}

/** iPhoneのホーム画面のアプリへ登録を移すための6桁コード（10分・1回だけ） */
function createShortCode_(me) {
  const t = newInvite_(me, 'phone', 600);
  return { code: t.short, minutes: 10 };
}

function redeemShort_(code) {
  const cache = CacheService.getScriptCache();
  // 総当たり対策：1時間で10回まちがえたら、しばらく受け付けない
  const fails = Number(cache.get('sc_fail') || 0);
  if (fails >= 10) throw new Error('too_many');
  code = String(code || '').replace(/[^0-9]/g, '');
  if (code.length !== 6 || !ticketGet_('sc_' + code)) { cache.put('sc_fail', String(fails + 1), 3600); throw new Error('bad_code'); }
  return redeemInvite_(code, 'phone', 'sc_');
}

function redeemInvite_(code, labelHint, prefix) {
  const key = (prefix || 'inv_') + String(code || '').trim();
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const inv = ticketGet_(key);
    if (!inv) throw new Error(prefix === 'sc_' ? 'bad_code' : 'bad_invite');
    const label = inv.label === 'widget' || labelHint === 'widget' ? 'widget' : 'phone';
    ticketDel_(key); ticketDel_(inv.pair);
    const sh = sheet_('devices');
    // 同じ人の同じ種類の古い端末は無効化（機種変更・再連携）
    rows_('devices').forEach(r => {
      if (r.person === inv.person && String(r.label) === label && String(r.revoked) !== 'true') {
        sh.getRange(r._row, 5).setValue('true');
        cache.remove('tok_' + r.token);
      }
    });
    const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    sh.appendRow([token, inv.person, now_(), label, 'false']);
    dirty_('devices');
    return { token: token, person: inv.person, people: PEOPLE };
  } finally { lock.releaseLock(); }
}

/* ========== 予算・カテゴリ・設定 ========== */

function getBudget_(month) {
  const list = rows_('budgets').filter(r => String(r.from_month) <= month)
    .sort((a, b) => String(a.from_month) < String(b.from_month) ? -1 : 1);
  const b = list[list.length - 1] || { k: DEFAULT_BUDGET, m: DEFAULT_BUDGET };
  return { k: Number(b.k), m: Number(b.m) };
}

function getCategories_() {
  return rows_('categories').sort((a, b) => Number(a.order) - Number(b.order)).map(r => String(r.name)).filter(Boolean);
}

function getSettings_() {
  // スマホを登録済みの人（招待ボタンを出すかどうかに使う）
  const registered = {};
  rows_('devices').forEach(r => { if (String(r.label) === 'phone' && String(r.revoked) !== 'true') registered[r.person] = true; });
  return { budget: getBudget_(thisMonth_()), categories: getCategories_(), payerTracking: setting_('payer_tracking') === 'true', people: PEOPLE, registered: registered };
}

/** 今月から反映（過去の月はそのまま） */
function saveBudget_(k, m) {
  k = Math.max(0, Math.round(Number(k) || 0)); m = Math.max(0, Math.round(Number(m) || 0));
  const month = thisMonth_();
  const sh = sheet_('budgets');
  const row = rows_('budgets').find(r => String(r.from_month) === month);
  if (row) sh.getRange(row._row, 2, 1, 2).setValues([[String(k), String(m)]]);
  else sh.appendRow([month, String(k), String(m)]);
  dirty_('budgets');
  return getBudget_(month);
}

function saveCategories_(names) {
  const clean = (names || []).map(n => String(n).trim().slice(0, 12)).filter(Boolean)
    .filter((n, i, a) => a.indexOf(n) === i).slice(0, 30);
  if (!clean.length) throw new Error('empty');
  const sh = sheet_('categories');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).clearContent();
  sh.getRange(2, 1, clean.length, 2).setValues(clean.map((c, i) => [String(i + 1), c]));
  dirty_('categories');
  return clean;
}

function setPayerTracking_(on) { setSetting_('payer_tracking', on ? 'true' : 'false'); return !!on; }

function setting_(key) { const r = rows_('settings').find(x => x.key === key); return r ? String(r.value) : null; }
function setSetting_(key, value) {
  const sh = sheet_('settings');
  const r = rows_('settings').find(x => x.key === key);
  if (r) sh.getRange(r._row, 2).setValue(value); else sh.appendRow([key, value]);
  dirty_('settings');
}

/* ========== 明細 ========== */

/** entry: {id?, date:'yyyy-MM-dd', store, memo, payer:''|'k'|'m'|'w', items:[{name,category,amount,who:'k'|'m'|'b'}]} */
function saveEntry_(person, entry) {
  if (!entry || !entry.items || !entry.items.length) throw new Error('no_items');
  const items = entry.items.map((it, i) => {
    const amount = Math.round(Number(it.amount));
    if (!isFinite(amount) || amount === 0) throw new Error('bad_amount');
    if (['k', 'm', 'b'].indexOf(it.who) < 0) throw new Error('unassigned');
    return [null, String(i + 1), String(it.name || entry.memo || entry.store || '').slice(0, 100),
      String(it.category || 'その他'), String(amount), it.who];
  });
  const total = items.reduce((s, r) => s + Number(r[4]), 0);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(entry.date || '') ? entry.date : today_();
  const payer = ['k', 'm', 'w'].indexOf(entry.payer) >= 0 ? entry.payer : '';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const esh = sheet_('entries'), ish = sheet_('items');
    let id = entry.id;
    if (id) {
      const row = rows_('entries').find(r => r.id === id);
      if (!row) throw new Error('not_found');
      esh.getRange(row._row, 3, 1, 8).setValues([[date, String(entry.store || ''), String(total), row.input_by, payer, String(entry.memo || ''), 'false', now_()]]);
      deleteItems_(id);
    } else {
      id = Utilities.getUuid();
      esh.appendRow([id, now_(), date, String(entry.store || ''), String(total), person, payer, String(entry.memo || ''), 'false', now_()]);
    }
    items.forEach(r => { r[0] = id; });
    ish.getRange(ish.getLastRow() + 1, 1, items.length, 6).setValues(items);
    dirty_('entries'); dirty_('items');
    return { id: id, total: total };
  } finally { lock.releaseLock(); }
}

function deleteItems_(id) {
  const sh = sheet_('items');
  rows_('items').filter(r => r.entry_id === id).map(r => r._row).sort((a, b) => b - a).forEach(r => sh.deleteRow(r));
  dirty_('items');
}

function deleteEntry_(id) {
  const row = rows_('entries').find(r => r.id === id);
  if (!row) throw new Error('not_found');
  sheet_('entries').getRange(row._row, 9, 1, 2).setValues([['true', now_()]]);
  dirty_('entries');
  return true;
}

function getEntry_(id) {
  const e = rows_('entries').find(r => r.id === id && String(r.deleted) !== 'true');
  if (!e) throw new Error('not_found');
  return toEntry_(e, rows_('items').filter(r => r.entry_id === id));
}

function toEntry_(e, its) {
  const items = its.sort((a, b) => Number(a.idx) - Number(b.idx)).map(r => ({
    name: String(r.name), category: String(r.category), amount: Number(r.amount), who: String(r.who)
  }));
  const s = split_(items);
  return {
    id: e.id, date: fmtDate_(e.date), store: String(e.store), memo: String(e.memo), total: Number(e.total),
    inputBy: String(e.input_by), payer: String(e.payer), createdAt: String(e.created_at), items: items, k: s.k, m: s.m
  };
}

/** 2人の分は半分ずつ、割り切れない端数はこうへい */
function split_(items) {
  let k = 0, m = 0;
  items.forEach(it => {
    if (it.who === 'k') k += it.amount;
    else if (it.who === 'm') m += it.amount;
    else { const half = Math.trunc(it.amount / 2); m += half; k += it.amount - half; }
  });
  return { k: k, m: m };
}

/* ========== 前借り・追加の入金 ========== */

/** 交際費を追加で入れる（その月の予算に足す） */
function addTopup_(by, person, amount, month) {
  if (!PEOPLE[person]) throw new Error('bad_person');
  amount = Math.round(Number(amount) || 0);
  if (amount <= 0) throw new Error('bad_amount');
  month = /^\d{4}-\d{2}$/.test(month || '') ? month : thisMonth_();
  const id = Utilities.getUuid();
  sheet_('topups').appendRow([id, now_(), month, person, String(amount), by, 'false']);
  dirty_('topups');
  return { id: id };
}

function deleteTopup_(id) {
  const r = rows_('topups').find(x => x.id === id);
  if (!r) throw new Error('not_found');
  sheet_('topups').getRange(r._row, 7).setValue('true');
  dirty_('topups');
  return true;
}

function nextMonth_(m) { const p = m.split('-').map(Number); const d = new Date(p[0], p[1], 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }

/** 月ごとの2人の使用額（全期間をまとめて1回で数える） */
function usageByMonth_() {
  if (MEMO.usage) return MEMO.usage;
  const byId = {};
  rows_('items').forEach(r => { (byId[r.entry_id] = byId[r.entry_id] || []).push({ amount: Number(r.amount), who: String(r.who) }); });
  const u = {};
  rows_('entries').forEach(e => {
    if (String(e.deleted) === 'true') return;
    const mo = fmtDate_(e.date).slice(0, 7);
    const sp = split_(byId[e.id] || []);
    u[mo] = u[mo] || { k: 0, m: 0 };
    u[mo].k += sp.k; u[mo].m += sp.m;
  });
  MEMO.usage = u;
  return u;
}

/**
 * 前借りの計算（人ごと）。
 * その月の予算 ＝ 決めた額 − 前の月から持ち越した前借り ＋ 追加で入れた額
 * 予算を超えた分だけ、次の月へ前借りとして持ち越す（余った分は持ち越さない）
 */
function chain_(target) {
  const usage = usageByMonth_();
  const tops = {};
  rows_('topups').forEach(t => {
    if (String(t.deleted) === 'true') return;
    const mo = String(t.month);
    tops[mo] = tops[mo] || { k: 0, m: 0, list: [] };
    tops[mo][t.person] += Number(t.amount);
    tops[mo].list.push({ id: t.id, person: String(t.person), amount: Number(t.amount), by: String(t.by), createdAt: String(t.created_at) });
  });
  const months = Object.keys(usage).concat(Object.keys(tops)).filter(x => x <= target).sort();
  let mo = months.length ? months[0] : target;
  let carry = { k: 0, m: 0 }, prev = '';
  let out = null;
  for (let guard = 0; guard < 240; guard++) {
    const base = getBudget_(mo);
    const t = tops[mo] || { k: 0, m: 0, list: [] };
    const eff = { k: base.k - carry.k + t.k, m: base.m - carry.m + t.m };
    const used = usage[mo] || { k: 0, m: 0 };
    const nextCarry = { k: Math.max(0, used.k - eff.k), m: Math.max(0, used.m - eff.m) };
    if (mo === target) {
      out = { base: base, carryIn: carry, carryFrom: prev, topup: { k: t.k, m: t.m }, topups: t.list, eff: eff, carryOut: nextCarry, nextMonth: nextMonth_(mo) };
      break;
    }
    carry = nextCarry; prev = mo; mo = nextMonth_(mo);
  }
  return out;
}

/* ========== 集計 ========== */

function getMonth_(month) {
  month = /^\d{4}-\d{2}$/.test(month || '') ? month : thisMonth_();
  const entries = rows_('entries').filter(r => String(r.deleted) !== 'true' && fmtDate_(r.date).slice(0, 7) === month);
  const byId = {}; entries.forEach(e => { byId[e.id] = []; });
  rows_('items').forEach(r => { if (byId[r.entry_id]) byId[r.entry_id].push(r); });
  const list = entries.map(e => toEntry_(e, byId[e.id]))
    .sort((a, b) => (a.date + a.createdAt) < (b.date + b.createdAt) ? 1 : -1);
  const ch = chain_(month);
  const budget = ch.eff;
  // 明細の印：古い順に足していき、予算を超えた明細に「ここから前借り」、それ以降に「前借り」（人ごと）
  const run = { k: 0, m: 0 };
  list.slice().reverse().forEach(e => {
    e.marks = {};
    ['k', 'm'].forEach(p => {
      const before = run[p];
      run[p] += e[p];
      if (e[p] > 0 && run[p] > budget[p]) e.marks[p] = before <= budget[p] ? 'start' : 'borrow';
    });
  });
  let k = 0, m = 0, total = 0, paidK = 0, usedKpaid = 0, anyPayer = false;
  const cats = {};
  list.forEach(e => {
    k += e.k; m += e.m; total += e.total;
    e.items.forEach(it => { cats[it.category] = (cats[it.category] || 0) + it.amount; });
    if (e.payer === 'k' || e.payer === 'm') {
      anyPayer = true;
      if (e.payer === 'k') paidK += e.total;
      usedKpaid += e.k;
    }
  });
  const diff = paidK - usedKpaid; // こうへいが立て替えた分（プラス＝まあり→こうへい）
  return {
    month: month, budget: budget, k: k, m: m, total: total, remaining: budget.k + budget.m - total,
    base: ch.base, carryIn: ch.carryIn, carryFrom: ch.carryFrom, topup: ch.topup, topups: ch.topups,
    carryOut: ch.carryOut, nextMonth: ch.nextMonth,
    categories: Object.keys(cats).map(c => ({ name: c, amount: cats[c] })).sort((a, b) => b.amount - a.amount),
    entries: list,
    settle: { any: anyPayer, amount: Math.abs(diff), from: diff > 0 ? 'm' : 'k', to: diff > 0 ? 'k' : 'm' },
    payerTracking: setting_('payer_tracking') === 'true',
    catNames: getCategories_(),
    people: PEOPLE
  };
}

/* 集計結果は、データが変わるまで使い回す（書き込むたびに版を上げる） */
// 集計の形を変えたら上げる（古い形の使い回しを読まないように）
const CACHE_REV = '2';
function dataVer_() { return PropertiesService.getScriptProperties().getProperty('DATA_VER') || '0'; }
function bumped_(result) { PropertiesService.getScriptProperties().setProperty('DATA_VER', String(Date.now())); return result; }
function getMonthCached_(month) {
  month = /^\d{4}-\d{2}$/.test(month || '') ? month : thisMonth_();
  const cache = CacheService.getScriptCache();
  const key = 'm' + CACHE_REV + '_' + dataVer_() + '_' + month;
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const d = getMonth_(month);
  const txt = JSON.stringify(d);
  if (txt.length < 90000) cache.put(key, txt, 21600);
  return d;
}

function getSummary_(month) {
  const d = getMonthCached_(month);
  const latest = d.entries[0];
  return {
    month: d.month, budget: d.budget, k: d.k, m: d.m, total: d.total, remaining: d.remaining,
    base: d.base, carryIn: d.carryIn, carryFrom: d.carryFrom, topup: d.topup,
    latest: latest ? { store: latest.store || latest.memo || latest.items[0].name, total: latest.total, date: latest.date } : null,
    recent: d.entries.slice(0, 3), categories: d.catNames || getCategories_(), people: PEOPLE
  };
}

/* ========== レシート読み取り（Claude API） ========== */

function readReceipt_(base64, mime) {
  if (!base64) throw new Error('no_image');
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('CLAUDE_API_KEY');
  if (!key) throw new Error('no_api_key');
  const model = props.getProperty('CLAUDE_MODEL') || 'claude-sonnet-5-5';
  const cats = getCategories_();
  const prompt = [
    'この画像はレシート、またはネット通販・デリバリーの注文履歴のスクリーンショットです。読み取ってJSONだけを返してください（前後に説明を書かない）。',
    '形式: {"ok":true,"store":"店名","date":"YYYY-MM-DD","total":支払総額(整数),"tax_included":true,"lines":[{"name":"品名","price":その行の金額(整数),"category":"カテゴリ"}],"adjustments":[{"name":"割引・クーポン・送料・手数料など","price":金額(値引きはマイナス)}]}',
    '- 数量2以上の品目は1行にまとめ、品名の後ろに「×数量」を付ける。priceはその行の合計',
    '- 小計・合計・お預かり・お釣り・ポイント残高・消費税額の行は lines に入れない',
    '- 品目の金額が税抜（外税）なら tax_included を false にする',
    '- total は実際に支払った金額（税込・割引やポイント利用の後）',
    '- category は次から最も近いものを1つ選ぶ: ' + cats.join('、'),
    '- 日付が読めなければ "" にする',
    '- レシートや注文履歴として読めない画像なら {"ok":false} だけを返す'
  ].join('\n');
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', muteHttpExceptions: true, contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: model, max_tokens: 3000,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mime || 'image/jpeg', data: base64 } },
        { type: 'text', text: prompt }
      ] }]
    })
  });
  const code = res.getResponseCode();
  if (code !== 200) {
    console.error('claude_api', code, res.getContentText().slice(0, 500));
    throw new Error(code === 401 ? 'api_key_invalid' : (code === 400 && /credit/i.test(res.getContentText()) ? 'api_no_credit' : 'api_error'));
  }
  const text = JSON.parse(res.getContentText()).content.map(c => c.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('unreadable');
  let r;
  try { r = JSON.parse(m[0]); } catch (e) { throw new Error('unreadable'); }
  if (!r.ok || !r.lines || !r.lines.length) throw new Error('unreadable');
  return allocate_(r, cats);
}

/** 割引・税・送料を各品目に割り振り、品目の合計＝支払額にそろえる（最大剰余法） */
function allocate_(r, cats) {
  const lines = r.lines.map(l => ({
    name: String(l.name || '').trim() || '品目', price: Math.round(Number(l.price) || 0),
    category: cats.indexOf(l.category) >= 0 ? l.category : (cats.indexOf('その他') >= 0 ? 'その他' : cats[cats.length - 1])
  })).filter(l => l.price !== 0);
  const base = lines.reduce((s, l) => s + l.price, 0);
  let total = Math.round(Number(r.total) || 0);
  if (!total) {
    const adj = (r.adjustments || []).reduce((s, a) => s + Math.round(Number(a.price) || 0), 0);
    total = r.tax_included === false ? Math.round((base + adj) * 1.1) : base + adj;
  }
  let amounts = lines.map(l => l.price);
  if (base > 0 && total > 0 && total !== base) {
    const raw = lines.map(l => l.price * total / base);
    amounts = raw.map(Math.floor);
    let rest = total - amounts.reduce((s, x) => s + x, 0);
    raw.map((x, i) => [x - amounts[i], i]).sort((a, b) => b[0] - a[0]).forEach(p => { if (rest > 0) { amounts[p[1]]++; rest--; } });
  }
  return {
    store: String(r.store || ''), date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : today_(), total: total,
    items: lines.map((l, i) => ({ name: l.name, category: l.category, amount: amounts[i], who: '' }))
  };
}

/** ウィジェットで読み取った結果を一時保存し、画面で開けるようにする */
function putDraft_(draft) {
  const id = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  CacheService.getScriptCache().put('draft_' + id, JSON.stringify(draft), 21600);
  return { id: id };
}

function getDraft_(id) {
  const s = CacheService.getScriptCache().get('draft_' + id);
  if (!s) throw new Error('draft_expired');
  return JSON.parse(s);
}

/* ========== 共有テキスト ========== */

function getShareText_(month) {
  const d = getMonth_(month);
  const y = d.month.split('-');
  const yen = n => (n < 0 ? '-¥' : '¥') + Math.abs(Number(n)).toLocaleString('ja-JP');
  const lines = [
    y[0] + '年' + Number(y[1]) + '月の交際費',
    '合計 ' + yen(d.total) + ' / ' + yen(d.budget.k + d.budget.m) + '（残り ' + yen(d.remaining) + '）',
    PEOPLE.k + ' ' + yen(d.k) + ' / ' + yen(d.budget.k),
    PEOPLE.m + ' ' + yen(d.m) + ' / ' + yen(d.budget.m)
  ];
  if (d.categories.length) lines.push('', d.categories.map(c => c.name + ' ' + yen(c.amount)).join('・'));
  return { text: lines.join('\n') };
}

/* ========== 小物 ========== */

function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function thisMonth_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM'); }
function fmtDate_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v).slice(0, 10); }

/** 速さの確認用（エディタから実行するとログに時間が出る） */
function bench() {
  MEMO = {};
  const t0 = Date.now();
  getSummary_();
  const t1 = Date.now();
  MEMO = {};
  getSummary_();
  Logger.log('summary(1回目)=' + (t1 - t0) + 'ms summary(使い回し)=' + (Date.now() - t1) + 'ms');
}

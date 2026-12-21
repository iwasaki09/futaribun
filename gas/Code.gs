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
  settings: ['key', 'value'],
  move_items: ['id', 'category', 'name', 'est', 'status', 'chosen', 'memo', 'created_by', 'created_at', 'updated_at', 'room', 'sort'],
  move_cands: ['id', 'item_id', 'shop', 'name', 'price', 'url', 'memo', 'created_by', 'created_at', 'updated_at', 'size'],
  lv_entries: ['id', 'created_at', 'date', 'store', 'total', 'input_by', 'payer', 'memo', 'deleted', 'updated_at', 'fixed_id', 'pending'],
  lv_items: ['entry_id', 'idx', 'name', 'category', 'amount'],
  lv_marks: ['month', 'key', 'value', 'by', 'updated_at'],
  lv_fixed: ['id', 'name', 'category', 'amount', 'day', 'variable', 'deleted', 'sort', 'created_at'],
  shop_items: ['id', 'name', 'note', 'by', 'created_at', 'done', 'done_at', 'sort', 'deleted', 'assignee'],
  wishes: ['id', 'name', 'note', 'by', 'created_at', 'done', 'done_at', 'entry_id', 'deleted', 'sort', 'est'],
  templates: ['id', 'name', 'store', 'amount', 'category', 'who', 'by', 'created_at', 'deleted', 'sort'],
  memos: ['id', 'text', 'by', 'created_at', 'deleted'],
  roulette_items: ['id', 'set_name', 'name', 'weight', 'by', 'created_at', 'deleted', 'sort'],
  roulette_history: ['id', 'set_name', 'result', 'by', 'created_at', 'deleted'],
  plan_img: ['idx', 'data'],
  cal_events: ['id', 'date', 'end', 'minute', 'title', 'who', 'by', 'memo', 'created_at', 'updated_at', 'deleted'],
  goals: ['id', 'name', 'target', 'due', 'mode', 'monthly', 'source', 'created_at', 'sort', 'deleted', 'start_month', 'created_by'],
  goal_moves: ['id', 'goal_id', 'month', 'amount', 'kind', 'by', 'created_at', 'memo', 'deleted']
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
    case 'read': auth_(b.token); return readReceipt_(b.image, b.mime, b.kind);
    case 'readSize': auth_(b.token); return readSize_(b.image, b.mime);
    case 'draft': auth_(b.token); return getDraft_(b.id);
    case 'putDraft': return putDraft_(b.draft, auth_(b.token));
    case 'draftDone': auth_(b.token); return draftDone_(b.id);
    case 'search': auth_(b.token); return searchEntries_(b.q);
    case 'review': auth_(b.token); return review_(b.month);
    case 'suggest': auth_(b.token); return suggest_(b.store);
    case 'export': auth_(b.token); return exportEntries_(b.month);
    case 'settings': auth_(b.token); return getSettings_();
    case 'budget': auth_(b.token); return bumped_(saveBudget_(b.k, b.m));
    case 'categories': auth_(b.token); return bumped_(saveCategories_(b.names));
    case 'payerTracking': auth_(b.token); return bumped_(setPayerTracking_(b.on));
    case 'invite': return createInvite_(auth_(b.token), b.person, b.label);
    case 'share': auth_(b.token); return getShareText_(b.month);
    case 'topup': return bumped_(addTopup_(auth_(b.token), b.person, b.amount, b.month));
    case 'topupDelete': auth_(b.token); return bumped_(deleteTopup_(b.id));
    case 'topupList': auth_(b.token); return topupList_();
    case 'topupMove': auth_(b.token); return bumped_(topupMove_(b.id, b.month));
    case 'move': auth_(b.token); return getMoveCached_();
    case 'moveSave': return moveBumped_(() => moveSaveItem_(auth_(b.token), b.item));
    case 'moveStatus': auth_(b.token); return moveBumped_(() => moveStatus_(b.id, b.status));
    case 'moveDelete': auth_(b.token); return moveBumped_(() => moveDeleteItem_(b.id));
    case 'candSave': return moveBumped_(() => moveSaveCand_(auth_(b.token), b.cand));
    case 'candDelete': auth_(b.token); return moveBumped_(() => moveDeleteCand_(b.id));
    case 'candSize': auth_(b.token); return moveBumped_(() => candSize_(b.id));
    case 'candPick': auth_(b.token); return moveBumped_(() => movePick_(b.itemId, b.candId));
    case 'linkInfo': auth_(b.token); return linkInfo_(b.url);
    case 'moveBudget': auth_(b.token); return moveBumped_(() => moveBudget_(b.amount));
    case 'moveTab': auth_(b.token); return moveTab_(b.on);
    case 'moveOrder': auth_(b.token); return moveBumped_(() => moveOrder_(b.ids));
    case 'plan': auth_(b.token); return planGet_();
    case 'planSave': return planSave_(auth_(b.token), b.image, b.mime);
    case 'planDelete': auth_(b.token); return planDelete_();
    case 'planLayout': auth_(b.token); return { layout: planLayout_() };
    case 'planLayoutSave': auth_(b.token); return planLayoutSave_(b.layout);
    case 'moveRooms': auth_(b.token); return moveBumped_(() => moveRooms_(b.names, b.renames, b.tabs));
    case 'feature': auth_(b.token); return setFeature_(b.key, b.on);
    case 'lvMonth': return getLvMonth_(auth_(b.token), b.month);
    case 'lvEntry': auth_(b.token); return lvEntry_(b.id);
    case 'lvSave': return lvSave_(auth_(b.token), b.entry);
    case 'lvDelete': auth_(b.token); return lvDelete_(b.id);
    case 'lvIncome': return lvSetIncome_(auth_(b.token), b.month, b.salary, b.bonus);
    case 'lvMark': return lvSetMark_(auth_(b.token), b.month, b.key, b.value);
    case 'lvConfig': auth_(b.token); return lvConfig_();
    case 'lvCats': auth_(b.token); return lvSaveCats_(b.names, b.renames);
    case 'lvCatBudget': auth_(b.token); return lvSetCatBudget_(b.cat, b.amount);
    case 'lvTotal': auth_(b.token); lvSetTotal_(b.amount); return lvConfig_();
    case 'lvFixedSave': auth_(b.token); return lvFixedSave_(b.fixed);
    case 'lvFixedDelete': auth_(b.token); return lvFixedDelete_(b.id);
    case 'shop': auth_(b.token); return shopList_();
    case 'shopAdd': return shopAdd_(auth_(b.token), b.name || (b.item && b.item.name), b.note || (b.item && b.item.note));
    case 'shopSave': return shopSave_(auth_(b.token), b.item);
    case 'shopDone': auth_(b.token); return shopDone_(b.ids, b.done);
    case 'shopDelete': auth_(b.token); return shopDelete_(b.ids);
    case 'shopOrder': auth_(b.token); return shopOrder_(b.ids);
    case 'wish': auth_(b.token); return wishList_();
    case 'wishSave': return wishSave_(auth_(b.token), b.item);
    case 'wishDelete': auth_(b.token); return wishDelete_(b.id);
    case 'wishDone': auth_(b.token); return wishDone_(b.id, b.done, b.entryId);
    case 'template': auth_(b.token); return templateList_();
    case 'templateSave': return templateSave_(auth_(b.token), b.item);
    case 'templateDelete': auth_(b.token); return templateDelete_(b.id);
    case 'memo': auth_(b.token); return memoList_();
    case 'memoSave': return memoSave_(auth_(b.token), b.text);
    case 'memoDelete': auth_(b.token); return memoDelete_(b.id);
    case 'roulette': auth_(b.token); return rouletteList_();
    case 'rouletteSave': return rouletteSave_(auth_(b.token), b.item);
    case 'rouletteDelete': auth_(b.token); return rouletteDelete_(b.id);
    case 'rouletteSetDelete': auth_(b.token); return rouletteSetDelete_(b.setName);
    case 'rouletteResult': return rouletteResult_(auth_(b.token), b.setName, b.result);
    case 'cal': auth_(b.token); return calList_(b.month);
    case 'calSave': return calSave_(auth_(b.token), b.event, b.month);
    case 'calDelete': auth_(b.token); return calDelete_(b.id, b.month);
    case 'goals': return goals_(auth_(b.token));
    case 'goalSave': return goalSave_(auth_(b.token), b.goal);
    case 'goalDelete': return goalDelete_(auth_(b.token), b.id);
    case 'goalMove': return goalMove_(auth_(b.token), b.goalId, b.amount, b.memo);
    case 'goalMoveDelete': return goalMoveDelete_(auth_(b.token), b.id);
    case 'goalSurplus': return goalSurplus_(auth_(b.token), b.month, b.alloc);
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
    if (name === 'move_items') {
      const t = now_();
      sh.getRange(2, 1, MOVE_SEED.length, 12).setValues(MOVE_SEED.map((x, i) => [Utilities.getUuid(), '家具家電', x[0], x[1], 'consider', '', x[2], 'k', t, t, '', String(i + 1)]));
    }
  } else if ((name === 'move_items' || name === 'move_cands' || name === 'shop_items') && sh.getLastColumn() < SHEETS[name].length) {
    // 列を足したとき：見出しだけ書き足す（既存の行はそのまま）
    sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight('bold');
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
  const list = rows_('budgets').filter(r => ym_(r.from_month) <= month)
    .sort((a, b) => ym_(a.from_month) < ym_(b.from_month) ? -1 : 1);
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
  return { budget: getBudget_(thisMonth_()), categories: getCategories_(), payerTracking: setting_('payer_tracking') === 'true', people: PEOPLE, registered: registered,
    move: { budget: moveBudgetValue_(), tab: setting_('move_tab') !== 'false', rooms: moveRoomList_(), roomTabs: moveRoomTabs_(), plan: jsonSetting_('plan_meta', null) }, features: features_() };
}

/** 今月から反映（過去の月はそのまま） */
function saveBudget_(k, m) {
  k = Math.max(0, Math.round(Number(k) || 0)); m = Math.max(0, Math.round(Number(m) || 0));
  const month = thisMonth_();
  const sh = sheet_('budgets');
  const row = rows_('budgets').find(r => ym_(r.from_month) === month);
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
    // オフライン預かりの再送で二重に保存しない（端末が付けた clientId で判定）
    if (!entry.id && entry.clientId) {
      const prev = PropertiesService.getScriptProperties().getProperty('CLIENT_' + String(entry.clientId).slice(0, 60));
      if (prev) return { id: prev, total: total, already: true };
    }
    // 重複記録の検知：新規保存で、同日・同額・同じ店（またはメモ／品名）の記録が既にあれば警告する
    // 本人が「このまま保存」を選んだときは entry.force=true で再送される
    if (!entry.id && !entry.force) {
      const norm = v => String(v || '').trim().toLowerCase().replace(/[\s　]+/g, '');
      const storeN = norm(entry.store), memoN = norm(entry.memo);
      const firstN = norm(items.length ? items[0][2] : '');
      const dup = rows_('entries').some(r => String(r.deleted) !== 'true' && fmtDate_(r.date) === date && Number(r.total) === total &&
        ((storeN && norm(r.store) === storeN) || (memoN && norm(r.memo) === memoN) || (!storeN && !memoN && firstN && norm(r.memo) === firstN)));
      if (dup) throw new Error('duplicate_entry');
    }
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
    if (!entry.id && entry.clientId) PropertiesService.getScriptProperties().setProperty('CLIENT_' + String(entry.clientId).slice(0, 60), String(id));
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

/** 追加で入れた交際費の一覧（どの月の分も、新しい順） */
function topupList_() {
  return rows_('topups').filter(t => t.id && String(t.deleted).toLowerCase() !== 'true')
    .map(t => ({ id: String(t.id), month: ym_(t.month), person: String(t.person), amount: Number(t.amount), by: String(t.by), createdAt: String(t.created_at) }))
    .sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
}
/** 追加した交際費を別の月の分に付け替える */
function topupMove_(id, month) {
  if (!/^\d{4}-\d{2}$/.test(String(month || ''))) throw new Error('bad_month');
  const r = rows_('topups').find(x => x.id === id);
  if (!r) throw new Error('not_found');
  sheet_('topups').getRange(r._row, 3).setValue(String(month));
  dirty_('topups');
  return topupList_();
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
    if (String(t.deleted).toLowerCase() === 'true') return;
    const mo = ym_(t.month);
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
const CACHE_REV = 'r20261221';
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
  const drafts = draftList_(); // 未振り分けの下書き（fliphomeもこの summary に相乗りして表示する。追加通信なし）
  return {
    month: d.month, budget: d.budget, k: d.k, m: d.m, total: d.total, remaining: d.remaining,
    base: d.base, carryIn: d.carryIn, carryFrom: d.carryFrom, topup: d.topup,
    latest: latest ? { store: latest.store || latest.memo || latest.items[0].name, total: latest.total, date: latest.date } : null,
    recent: d.entries.slice(0, 3), categories: d.catNames || getCategories_(), people: PEOPLE,
    // 下書き滞留表示用：件数と最新1件（id・店名・預けた時刻のみ。明細の中身は含めない）
    draftCount: drafts.length,
    draftLatest: drafts.length ? drafts[drafts.length - 1] : null,
    drafts: drafts
  };
}

/** 記録検索：店名・メモ・品名・カテゴリを全期間から探す（最大50件、新しい順） */
function searchEntries_(q) {
  q = String(q || '').trim().toLowerCase();
  if (!q) return { q: '', entries: [] };
  const byId = {};
  rows_('items').forEach(r => { (byId[r.entry_id] = byId[r.entry_id] || []).push(r); });
  const hits = rows_('entries').filter(r => String(r.deleted) !== 'true').filter(r => {
    if (String(r.store || '').toLowerCase().indexOf(q) >= 0) return true;
    if (String(r.memo || '').toLowerCase().indexOf(q) >= 0) return true;
    return (byId[r.id] || []).some(it => String(it.name || '').toLowerCase().indexOf(q) >= 0 || String(it.category || '').toLowerCase().indexOf(q) >= 0);
  }).map(r => toEntry_(r, byId[r.id] || []))
    .sort((a, b) => (a.date + a.createdAt) < (b.date + b.createdAt) ? 1 : -1)
    .slice(0, 50);
  return { q: q, entries: hits };
}


/** 月次振り返り：直近6か月の合計・カテゴリ・負担バランス・よく行く店（本体のみで使う） */
function review_(month) {
  month = /^\d{4}-\d{2}$/.test(month || '') ? month : thisMonth_();
  const months = [];
  let mo = month;
  for (let i = 0; i < 5; i++) mo = prevMonth_(mo);
  for (let i = 0; i < 6; i++) { months.push(mo); mo = nextMonth_(mo); }
  const byId = {};
  rows_('items').forEach(r => { (byId[r.entry_id] = byId[r.entry_id] || []).push({ name: String(r.name), category: String(r.category), amount: Number(r.amount), who: String(r.who) }); });
  const agg = {};
  months.forEach(m => { agg[m] = { month: m, total: 0, k: 0, m: 0, count: 0, cats: {} }; });
  const stores = {};
  rows_('entries').forEach(e => {
    if (String(e.deleted) === 'true') return;
    const m = fmtDate_(e.date).slice(0, 7);
    if (!agg[m]) return;
    const items = byId[e.id] || [], sp = split_(items);
    agg[m].total += Number(e.total); agg[m].k += sp.k; agg[m].m += sp.m; agg[m].count++;
    items.forEach(it => { agg[m].cats[it.category] = (agg[m].cats[it.category] || 0) + it.amount; });
    if (m === month && String(e.store || '').trim()) {
      const name = String(e.store).trim();
      stores[name] = stores[name] || { name: name, count: 0, total: 0 };
      stores[name].count++; stores[name].total += Number(e.total);
    }
  });
  const list = months.map(m => agg[m]);
  const cur = list[list.length - 1], prev = list[list.length - 2];
  const catNames = {};
  list.forEach(x => Object.keys(x.cats).forEach(c => { catNames[c] = (catNames[c] || 0) + Math.abs(x.cats[c]); }));
  return {
    month: month, months: list, prevTotal: prev ? prev.total : 0,
    diff: cur.total - (prev ? prev.total : 0),
    categories: Object.keys(catNames).sort((a, b) => catNames[b] - catNames[a]).slice(0, 8)
      .map(c => ({ name: c, cur: cur.cats[c] || 0, prev: prev ? (prev.cats[c] || 0) : 0, series: list.map(x => x.cats[c] || 0) })),
    stores: Object.keys(stores).map(k => stores[k]).sort((a, b) => b.count - a.count || b.total - a.total).slice(0, 5),
    people: PEOPLE
  };
}

/** 店名からの提案：同じ店の過去記録から、よくあるカテゴリと負担者を返す（提案のみ・自動確定しない） */
function suggest_(store) {
  const norm = v => String(v || '').trim().toLowerCase().replace(/[\s　]+/g, '');
  const key = norm(store);
  if (!key) return { count: 0 };
  const byId = {};
  rows_('items').forEach(r => { (byId[r.entry_id] = byId[r.entry_id] || []).push(r); });
  const cats = {}, whos = {};
  let count = 0;
  rows_('entries').forEach(e => {
    if (String(e.deleted) === 'true' || norm(e.store) !== key) return;
    count++;
    (byId[e.id] || []).forEach(it => {
      cats[String(it.category)] = (cats[String(it.category)] || 0) + 1;
      whos[String(it.who)] = (whos[String(it.who)] || 0) + 1;
    });
  });
  const top = o => Object.keys(o).sort((a, b) => o[b] - o[a])[0] || '';
  return { count: count, category: top(cats), who: top(whos) };
}

/** 記録の書き出し用：month を渡せばその月、無ければ全期間（古い順） */
function exportEntries_(month) {
  const byId = {};
  rows_('items').forEach(r => { (byId[r.entry_id] = byId[r.entry_id] || []).push(r); });
  const list = rows_('entries')
    .filter(r => String(r.deleted) !== 'true' && (!/^\d{4}-\d{2}$/.test(month || '') || fmtDate_(r.date).slice(0, 7) === month))
    .map(r => toEntry_(r, byId[r.id] || []))
    .sort((a, b) => (a.date + a.createdAt) < (b.date + b.createdAt) ? -1 : 1);
  return { month: month || '', entries: list, people: PEOPLE };
}

/* ========== レシート読み取り（Claude API） ========== */

function readReceipt_(base64, mime, kind) {
  if (!base64) throw new Error('no_image');
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('CLAUDE_API_KEY');
  if (!key) throw new Error('no_api_key');
  const model = props.getProperty('CLAUDE_MODEL') || 'claude-sonnet-5-5';
  const cats = kind === 'lv' ? lvCats_() : getCategories_(); // 生活費のレシートは生活費の費目で読む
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

/** 家具・家電の商品ページやカタログのスクショから、名前と大きさ（cm）を読む（間取り図に置く用） */
function readSize_(base64, mime) {
  if (!base64) throw new Error('no_image');
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('CLAUDE_API_KEY');
  if (!key) throw new Error('no_api_key');
  const model = props.getProperty('CLAUDE_MODEL') || 'claude-sonnet-5-5';
  const prompt = [
    'この画像は家具・家電の商品ページ、カタログ、仕様表、メモなどのスクリーンショットです。商品の外形サイズを読み取ってJSONだけを返してください（前後に説明を書かない）。',
    '形式: {"ok":true,"name":"短い名前","w":幅,"d":奥行き,"h":高さ}  数値はすべてcm（小数1桁まで）',
    '- name は「ソファ」「冷蔵庫」「ダイニングテーブル」のような短い名前（10文字以内）',
    '- mm表記ならcmに直す。W×D×Hや「幅×奥行×高さ」の順を使う。3つの数字だけなら幅×奥行×高さとみなす',
    '- サイズ違いが複数あるときは、選ばれている（強調されている）ものか、一番上のもの',
    '- 梱包サイズではなく本体のサイズ。高さが分からなければ h は null',
    '- 大きさが読み取れなければ {"ok":false} だけを返す'
  ].join('\n');
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', muteHttpExceptions: true, contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: model, max_tokens: 300, messages: [{ role: 'user', content: [
      { type: 'image', source: { type: 'base64', media_type: mime || 'image/jpeg', data: base64 } },
      { type: 'text', text: prompt }
    ] }] })
  });
  const code = res.getResponseCode();
  if (code !== 200) {
    console.error('claude_api', code, res.getContentText().slice(0, 500));
    throw new Error(code === 401 ? 'api_key_invalid' : (code === 400 && /credit/i.test(res.getContentText()) ? 'api_no_credit' : 'api_error'));
  }
  const text = JSON.parse(res.getContentText()).content.map(c => c.text || '').join('');
  const m = text.match(/\{[\s\S]*\}/);
  let r; try { r = JSON.parse(m ? m[0] : 'null'); } catch (e) { r = null; }
  const w = Number(r && r.w), d = Number(r && r.d);
  if (!r || !r.ok || !(w > 0) || !(d > 0)) throw new Error('unreadable');
  return { name: String(r.name || '家具').slice(0, 20), w: Math.round(w), d: Math.round(d), h: Number(r.h) > 0 ? Math.round(Number(r.h)) : null };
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

/** ウィジェットで読み取った結果を一時保存し、画面で開けるようにする（6時間で失効） */
const DRAFT_TTL_SEC = 21600;
function draftIndex_() {
  let list = [];
  try { list = JSON.parse(PropertiesService.getScriptProperties().getProperty('DRAFT_INDEX') || '[]') || []; } catch (e) { list = []; }
  const now = Date.now();
  const kept = list.filter(d => d && d.id && now - Number(d.at || 0) < DRAFT_TTL_SEC * 1000);
  if (kept.length !== list.length) PropertiesService.getScriptProperties().setProperty('DRAFT_INDEX', JSON.stringify(kept));
  return kept;
}
function saveDraftIndex_(list) {
  PropertiesService.getScriptProperties().setProperty('DRAFT_INDEX', JSON.stringify(list.slice(-20)));
}
/** 未振り分けの下書き一覧（期限切れ・キャッシュ切れはここで掃除する） */
function draftList_() {
  const cache = CacheService.getScriptCache();
  const list = draftIndex_();
  const kept = list.filter(d => cache.get('draft_' + d.id));
  if (kept.length !== list.length) saveDraftIndex_(kept);
  return kept.map(d => ({ id: String(d.id), store: String(d.store || ''), total: Number(d.total) || 0, at: Number(d.at) || 0, by: String(d.by || '') }));
}
function putDraft_(draft, person) {
  const id = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  CacheService.getScriptCache().put('draft_' + id, JSON.stringify(draft), DRAFT_TTL_SEC);
  const list = draftIndex_();
  list.push({ id: id, at: Date.now(), store: String((draft && draft.store) || '').slice(0, 40), total: Number(draft && draft.total) || 0, by: person || '' });
  saveDraftIndex_(list);
  return { id: id, draftCount: list.length };
}
function getDraft_(id) {
  const s = CacheService.getScriptCache().get('draft_' + id);
  if (!s) { saveDraftIndex_(draftIndex_().filter(d => String(d.id) !== String(id))); throw new Error('draft_expired'); }
  return JSON.parse(s);
}
/** 振り分けを保存し終えた下書きを消す（滞留表示から外す） */
function draftDone_(id) {
  if (id) CacheService.getScriptCache().remove('draft_' + id);
  const list = draftIndex_().filter(d => String(d.id) !== String(id));
  saveDraftIndex_(list);
  return { draftCount: list.length };
}

/* ========== 引っ越し（買う物と金額を2人で登録して合計を見る） ========== */
// 交際費のデータとは別のシート（move_items・move_cands）に置き、交際費の計算には混ぜない

const MOVE_CATS = ['家具家電', '日用品'];
const MOVE_STATUS = { consider: 0, bought: 1 }; // 検討中・購入済み（一覧はこの順。以前の「決定」は検討中として扱う）
const MOVE_ROOMS_DEFAULT = ['リビング', 'キッチン', '寝室', 'まありの部屋', 'こうへいの部屋', '洗面所', '風呂', 'トイレ', '玄関'];
function moveRoomList_() {
  try { const v = JSON.parse(setting_('move_rooms') || 'null'); if (v && v.length) return v.map(String); } catch (e) {}
  return MOVE_ROOMS_DEFAULT.slice();
}
/** 部屋ごとに出すタブ（家具家電・日用品）。設定がない部屋は両方 */
function moveRoomTabs_() {
  let m = {};
  try { m = JSON.parse(setting_('move_room_tabs') || '{}') || {}; } catch (e) { m = {}; }
  const out = {};
  moveRoomList_().forEach(r => {
    const t = (m[r] || []).filter(x => MOVE_CATS.indexOf(x) >= 0);
    out[r] = t.length ? t : MOVE_CATS.slice();
  });
  return out;
}
function sortKey_(r) { const n = num_(r.sort); return n == null ? r._row : n; }
const MOVE_BUDGET_DEFAULT = 1000000; // 家具家電の予算（1人50万円ずつ）
// 最初に入れておく品目（LINEのノートの内容）：[名前, だいたいの金額, メモ]
const MOVE_SEED = [
  ['冷蔵庫', '100000', 'ニトリ'],
  ['洗濯機', '150000', 'ニトリ'],
  ['エアコン', '', 'ネット（楽天かな？）。工事費もかかる'],
  ['エアコン', '', 'ネット（楽天かな？）。工事費もかかる'],
  ['エアコン', '', 'ネット（楽天かな？）。工事費もかかる'],
  ['オーブンレンジ', '30000', 'ニトリ'],
  ['トースター', '5000', 'ニトリ or アイリスオーヤマのやつ'],
  ['象印のケトル', '6000', '家電屋'],
  ['象印の加湿器', '', '確認中'],
  ['ベッド', '', 'シングル2台、またはセミシングル or シングル or セミダブル'],
  ['ベッドのフレーム・マットレス・布団', '', ''],
  ['まありデスク', '', ''],
  ['まありチェア', '', ''],
  ['いわさきデスク', '', ''],
  ['いわさきチェア', '', '']
];

function num_(v) {
  const s = String(v == null ? '' : v).replace(/[,，¥円\s]/g, '');
  if (s === '') return null;
  const n = Math.round(Number(s));
  return isFinite(n) ? n : null;
}
function moneyIn_(v) {
  const n = num_(v);
  if (n == null) return '';
  if (n < 0 || n > 100000000) throw new Error('bad_amount');
  return String(n);
}
function safeUrl_(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (!/^https?:\/\/[^\s<>"']+$/i.test(u) || u.length > 2000) throw new Error('bad_url');
  return u;
}
/* 一覧の読み込みは、データが変わるまで使い回す（書き込むたびに版を上げる） */
function moveVer_() { return PropertiesService.getScriptProperties().getProperty('MOVE_VER') || '0'; }
function moveBumped_(fn) {
  const out = fn();
  PropertiesService.getScriptProperties().setProperty('MOVE_VER', String(Date.now()) + Math.floor(Math.random() * 1000));
  if (out && out.items) { const txt = JSON.stringify(out); if (txt.length < 90000) CacheService.getScriptCache().put('mv_' + moveVer_(), txt, 21600); }
  return out;
}
function getMoveCached_() {
  const cache = CacheService.getScriptCache(), key = 'mv_' + moveVer_();
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const d = getMove_(); const txt = JSON.stringify(d);
  if (txt.length < 90000) cache.put(key, txt, 21600);
  return d;
}
function moveBudgetValue_() { const v = num_(setting_('move_budget')); return v == null ? MOVE_BUDGET_DEFAULT : v; }

/** 一覧と合計（書き込んだあとも、これを返して画面を最新にする） */
function getMove_() {
  const cands = {};
  rows_('move_cands').forEach(r => {
    if (!r.id) return;
    (cands[r.item_id] = cands[r.item_id] || []).push({
      id: String(r.id), shop: String(r.shop), name: String(r.name), price: num_(r.price),
      url: String(r.url), memo: String(r.memo), by: String(r.created_by), _row: r._row,
      size: sizeVal_(r.size), sizeNone: String(r.size || '') === 'none'
    });
  });
  const items = rows_('move_items').filter(r => r.id).map(r => {
    // 候補は安い順（金額なしは最後、同じ金額は登録順）
    const cs = (cands[r.id] || []).sort((a, b) =>
      ((a.price == null) - (b.price == null)) || ((a.price || 0) - (b.price || 0)) || (a._row - b._row));
    cs.forEach(c => { delete c._row; });
    const chosen = cs.filter(c => c.id === String(r.chosen))[0] || null;
    const priced = cs.filter(c => c.price != null);
    const est = num_(r.est);
    // 品目の金額：選んだ候補 → 未選択なら最安の候補 → だいたいの金額 → 金額未定
    let amount = null, source = '';
    if (chosen && chosen.price != null) { amount = chosen.price; source = 'chosen'; }
    else if (!chosen && priced.length) { amount = priced[0].price; source = 'cheapest'; }
    else if (est != null) { amount = est; source = 'est'; }
    const status = String(r.status) === 'bought' ? 'bought' : 'consider';
    return {
      id: String(r.id), category: MOVE_CATS.indexOf(String(r.category)) >= 0 ? String(r.category) : MOVE_CATS[0],
      name: String(r.name), est: est, status: status, chosen: chosen ? chosen.id : '', memo: String(r.memo),
      by: String(r.created_by), amount: amount, source: source, cands: cs, room: String(r.room || ''), _k: sortKey_(r)
    };
  }).sort((a, b) => (MOVE_STATUS[a.status] - MOVE_STATUS[b.status]) || (a._k - b._k));
  items.forEach(i => { i.k = i._k; delete i._k; }); // k：並び順（画面側で並べ直すのに使う）
  const totals = {};
  MOVE_CATS.forEach(c => { totals[c] = { expect: 0, bought: 0, unknown: 0, count: 0 }; });
  items.forEach(i => {
    const t = totals[i.category];
    t.count++;
    if (i.amount == null) { t.unknown++; return; }
    t.expect += i.amount;
    if (i.status === 'bought') t.bought += i.amount;
  });
  return {
    items: items, totals: totals, budget: moveBudgetValue_(), cats: MOVE_CATS, rooms: moveRoomList_(), roomTabs: moveRoomTabs_(),
    all: { expect: totals[MOVE_CATS[0]].expect + totals[MOVE_CATS[1]].expect, bought: totals[MOVE_CATS[0]].bought + totals[MOVE_CATS[1]].bought },
    people: PEOPLE
  };
}

function moveItemRow_(id) {
  const r = rows_('move_items').filter(x => x.id && String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  return r;
}

/** 品目の追加・修正（状態と選んだ候補はここでは変えない） */
function moveSaveItem_(person, it) {
  it = it || {};
  const name = String(it.name || '').trim().slice(0, 60);
  if (!name) throw new Error('no_name');
  const cat = MOVE_CATS.indexOf(it.category) >= 0 ? it.category : MOVE_CATS[0];
  const est = moneyIn_(it.est);
  const memo = String(it.memo || '').trim().slice(0, 200);
  const room = moveRoomList_().indexOf(String(it.room || '')) >= 0 ? String(it.room) : '';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_('move_items');
    let id = it.id;
    if (id) {
      const r = moveItemRow_(id);
      // 1回の書き込みにまとめる（状態・選んだ候補・登録者・並び順は今の値のまま）
      sh.getRange(r._row, 2, 1, 11).setValues([[cat, name, est, String(r.status), String(r.chosen), memo, String(r.created_by), String(r.created_at), now_(), room, String(r.sort)]]);
    } else {
      id = Utilities.getUuid();
      const max = rows_('move_items').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
      sh.appendRow([id, cat, name, est, 'consider', '', memo, person, now_(), now_(), room, String(max + 1)]);
    }
    dirty_('move_items');
    const out = getMove_(); out.savedId = id;
    return out;
  } finally { lock.releaseLock(); }
}

function moveStatus_(id, status) {
  if (!MOVE_STATUS.hasOwnProperty(String(status))) throw new Error('bad_status');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const r = moveItemRow_(id);
    sheet_('move_items').getRange(r._row, 5, 1, 6).setValues([[String(status), String(r.chosen), String(r.memo), String(r.created_by), String(r.created_at), now_()]]);
    dirty_('move_items');
    return getMove_();
  } finally { lock.releaseLock(); }
}

/** 品目を消す（その候補も一緒に消す） */
function moveDeleteItem_(id) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const r = moveItemRow_(id);
    const csh = sheet_('move_cands');
    rows_('move_cands').filter(c => String(c.item_id) === String(id)).map(c => c._row)
      .sort((a, b) => b - a).forEach(row => csh.deleteRow(row));
    dirty_('move_cands');
    sheet_('move_items').deleteRow(r._row);
    dirty_('move_items');
    return getMove_();
  } finally { lock.releaseLock(); }
}

/** 候補の追加・修正 */
function moveSaveCand_(person, c) {
  c = c || {};
  const url = safeUrl_(c.url);
  const name = String(c.name || '').trim().slice(0, 120);
  const shop = String(c.shop || '').trim().slice(0, 40);
  const price = moneyIn_(c.price);
  const memo = String(c.memo || '').trim().slice(0, 200);
  if (!name && !url && !shop) throw new Error('no_name');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_('move_cands');
    let id = c.id;
    if (id) {
      const r = rows_('move_cands').filter(x => x.id && String(x.id) === String(id))[0];
      if (!r) throw new Error('not_found');
      sh.getRange(r._row, 3, 1, 8).setValues([[shop, name, price, url, memo, String(r.created_by), String(r.created_at), now_()]]);
      // 大きさ：送られてきたらそれにする。リンクが変わったら取り直すために空にする
      if (c.size !== undefined) sh.getRange(r._row, 11).setValue(sizeIn_(c.size));
      else if (String(r.url) !== url) sh.getRange(r._row, 11).setValue('');
    } else {
      moveItemRow_(c.itemId); // 品目があるか確かめる
      id = Utilities.getUuid();
      sh.appendRow([id, String(c.itemId), shop, name, price, url, memo, person, now_(), now_(), c.size !== undefined ? sizeIn_(c.size) : '']);
    }
    dirty_('move_cands');
    return getMove_();
  } finally { lock.releaseLock(); }
}

/** 候補を消す（選んでいた候補なら、選択も外す） */
function moveDeleteCand_(id) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const r = rows_('move_cands').filter(x => x.id && String(x.id) === String(id))[0];
    if (!r) throw new Error('not_found');
    const it = rows_('move_items').filter(x => x.id && String(x.id) === String(r.item_id))[0];
    if (it && String(it.chosen) === String(id)) {
      sheet_('move_items').getRange(it._row, 6, 1, 5).setValues([['', String(it.memo), String(it.created_by), String(it.created_at), now_()]]);
      dirty_('move_items');
    }
    sheet_('move_cands').deleteRow(r._row);
    dirty_('move_cands');
    return getMove_();
  } finally { lock.releaseLock(); }
}

/** 「これにする」：候補を選ぶ（状態は変えない）。candId が空なら選択を外す */
function movePick_(itemId, candId) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const it = moveItemRow_(itemId);
    if (candId) {
      const c = rows_('move_cands').filter(x => x.id && String(x.id) === String(candId))[0];
      if (!c || String(c.item_id) !== String(itemId)) throw new Error('not_found');
    }
    sheet_('move_items').getRange(it._row, 6, 1, 5).setValues([[candId ? String(candId) : '', String(it.memo), String(it.created_by), String(it.created_at), now_()]]);
    dirty_('move_items');
    return getMove_();
  } finally { lock.releaseLock(); }
}

function moveBudget_(amount) {
  const n = num_(amount);
  if (n == null || n < 0 || n > 100000000) throw new Error('bad_amount');
  setSetting_('move_budget', String(n));
  return n;
}
function moveTab_(on) { setSetting_('move_tab', on ? 'true' : 'false'); return !!on; }

/** 長押しで並べ替えた順を保存（渡された品目どうしで、今の並び位置を入れ替える） */
function moveOrder_(ids) {
  ids = (ids || []).map(String).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 500);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const rows = rows_('move_items').filter(r => r.id && ids.indexOf(String(r.id)) >= 0);
    if (rows.length !== ids.length) throw new Error('not_found');
    const keys = rows.map(sortKey_).sort((a, b) => a - b);
    // 同じ値が混ざっていたら連番にする
    for (let i = 1; i < keys.length; i++) if (keys[i] <= keys[i - 1]) keys[i] = keys[i - 1] + 1;
    // 並び順の列をまとめて読み書きする（1行ずつ書くと遅い）
    const sh = sheet_('move_items'), last = sh.getLastRow();
    const col = sh.getRange(2, 12, last - 1, 1).getValues();
    ids.forEach((id, i) => { const r = rows.filter(x => String(x.id) === id)[0]; col[r._row - 2][0] = String(keys[i]); });
    rows_('move_items').forEach(r => { if (r.id && num_(r.sort) == null && ids.indexOf(String(r.id)) < 0) col[r._row - 2][0] = String(r._row); });
    sh.getRange(2, 12, last - 1, 1).setValues(col);
    dirty_('move_items');
    return getMove_();
  } finally { lock.releaseLock(); }
}

/** 部屋の一覧を保存。renames {旧: 新} で名前を変えた部屋の品目も付け替える。消した部屋の品目は「未定」に出る。
 *  tabs {部屋: ['家具家電','日用品']} で、その部屋を出すタブを変える（渡さない部屋は今の設定のまま） */
function moveRooms_(names, renames, tabs) {
  const clean = (names || []).map(n => String(n).trim().slice(0, 12)).filter(Boolean)
    .filter((n, i, a) => a.indexOf(n) === i && n !== '未定').slice(0, 30);
  if (!clean.length) throw new Error('empty');
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const rn = renames || {};
    const oldTabs = moveRoomTabs_(), newTabs = {};
    const inv = {}; Object.keys(rn).forEach(k => { inv[String(rn[k])] = k; });
    clean.forEach(r => {
      const given = tabs && tabs[r] ? tabs[r].filter(x => MOVE_CATS.indexOf(x) >= 0) : null;
      newTabs[r] = given && given.length ? given : (oldTabs[r] || oldTabs[inv[r]] || MOVE_CATS.slice());
    });
    setSetting_('move_rooms', JSON.stringify(clean));
    setSetting_('move_room_tabs', JSON.stringify(newTabs));
    const sh = sheet_('move_items');
    rows_('move_items').forEach(r => {
      const to = rn[String(r.room)];
      if (r.id && to && clean.indexOf(String(to)) >= 0) sh.getRange(r._row, 11).setValue(String(to));
    });
    dirty_('move_items');
    return getMove_();
  } finally { lock.releaseLock(); }
}

/* ---------- リンクから商品名・店名を取る（金額は取らない） ---------- */

const SHOPS = [
  ['nitori-net.jp', 'ニトリ'], ['nitori.co.jp', 'ニトリ'], ['rakuten.co.jp', '楽天'], ['r10.to', '楽天'],
  ['amazon.co.jp', 'Amazon'], ['amzn.asia', 'Amazon'], ['amzn.to', 'Amazon'], ['amazon.com', 'Amazon'],
  ['shopping.yahoo.co.jp', 'Yahoo!ショッピング'], ['paypaymall.yahoo.co.jp', 'Yahoo!ショッピング'],
  ['yodobashi.com', 'ヨドバシ'], ['biccamera.com', 'ビックカメラ'], ['ikea.com', 'IKEA'], ['muji.com', '無印良品'],
  ['kakaku.com', '価格.com'], ['irisplaza.co.jp', 'アイリスプラザ'], ['joshinweb.jp', 'Joshin'], ['ksdenki.com', 'ケーズデンキ'],
  ['yamada-denkiweb.com', 'ヤマダ電機'], ['edion.com', 'エディオン'], ['lowya.com', 'LOWYA'], ['zojirushi.co.jp', '象印'],
  ['mercari.com', 'メルカリ'], ['jp.mercari.com', 'メルカリ'], ['qoo10.jp', 'Qoo10'], ['dinos.co.jp', 'ディノス'],
  ['belluna.jp', 'ベルーナ'], ['francfranc.com', 'Francfranc'], ['shop-list.com', 'SHOPLIST'], ['askul.co.jp', 'アスクル'],
  ['lohaco.yahoo.co.jp', 'LOHACO'], ['bic-camera.com', 'ビックカメラ'], ['nojima.co.jp', 'ノジマ'], ['coopnet.jp', 'コープ']
];

function shopFromUrl_(url) {
  const m = String(url).match(/^https?:\/\/([^\/?#:]+)/i);
  if (!m) return '';
  const host = m[1].toLowerCase().replace(/^www\./, '');
  for (let i = 0; i < SHOPS.length; i++) {
    const d = SHOPS[i][0];
    if (host === d || host.slice(-(d.length + 1)) === '.' + d) return SHOPS[i][1];
  }
  return host;
}

/* ---------- 候補の大きさ（間取り図に置く用）。表には「180×90」（cm）か、取れなかった印「none」を入れる ---------- */
function sizeVal_(v) {
  const m = String(v || '').match(/^(\d+)×(\d+)$/);
  return m ? { w: Number(m[1]), d: Number(m[2]) } : null;
}
function sizeIn_(v) {
  if (v && typeof v === 'object') v = v.w + '×' + v.d;
  v = String(v || '');
  if (v === 'none') return v;
  const m = v.match(/^(\d+)\s*[×x]\s*(\d+)$/);
  return m && Number(m[1]) > 0 && Number(m[2]) > 0 && Number(m[1]) <= 2000 && Number(m[2]) <= 2000 ? m[1] + '×' + m[2] : '';
}
/** 商品ページの文字から幅と奥行き（cm）を探す。見つからなければ null */
function sizeFromText_(html) {
  let t = String(html || '').slice(0, 800000).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  t = decodeEntities_(t).normalize('NFKC').replace(/\s+/g, ' ');
  const N = '(\\d{1,4}(?:\\.\\d)?)', U = '\\s*(mm|cm|ミリ|センチ)?';
  const SEP = '[\\s×xX*・/,、]*';
  const tries = [
    new RegExp('(?:W|幅|横幅)\\s*[:：]?\\s*約?\\s*' + N + U + SEP + '(?:D|奥行き?|奥)\\s*[:：]?\\s*約?\\s*' + N + U),
    new RegExp('(?:外形寸法|本体寸法|本体サイズ|外寸|サイズ|寸法)[^0-9]{0,20}' + N + U + '\\s*[×xX*]\\s*' + N + U + '\\s*[×xX*]\\s*' + N + U)
  ];
  for (let i = 0; i < tries.length; i++) {
    const m = t.match(tries[i]); if (!m) continue;
    let w = Number(m[1]), d = Number(m[3]);
    let unit = (m[4] || m[2] || (i === 1 ? m[6] : '') || '').toLowerCase();
    if (!unit) unit = (w >= 300 || d >= 300) ? 'mm' : 'cm';
    if (unit === 'mm' || unit === 'ミリ') { w /= 10; d /= 10; }
    w = Math.round(w); d = Math.round(d);
    if (w >= 10 && d >= 5 && w <= 600 && d <= 600) return { w: w, d: d };
  }
  return null;
}
/** 候補のリンクを見に行って大きさを入れる（取れなければ none） */
function candSize_(id) {
  const r = rows_('move_cands').filter(x => x.id && String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  const url = safeUrl_(r.url);
  let size = null, reason = '';
  if (!url) reason = 'no_url';
  else {
    const host = (String(url).match(/^https?:\/\/([^\/?#:]+)/i) || [])[1].toLowerCase();
    if (NO_FETCH.some(d => host === d || host.slice(-(d.length + 1)) === '.' + d) || slowHost_(host)) reason = 'skipped';
    else {
      const t0 = Date.now();
      try {
        const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
          'Accept-Language': 'ja,en;q=0.8' } });
        if (res.getResponseCode() < 400) size = sizeFromText_(decodePage_(res)); else reason = 'http_' + res.getResponseCode();
      } catch (e) { reason = 'fetch'; console.error('candSize', String(e)); }
      if (Date.now() - t0 > 18000) markSlowHost_(host);   // 返事が遅いお店は次から取りに行かない
      if (!size && !reason) reason = 'not_found';
    }
  }
  sheet_('move_cands').getRange(r._row, 11).setValue(size ? size.w + '×' + size.d : 'none');
  dirty_('move_cands');
  const out = getMove_(); out.sized = { id: String(id), size: size, reason: reason };
  return out;
}

/** 返事が18秒以上かかったお店（スクリプトのプロパティに覚えておく） */
function slowHost_(host) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SLOW_HOSTS') || '[]').indexOf(host) >= 0; } catch (e) { return false; } }
function markSlowHost_(host) {
  const p = PropertiesService.getScriptProperties();
  let a = []; try { a = JSON.parse(p.getProperty('SLOW_HOSTS') || '[]'); } catch (e) {}
  if (a.indexOf(host) < 0) { a.push(host); p.setProperty('SLOW_HOSTS', JSON.stringify(a.slice(-50))); }
}
// Googleのサーバからの読み込みに応答しない（止まったままになる）お店は取りに行かない
const NO_FETCH = ['nitori-net.jp', 'nitori.co.jp'];

function linkInfo_(url) {
  url = safeUrl_(url);
  if (!url) throw new Error('bad_url');
  const shop = shopFromUrl_(url);
  const host = (String(url).match(/^https?:\/\/([^\/?#:]+)/i) || [])[1].toLowerCase();
  if (NO_FETCH.some(d => host === d || host.slice(-(d.length + 1)) === '.' + d)) return { name: '', shop: shop, skipped: true };
  let name = '', size = null;
  try {
    const res = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true, followRedirects: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
        'Accept-Language': 'ja,en;q=0.8'
      }
    });
    if (res.getResponseCode() < 400) { const html = decodePage_(res); name = cleanTitle_(titleFromHtml_(html), shop); size = sizeFromText_(html); }
  } catch (e) { console.error('linkInfo', String(e)); }
  return { name: name, shop: shop, size: size };
}

/** ページの文字コード（Shift_JIS・EUC-JPなど）に合わせて読む */
function decodePage_(res) {
  const blob = res.getBlob();
  const h = res.getHeaders() || {};
  const ct = String(h['Content-Type'] || h['content-type'] || '');
  let cs = (ct.match(/charset=["']?([\w-]+)/i) || [])[1] || '';
  if (!cs) {
    const head = blob.getDataAsString('ISO-8859-1').slice(0, 4000);
    cs = (head.match(/<meta[^>]+charset=["']?([\w-]+)/i) || [])[1] || 'UTF-8';
  }
  cs = cs.toLowerCase();
  if (/^(shift[_-]?jis|sjis|x-sjis|ms_?kanji|cp932|windows-31j)$/.test(cs)) cs = 'Windows-31J';
  else if (/^(euc-jp|x-euc-jp|eucjp)$/.test(cs)) cs = 'EUC-JP';
  else if (/^utf-?8$/.test(cs)) cs = 'UTF-8';
  try { return blob.getDataAsString(cs); } catch (e) { return blob.getDataAsString('UTF-8'); }
}

function titleFromHtml_(html) {
  html = String(html || '').slice(0, 400000);
  const metas = html.match(/<meta\b[^>]*>/gi) || [];
  const attr = (tag, a) => { const m = tag.match(new RegExp('\\b' + a + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i')); return m ? (m[2] != null ? m[2] : m[3]) : ''; };
  for (let i = 0; i < metas.length; i++) {
    const key = (attr(metas[i], 'property') || attr(metas[i], 'name')).toLowerCase();
    if (key === 'og:title' || key === 'twitter:title') { const v = attr(metas[i], 'content'); if (v.trim()) return v; }
  }
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return t ? t[1] : '';
}

function decodeEntities_(s) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', yen: '¥', times: '×', hellip: '…', ndash: '–', mdash: '—', laquo: '«', raquo: '»', middot: '・' };
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; }
    const v = named[e.toLowerCase()]; return v != null ? v : m;
  });
}

/** 店の名前や「通販」などの飾りを外す */
function cleanTitle_(t, shop) {
  t = decodeEntities_(t).replace(/<[^>]*>/g, '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (shop === '楽天') t = t.replace(/^【楽天市場】\s*/, '').replace(/\s*[：:][^：:]*$/, '');
  if (shop === 'Amazon') {
    t = t.replace(/^Amazon(\.co\.jp)?\s*[:：|]\s*/i, '');
    if (/\s:\s/.test(t)) t = t.replace(/\s:\s[^:]*$/, '');
    t = t.replace(/\s*\|\s*Amazon[^|]*$/i, '');
  }
  if (shop === 'ニトリ') t = t.replace(/\s*[|｜]\s*ニトリ.*$/, '').replace(/\s*通販\s*$/, '');
  if (shop === 'Yahoo!ショッピング') t = t.replace(/\s*[-|｜]\s*Yahoo!ショッピング.*$/, '');
  t = t.replace(/\s*[|｜]\s*(公式|通販|オンラインショップ)[^|｜]*$/, '').trim();
  // ロボット確認のページなど、商品名でないものは使わない
  if (!t || /^(amazon(\.co\.jp)?|楽天市場|ニトリネット.*|yahoo!ショッピング|robot check|access denied|attention required.*|403 forbidden|404 not found|ページが見つかりません.*|アクセスが集中.*)$/i.test(t)) return '';
  return t.slice(0, 120);
}

/** エディタから実行：引っ越しの集計と、商品名の取得を確かめる（ログに出る） */
const MOVE_TEST_URLS = [];
function testMove() {
  MEMO = {};
  const d = getMove_();
  Logger.log('items=' + d.items.length + ' 家具家電 見込み=' + d.totals['家具家電'].expect + ' 未定=' + d.totals['家具家電'].unknown + ' 予算=' + d.budget);
  MOVE_TEST_URLS.forEach(u => { Logger.log(u + ' => ' + JSON.stringify(linkInfo_(u))); });
}

/* ========== 生活費（同棲後の家計簿） ==========
   交際費とは別のシート（lv_*）に置き、交際費の数字には混ぜない。
   2人が出す額は、その月の手取りの比率で「合計（初期30万円）」を割り振る。
   手取りの金額は入れた本人にだけ返す（シートには置かず、スクリプトのプロパティに置く）。 */

const LV_CATS_DEFAULT = ['食費', '日用品', '外食', '光熱費', '通信', 'ローン', '保険', 'サブスク', '交通', '医療', 'その他'];
const LV_TOTAL_DEFAULT = 300000;

function prevMonth_(m) { const p = m.split('-').map(Number); const d = new Date(p[0], p[1] - 2, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
function monthArg_(m) { return /^\d{4}-\d{2}$/.test(m || '') ? m : thisMonth_(); }
function jsonSetting_(key, def) { try { const v = JSON.parse(setting_(key) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
function featureOn_(key) { return setting_(key + '_tab') === 'true'; } // 生活費・買い物・貯金・予定表・生活圏マップは、オンにするまで使わない（初期値はオフ）
function setFeature_(key, on) {
  if (['lv', 'shop', 'goal', 'cal', 'map'].indexOf(key) < 0) throw new Error('bad_feature');
  setSetting_(key + '_tab', on ? 'true' : 'false');
  return !!on;
}
function features_() { return { lv: featureOn_('lv'), shop: featureOn_('shop'), goal: featureOn_('goal'), cal: featureOn_('cal'), map: featureOn_('map') }; }

function lvCats_() { const v = jsonSetting_('lv_categories', null); return v && v.length ? v.map(String) : LV_CATS_DEFAULT.slice(); }
function lvCatBudgets_() { return jsonSetting_('lv_cat_budgets', {}) || {}; }

/** その月の合計（変えた月から反映、過去の月はそのまま） */
function lvTotal_(month) {
  const list = jsonSetting_('lv_totals', []).filter(x => x.from <= month).sort((a, b) => a.from < b.from ? -1 : 1);
  return list.length ? Number(list[list.length - 1].total) : LV_TOTAL_DEFAULT;
}
function lvSetTotal_(amount) {
  const n = num_(amount);
  if (n == null || n < 0 || n > 100000000) throw new Error('bad_amount');
  const m = thisMonth_();
  const list = jsonSetting_('lv_totals', []).filter(x => x.from !== m);
  list.push({ from: m, total: n });
  setSetting_('lv_totals', JSON.stringify(list));
  return n;
}

/* ---- 手取り（本人だけが見られる） ---- */
function incomeKey_(month, person) { return 'INC_' + person + '_' + month; }
function getIncome_(month, person) {
  const v = PropertiesService.getScriptProperties().getProperty(incomeKey_(month, person));
  if (!v) return null;
  try { const o = JSON.parse(v); return { salary: Number(o.s) || 0, bonus: Number(o.b) || 0 }; } catch (e) { return null; }
}
function lvSetIncome_(person, month, salary, bonus) {
  month = monthArg_(month);
  const s = num_(salary), b = num_(bonus) || 0;
  if (s == null || s < 0 || s > 100000000 || b < 0 || b > 100000000) throw new Error('bad_amount');
  PropertiesService.getScriptProperties().setProperty(incomeKey_(month, person), JSON.stringify({ s: s, b: b }));
  return getLvMonth_(person, month);
}

/** 出す額：その月に2人とも入っていればその比率、まだなら前の月（最大24か月さかのぼる）の比率で「仮」 */
function lvContrib_(month) {
  const total = lvTotal_(month);
  let mo = month, provisional = false, ratio = null;
  for (let i = 0; i < 24; i++) {
    const k = getIncome_(mo, 'k'), m = getIncome_(mo, 'm');
    if (k && m && (k.salary + k.bonus + m.salary + m.bonus) > 0) {
      ratio = { k: k.salary + k.bonus, m: m.salary + m.bonus };
      break;
    }
    provisional = true; mo = prevMonth_(mo);
  }
  if (!ratio) ratio = { k: 1, m: 1 };
  // まありの分を100円単位で切り捨て、端数はこうへいに付ける
  const mAmt = Math.floor(total * ratio.m / (ratio.k + ratio.m) / 100) * 100;
  const sum = ratio.k + ratio.m;
  return { total: total, k: total - mAmt, m: mAmt, ratio: { k: Math.round(ratio.k / sum * 1000) / 10, m: Math.round(ratio.m / sum * 1000) / 10 }, provisional: provisional };
}

/* ---- 印（入金した・精算した・余りを振り分けた） ---- */
function lvMarks_(month) {
  const o = {};
  rows_('lv_marks').forEach(r => { if (ym_(r.month) === month) o[String(r.key)] = String(r.value) === 'true'; });
  return o;
}
function lvSetMark_(person, month, key, value) {
  if (['paid_k', 'paid_m', 'settled', 'surplus_skip'].indexOf(key) < 0) throw new Error('bad_key');
  month = monthArg_(month);
  const sh = sheet_('lv_marks');
  const r = rows_('lv_marks').filter(x => ym_(x.month) === month && String(x.key) === key)[0];
  const row = [month, key, value ? 'true' : 'false', person, now_()];
  if (r) sh.getRange(r._row, 1, 1, 5).setValues([row]); else sh.appendRow(row);
  dirty_('lv_marks');
  return getLvMonth_(person, month);
}

/* ---- 固定費 ---- */
function lvFixedList_() {
  return rows_('lv_fixed').filter(r => r.id && String(r.deleted) !== 'true')
    .map(r => ({ id: String(r.id), name: String(r.name), category: String(r.category), amount: num_(r.amount), day: Number(r.day) || 1, variable: String(r.variable) === 'true', k: sortKey_(r) }))
    .sort((a, b) => a.k - b.k);
}
function lvFixedSave_(f) {
  f = f || {};
  const name = String(f.name || '').trim().slice(0, 40);
  if (!name) throw new Error('no_name');
  const cats = lvCats_();
  const cat = cats.indexOf(f.category) >= 0 ? f.category : cats[cats.length - 1];
  const variable = !!f.variable;
  const amount = variable ? '' : moneyIn_(f.amount);
  if (!variable && !amount) throw new Error('bad_amount');
  const day = Math.min(28, Math.max(1, Math.round(Number(f.day) || 1)));
  const sh = sheet_('lv_fixed');
  if (f.id) {
    const r = rows_('lv_fixed').filter(x => String(x.id) === String(f.id))[0];
    if (!r) throw new Error('not_found');
    sh.getRange(r._row, 2, 1, 5).setValues([[name, cat, amount, String(day), String(variable)]]);
  } else {
    const max = rows_('lv_fixed').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
    sh.appendRow([Utilities.getUuid(), name, cat, amount, String(day), String(variable), 'false', String(max + 1), now_()]);
  }
  dirty_('lv_fixed');
  return lvConfig_();
}
function lvFixedDelete_(id) {
  const r = rows_('lv_fixed').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('lv_fixed').getRange(r._row, 7).setValue('true');
  dirty_('lv_fixed');
  return lvConfig_();
}

/** その月の固定費を明細に入れる（今月だけ・1回だけ。金額が変わるものは「金額待ち」で入れる） */
function lvEnsureFixed_(person, month) {
  if (month !== thisMonth_() || !featureOn_('lv')) return;
  const fixed = lvFixedList_();
  if (!fixed.length) return;
  const done = {};
  rows_('lv_entries').forEach(e => { if (e.fixed_id && fmtDate_(e.date).slice(0, 7) === month) done[String(e.fixed_id)] = true; });
  const todo = fixed.filter(f => !done[f.id]);
  if (!todo.length) return;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    dirty_('lv_entries');
    rows_('lv_entries').forEach(e => { if (e.fixed_id && fmtDate_(e.date).slice(0, 7) === month) done[String(e.fixed_id)] = true; });
    const esh = sheet_('lv_entries'), ish = sheet_('lv_items');
    todo.filter(f => !done[f.id]).forEach(f => {
      const id = Utilities.getUuid();
      const date = month + '-' + ('0' + f.day).slice(-2);
      const amt = f.variable ? 0 : f.amount;
      esh.appendRow([id, now_(), date, f.name, String(amt), 'auto', 'c', '固定費', 'false', now_(), f.id, f.variable ? 'true' : 'false']);
      ish.appendRow([id, '1', f.name, f.category, String(amt)]);
    });
    dirty_('lv_entries'); dirty_('lv_items');
  } finally { lock.releaseLock(); }
}

/* ---- 明細 ---- */
function lvToEntry_(e, its) {
  const items = its.sort((a, b) => Number(a.idx) - Number(b.idx)).map(r => ({ name: String(r.name), category: String(r.category), amount: Number(r.amount) }));
  return {
    id: String(e.id), date: fmtDate_(e.date), store: String(e.store), memo: String(e.memo), total: Number(e.total),
    inputBy: String(e.input_by), payer: String(e.payer || 'c'), createdAt: String(e.created_at), items: items,
    fixedId: String(e.fixed_id || ''), pending: String(e.pending) === 'true'
  };
}
function lvSave_(person, entry) {
  if (!entry || !entry.items || !entry.items.length) throw new Error('no_items');
  const cats = lvCats_();
  const items = entry.items.map((it, i) => {
    const amount = Math.round(Number(it.amount));
    if (!isFinite(amount) || amount === 0) throw new Error('bad_amount');
    return [null, String(i + 1), String(it.name || entry.memo || entry.store || '').slice(0, 100),
      cats.indexOf(it.category) >= 0 ? String(it.category) : String(it.category || 'その他').slice(0, 12), String(amount)];
  });
  const total = items.reduce((s, r) => s + Number(r[4]), 0);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(entry.date || '') ? entry.date : today_();
  const payer = ['c', 'k', 'm'].indexOf(entry.payer) >= 0 ? entry.payer : 'c';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const esh = sheet_('lv_entries'), ish = sheet_('lv_items');
    let id = entry.id;
    if (id) {
      const row = rows_('lv_entries').filter(r => String(r.id) === String(id))[0];
      if (!row) throw new Error('not_found');
      // 金額を入れたら「金額待ち」は外れる
      esh.getRange(row._row, 3, 1, 10).setValues([[date, String(entry.store || ''), String(total), String(row.input_by), payer, String(entry.memo || ''), 'false', now_(), String(row.fixed_id || ''), 'false']]);
      const s2 = sheet_('lv_items');
      rows_('lv_items').filter(r => String(r.entry_id) === String(id)).map(r => r._row).sort((a, b) => b - a).forEach(r => s2.deleteRow(r));
      dirty_('lv_items');
    } else {
      id = Utilities.getUuid();
      esh.appendRow([id, now_(), date, String(entry.store || ''), String(total), person, payer, String(entry.memo || ''), 'false', now_(), '', 'false']);
    }
    items.forEach(r => { r[0] = id; });
    ish.getRange(ish.getLastRow() + 1, 1, items.length, 5).setValues(items);
    dirty_('lv_entries'); dirty_('lv_items');
    return { id: id, total: total };
  } finally { lock.releaseLock(); }
}
function lvDelete_(id) {
  const row = rows_('lv_entries').filter(r => String(r.id) === String(id))[0];
  if (!row) throw new Error('not_found');
  sheet_('lv_entries').getRange(row._row, 9, 1, 2).setValues([['true', now_()]]);
  dirty_('lv_entries');
  return true;
}
function lvEntry_(id) {
  const e = rows_('lv_entries').filter(r => String(r.id) === String(id) && String(r.deleted) !== 'true')[0];
  if (!e) throw new Error('not_found');
  return lvToEntry_(e, rows_('lv_items').filter(r => String(r.entry_id) === String(id)));
}

/** 月ごと・費目ごとの使用額（全期間） */
function lvUsage_() {
  if (MEMO.lvUsage) return MEMO.lvUsage;
  const month = {};
  rows_('lv_entries').forEach(e => { if (String(e.deleted) !== 'true') month[String(e.id)] = fmtDate_(e.date).slice(0, 7); });
  const u = {};
  rows_('lv_items').forEach(r => {
    const mo = month[String(r.entry_id)]; if (!mo) return;
    u[mo] = u[mo] || { total: 0, cats: {} };
    const a = Number(r.amount) || 0;
    u[mo].total += a; u[mo].cats[String(r.category)] = (u[mo].cats[String(r.category)] || 0) + a;
  });
  MEMO.lvUsage = u;
  return u;
}

/** 貯金の「30万円の中から」の毎月の積立（その月に使える額から先に引く） */
function lvSavingsIn_(month) {
  return goalList_().filter(g => g.mode === 'monthly' && g.source === 'in' && !g.done && g.startMonth <= month)
    .reduce((s, g) => s + (g.monthly || 0), 0);
}

function getLvMonth_(person, month) {
  month = monthArg_(month);
  lvEnsureFixed_(person, month);
  const entries = rows_('lv_entries').filter(r => String(r.deleted) !== 'true' && fmtDate_(r.date).slice(0, 7) === month);
  const byId = {}; entries.forEach(e => { byId[e.id] = []; });
  rows_('lv_items').forEach(r => { if (byId[r.entry_id]) byId[r.entry_id].push(r); });
  const list = entries.map(e => lvToEntry_(e, byId[e.id])).sort((a, b) => (a.date + a.createdAt) < (b.date + b.createdAt) ? 1 : -1);
  const cats = lvCats_(), budgets = lvCatBudgets_();
  const usage = lvUsage_();
  const cur = usage[month] || { total: 0, cats: {} }, prev = usage[prevMonth_(month)] || { total: 0, cats: {} };
  const names = cats.slice(); Object.keys(cur.cats).forEach(c => { if (names.indexOf(c) < 0) names.push(c); });
  const catRows = names.map(c => ({ name: c, budget: num_(budgets[c]), spent: cur.cats[c] || 0, prev: prev.cats[c] || 0 }));
  // 直近6か月の推移
  const months = []; let mo = month; for (let i = 0; i < 6; i++) { months.unshift(mo); mo = prevMonth_(mo); }
  const trend = { months: months, total: months.map(x => (usage[x] || { total: 0 }).total), cats: {} };
  names.forEach(c => { trend.cats[c] = months.map(x => ((usage[x] || { cats: {} }).cats[c]) || 0); });
  const contrib = lvContrib_(month);
  const savingsIn = lvSavingsIn_(month);
  const usable = contrib.total - savingsIn;
  // 立て替え：自分のお金で払った分を、共通口座から返す
  const reimburse = { k: 0, m: 0 };
  list.forEach(e => { if (e.payer === 'k' || e.payer === 'm') reimburse[e.payer] += e.total; });
  const marks = lvMarks_(month);
  const mine = getIncome_(month, person);
  return {
    month: month, entries: list, cats: catRows, catNames: cats, trend: trend,
    spent: cur.total, prevSpent: prev.total, usable: usable, savingsIn: savingsIn, remaining: usable - cur.total,
    contrib: contrib, income: { mine: mine, entered: { k: !!getIncome_(month, 'k'), m: !!getIncome_(month, 'm') } },
    paid: { k: !!marks.paid_k, m: !!marks.paid_m }, reimburse: reimburse, settled: !!marks.settled,
    pending: list.filter(e => e.pending).length,
    surplus: month < thisMonth_() ? Math.max(0, usable - cur.total) : 0, surplusDone: goalSurplusDone_(month),
    people: PEOPLE
  };
}

/** 設定画面用 */
function lvConfig_() {
  return { categories: lvCats_(), catBudgets: lvCatBudgets_(), total: lvTotal_(thisMonth_()), fixed: lvFixedList_() };
}
function lvSaveCats_(names, renames) {
  const clean = (names || []).map(n => String(n).trim().slice(0, 12)).filter(Boolean).filter((n, i, a) => a.indexOf(n) === i).slice(0, 30);
  if (!clean.length) throw new Error('empty');
  setSetting_('lv_categories', JSON.stringify(clean));
  // 名前を変えた費目は、予算と固定費も付け替える（過去の明細の費目名はそのまま）
  const rn = renames || {}, b = lvCatBudgets_(), nb = {};
  Object.keys(b).forEach(k => { const to = rn[k] || k; if (clean.indexOf(to) >= 0) nb[to] = b[k]; });
  setSetting_('lv_cat_budgets', JSON.stringify(nb));
  const sh = sheet_('lv_fixed');
  rows_('lv_fixed').forEach(r => { if (r.id && rn[String(r.category)]) sh.getRange(r._row, 3).setValue(String(rn[String(r.category)])); });
  dirty_('lv_fixed');
  return lvConfig_();
}
function lvSetCatBudget_(cat, amount) {
  const b = lvCatBudgets_();
  const n = num_(amount);
  if (n == null || n === 0) delete b[cat]; else { if (n < 0 || n > 100000000) throw new Error('bad_amount'); b[cat] = n; }
  setSetting_('lv_cat_budgets', JSON.stringify(b));
  return lvConfig_();
}

/* ========== 買い物リスト ========== */
function shopList_() {
  const all = rows_('shop_items').filter(r => r.id);
  const items = all.filter(r => String(r.deleted) !== 'true').map(r => ({
    id: String(r.id), name: String(r.name), note: String(r.note), by: String(r.by),
    assignee: ['k', 'm', 'b'].indexOf(String(r.assignee)) >= 0 ? String(r.assignee) : '',
    done: String(r.done) === 'true', k: sortKey_(r)
  })).sort((a, b) => ((a.done) - (b.done)) || (a.k - b.k));
  // よく買う物：買った履歴（片付け済みも含む）から数え、今リストにある物は除く
  const inList = {};
  items.forEach(i => { if (!i.done) inList[i.name.trim().toLowerCase()] = true; });
  const freq = {};
  all.forEach(r => {
    if (!(String(r.done) === 'true' || String(r.done_at || ''))) return;
    const name = String(r.name || '').trim();
    if (!name || inList[name.toLowerCase()]) return;
    const f = freq[name] || { name: name, count: 0, note: String(r.note || ''), assignee: ['k', 'm', 'b'].indexOf(String(r.assignee)) >= 0 ? String(r.assignee) : '' };
    f.count++; freq[name] = f;
  });
  const frequent = Object.keys(freq).map(k => freq[k]).filter(f => f.count >= 2)
    .sort((a, b) => b.count - a.count).slice(0, 8);
  return { items: items, frequent: frequent, people: PEOPLE };
}
/** fliphomeのクイック追加用：名前だけ受け取り、shop と同じ形（items）を返す */
function shopAdd_(person, name, note) {
  return shopSave_(person, { name: name, note: note || '' });
}
function shopSave_(person, it) {
  it = it || {};
  const name = String(it.name || '').trim().slice(0, 40);
  if (!name) throw new Error('no_name');
  const note = String(it.note || '').trim().slice(0, 60);
  const assignee = ['k', 'm', 'b'].indexOf(it.assignee) >= 0 ? it.assignee : '';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_('shop_items');
    let id = it.id;
    if (id) {
      const r = rows_('shop_items').filter(x => String(x.id) === String(id))[0];
      if (!r) throw new Error('not_found');
      sh.getRange(r._row, 2, 1, 2).setValues([[name, note]]);
      sh.getRange(r._row, 11).setValue(est ? String(est) : '');
      if (it.est !== undefined) sh.getRange(r._row, 11).setValue(est ? String(est) : '');
      if (it.assignee !== undefined) sh.getRange(r._row, 10).setValue(assignee);
    } else {
      id = Utilities.getUuid();
      const max = rows_('shop_items').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
      sh.appendRow([id, name, note, person, now_(), 'false', '', String(max + 1), 'false', assignee]);
    }
    dirty_('shop_items');
    const out = shopList_(); out.savedId = id;
    return out;
  } finally { lock.releaseLock(); }
}
/** ids の品を「買った」（done=true）か「まだ」にする。まとめて渡せる（レシートの読み取りから） */
function shopDone_(ids, done) {
  ids = (ids || []).map(String);
  const sh = sheet_('shop_items');
  rows_('shop_items').forEach(r => { if (ids.indexOf(String(r.id)) >= 0) sh.getRange(r._row, 6, 1, 2).setValues([[done ? 'true' : 'false', done ? now_() : '']]); });
  dirty_('shop_items');
  return shopList_();
}
function shopDelete_(ids) {
  ids = (ids || []).map(String);
  const sh = sheet_('shop_items');
  rows_('shop_items').forEach(r => { if (ids.indexOf(String(r.id)) >= 0) sh.getRange(r._row, 9).setValue('true'); });
  dirty_('shop_items');
  return shopList_();
}
function shopOrder_(ids) {
  ids = (ids || []).map(String).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 500);
  const rows = rows_('shop_items').filter(r => r.id && ids.indexOf(String(r.id)) >= 0);
  if (rows.length !== ids.length) throw new Error('not_found');
  const keys = rows.map(sortKey_).sort((a, b) => a - b);
  for (let i = 1; i < keys.length; i++) if (keys[i] <= keys[i - 1]) keys[i] = keys[i - 1] + 1;
  const sh = sheet_('shop_items');
  ids.forEach((id, i) => { const r = rows.filter(x => String(x.id) === id)[0]; sh.getRange(r._row, 8).setValue(String(keys[i])); });
  dirty_('shop_items');
  return shopList_();
}


/* ========== 行きたい店・デート候補 ==========
   位置情報は使わない。行ったら記録（entry）と紐付けて「行った」にする。 */
function wishList_() {
  const items = rows_('wishes').filter(r => r.id && String(r.deleted) !== 'true').map(r => ({
    id: String(r.id), name: String(r.name), note: String(r.note), by: String(r.by),
    done: String(r.done) === 'true', doneAt: String(r.done_at || ''), entryId: String(r.entry_id || ''), est: num_(r.est) || 0, k: sortKey_(r)
  })).sort((a, b) => ((a.done) - (b.done)) || (a.k - b.k));
  return { items: items, people: PEOPLE };
}
function wishSave_(person, it) {
  it = it || {};
  const name = String(it.name || '').trim().slice(0, 60);
  if (!name) throw new Error('no_name');
  const note = String(it.note || '').trim().slice(0, 120);
  const est = Math.max(0, Math.round(Number(it.est) || 0));
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_('wishes');
    let id = it.id;
    if (id) {
      const r = rows_('wishes').filter(x => String(x.id) === String(id))[0];
      if (!r) throw new Error('not_found');
      sh.getRange(r._row, 2, 1, 2).setValues([[name, note]]);
      sh.getRange(r._row, 11).setValue(est ? String(est) : '');
    } else {
      id = Utilities.getUuid();
      const max = rows_('wishes').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
      sh.appendRow([id, name, note, person, now_(), 'false', '', '', 'false', String(max + 1), est ? String(est) : '']);
    }
    dirty_('wishes');
    const out = wishList_(); out.savedId = id;
    return out;
  } finally { lock.releaseLock(); }
}
function wishDelete_(id) {
  const r = rows_('wishes').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('wishes').getRange(r._row, 9).setValue('true');
  dirty_('wishes');
  return wishList_();
}
function wishDone_(id, done, entryId) {
  const r = rows_('wishes').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('wishes').getRange(r._row, 6, 1, 3).setValues([[done ? 'true' : 'false', done ? now_() : '', done ? String(entryId || '') : '']]);
  dirty_('wishes');
  return wishList_();
}

/* ========== 定番の支出（ワンタップ登録）・共有メモ ==========
   定番は店・金額・カテゴリ・負担者を覚えておき、画面で押すと下書きになる。
   共有メモは買い物リストとは別の伝言用。どちらも2人で共有する。 */
function templateList_() {
  const items = rows_('templates').filter(r => r.id && String(r.deleted) !== 'true').map(r => ({
    id: String(r.id), name: String(r.name), store: String(r.store), amount: num_(r.amount) || 0,
    category: String(r.category), who: String(r.who), by: String(r.by), k: sortKey_(r)
  })).sort((a, b) => a.k - b.k);
  return { items: items, people: PEOPLE };
}
function templateSave_(person, it) {
  it = it || {};
  const name = String(it.name || '').trim().slice(0, 60);
  const amount = Math.round(Number(it.amount) || 0);
  if (!name || !amount) throw new Error('no_name');
  const store = String(it.store || name).trim().slice(0, 60);
  const category = String(it.category || 'その他').trim().slice(0, 30);
  const who = ['k', 'm', 'b'].indexOf(it.who) >= 0 ? it.who : 'b';
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = sheet_('templates');
    let id = it.id;
    if (id) {
      const r = rows_('templates').filter(x => String(x.id) === String(id))[0];
      if (!r) throw new Error('not_found');
      sh.getRange(r._row, 2, 1, 5).setValues([[name, store, String(amount), category, who]]);
    } else {
      id = Utilities.getUuid();
      const max = rows_('templates').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
      sh.appendRow([id, name, store, String(amount), category, who, person, now_(), 'false', String(max + 1)]);
    }
    dirty_('templates');
    const out = templateList_(); out.savedId = id;
    return out;
  } finally { lock.releaseLock(); }
}
function templateDelete_(id) {
  const r = rows_('templates').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('templates').getRange(r._row, 9).setValue('true');
  dirty_('templates');
  return templateList_();
}
function memoList_() {
  const items = rows_('memos').filter(r => r.id && String(r.deleted) !== 'true').map(r => ({
    id: String(r.id), text: String(r.text), by: String(r.by), createdAt: String(r.created_at)
  })).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1).slice(0, 30);
  return { items: items, people: PEOPLE };
}
function memoSave_(person, text) {
  const t = String(text || '').trim().slice(0, 300);
  if (!t) throw new Error('no_name');
  sheet_('memos').appendRow([Utilities.getUuid(), t, person, now_(), 'false']);
  dirty_('memos');
  return memoList_();
}
function memoDelete_(id) {
  const r = rows_('memos').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('memos').getRange(r._row, 5).setValue('true');
  dirty_('memos');
  return memoList_();
}

/* ========== ルーレット ==========
   項目は2人で共有し、セットごとに分ける。重み（1〜5）で出やすさを変えられる。
   プリセットは初回だけ初期値として入れ、その後は普通の項目として編集・削除できる。
   「行きたい店」セットは画面側で wishes から作るので、ここには保存しない。 */
const ROULETTE_PRESETS = [
  ['食べ物', ['ラーメン', '寿司', '焼肉', 'カレー', 'パスタ', '中華', 'カフェ', '家で作る']],
  ['休日の過ごし方', ['映画', '散歩', '温泉・銭湯', '買い物', '家でゆっくり', 'ドライブ', '公園', '食べ歩き']],
  ['家事はどっち', ['こうへい', 'まあり']]
];
function rouletteSeed_() {
  if (rows_('roulette_items').length) return; // 1件でもあれば初期値は入れ直さない（全部消しても復活しない）
  const sh = sheet_('roulette_items');
  let sort = 0;
  ROULETTE_PRESETS.forEach(function (set) {
    set[1].forEach(function (name) {
      sh.appendRow([Utilities.getUuid(), set[0], name, '1', '', now_(), 'false', String(++sort)]);
    });
  });
  dirty_('roulette_items');
}
function rouletteList_() {
  rouletteSeed_();
  const items = rows_('roulette_items').filter(r => r.id && String(r.deleted) !== 'true').map(r => ({
    id: String(r.id), setName: String(r.set_name), name: String(r.name),
    weight: Math.max(1, Math.min(5, Math.round(num_(r.weight) || 1))), by: String(r.by), k: sortKey_(r)
  })).sort((a, b) => a.k - b.k);
  const history = rows_('roulette_history').filter(r => r.id && String(r.deleted) !== 'true').map(r => ({
    id: String(r.id), setName: String(r.set_name), result: String(r.result), by: String(r.by), createdAt: String(r.created_at)
  })).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1).slice(0, 20);
  return { items: items, history: history, people: PEOPLE };
}
function rouletteSave_(person, it) {
  it = it || {};
  const setName = String(it.setName || '').trim().slice(0, 30);
  const name = String(it.name || '').trim().slice(0, 60);
  if (!setName || !name) throw new Error('no_name');
  const weight = Math.max(1, Math.min(5, Math.round(Number(it.weight) || 1)));
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    rouletteSeed_();
    const sh = sheet_('roulette_items');
    let id = it.id;
    if (id) {
      const r = rows_('roulette_items').filter(x => String(x.id) === String(id))[0];
      if (!r) throw new Error('not_found');
      sh.getRange(r._row, 2, 1, 3).setValues([[setName, name, String(weight)]]);
    } else {
      id = Utilities.getUuid();
      const max = rows_('roulette_items').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
      sh.appendRow([id, setName, name, String(weight), person, now_(), 'false', String(max + 1)]);
    }
    dirty_('roulette_items');
    const out = rouletteList_(); out.savedId = id;
    return out;
  } finally { lock.releaseLock(); }
}
function rouletteDelete_(id) {
  const r = rows_('roulette_items').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('roulette_items').getRange(r._row, 7).setValue('true');
  dirty_('roulette_items');
  return rouletteList_();
}
function rouletteSetDelete_(setName) {
  const name = String(setName || '').trim();
  const sh = sheet_('roulette_items');
  rows_('roulette_items').forEach(r => { if (String(r.set_name) === name) sh.getRange(r._row, 7).setValue('true'); });
  dirty_('roulette_items');
  return rouletteList_();
}
/** 「これにする」で決めた結果を履歴に残す（直近20件を画面に出す） */
function rouletteResult_(person, setName, result) {
  const s = String(setName || '').trim().slice(0, 30);
  const r = String(result || '').trim().slice(0, 60);
  if (!s || !r) throw new Error('no_name');
  sheet_('roulette_history').appendRow([Utilities.getUuid(), s, r, person, now_(), 'false']);
  dirty_('roulette_history');
  return rouletteList_();
}

/* ========== 貯金の目標 ==========
   積み立て方：monthly＝毎月決まった額（source: in＝生活費の合計の中から / out＝合計とは別に）、surplus＝生活費の余りを入れる。
   ここは記録だけで、実際のお金は動かさない。 */
function goalList_() {
  if (MEMO.goals) return MEMO.goals;
  const moves = {};
  rows_('goal_moves').forEach(m => { if (String(m.deleted) !== 'true') (moves[String(m.goal_id)] = moves[String(m.goal_id)] || []).push(m); });
  MEMO.goals = rows_('goals').filter(r => r.id && String(r.deleted) !== 'true').map(r => {
    const ms = (moves[String(r.id)] || []).map(m => ({ id: String(m.id), month: ym_(m.month), amount: Number(m.amount), kind: String(m.kind), by: String(m.by), memo: String(m.memo), createdAt: String(m.created_at) }))
      .sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    const saved = ms.reduce((s, m) => s + m.amount, 0);
    const target = num_(r.target) || 0;
    return { id: String(r.id), name: String(r.name), target: target, due: r.due ? ym_(r.due) : '', mode: String(r.mode) === 'surplus' ? 'surplus' : 'monthly',
      monthly: num_(r.monthly) || 0, source: String(r.source) === 'out' ? 'out' : 'in', startMonth: r.start_month ? ym_(r.start_month) : thisMonth_(),
      saved: saved, done: target > 0 && saved >= target, moves: ms, k: sortKey_(r) };
  }).sort((a, b) => a.k - b.k);
  return MEMO.goals;
}
/** 毎月の積立を、その月の分だけ自動で記録する（今月まで・1回だけ） */
function goalEnsureMonthly_(person) {
  if (!featureOn_('goal')) return;
  const month = thisMonth_();
  const todo = goalList_().filter(g => g.mode === 'monthly' && g.monthly > 0 && !g.done && g.startMonth <= month && !g.moves.some(m => m.kind === 'monthly' && m.month === month));
  if (!todo.length) return;
  const sh = sheet_('goal_moves');
  todo.forEach(g => sh.appendRow([Utilities.getUuid(), g.id, month, String(g.monthly), 'monthly', 'auto', now_(), '毎月の積立', 'false']));
  dirty_('goal_moves'); delete MEMO.goals;
}
function goals_(person) {
  goalEnsureMonthly_(person);
  return { goals: goalList_(), people: PEOPLE };
}
function goalSave_(person, g) {
  g = g || {};
  const name = String(g.name || '').trim().slice(0, 30);
  if (!name) throw new Error('no_name');
  const target = moneyIn_(g.target);
  const due = /^\d{4}-\d{2}$/.test(g.due || '') ? g.due : '';
  const mode = g.mode === 'surplus' ? 'surplus' : 'monthly';
  const monthly = mode === 'monthly' ? moneyIn_(g.monthly) : '';
  const source = g.source === 'out' ? 'out' : 'in';
  const sh = sheet_('goals');
  if (g.id) {
    const r = rows_('goals').filter(x => String(x.id) === String(g.id))[0];
    if (!r) throw new Error('not_found');
    sh.getRange(r._row, 2, 1, 6).setValues([[name, target, due, mode, monthly, source]]);
  } else {
    const max = rows_('goals').filter(x => x.id).reduce((m, x) => Math.max(m, sortKey_(x)), 0);
    sh.appendRow([Utilities.getUuid(), name, target, due, mode, monthly, source, now_(), String(max + 1), 'false', thisMonth_(), person]);
  }
  dirty_('goals'); delete MEMO.goals;
  return goals_(person);
}
function goalDelete_(person, id) {
  const r = rows_('goals').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('goals').getRange(r._row, 10).setValue('true');
  dirty_('goals'); delete MEMO.goals;
  return goals_(person);
}
/** 手で足す（プラス）・取り崩す（マイナス） */
function goalMove_(person, goalId, amount, memo) {
  const n = num_(amount);
  if (n == null || n === 0 || Math.abs(n) > 100000000) throw new Error('bad_amount');
  if (!goalList_().some(g => g.id === String(goalId))) throw new Error('not_found');
  sheet_('goal_moves').appendRow([Utilities.getUuid(), String(goalId), thisMonth_(), String(n), n > 0 ? 'manual' : 'withdraw', person, now_(), String(memo || '').slice(0, 60), 'false']);
  dirty_('goal_moves'); delete MEMO.goals;
  return goals_(person);
}
function goalMoveDelete_(person, id) {
  const r = rows_('goal_moves').filter(x => String(x.id) === String(id))[0];
  if (!r) throw new Error('not_found');
  sheet_('goal_moves').getRange(r._row, 9).setValue('true');
  dirty_('goal_moves'); delete MEMO.goals;
  return goals_(person);
}
function goalSurplusDone_(month) { return rows_('goal_moves').some(m => String(m.deleted) !== 'true' && String(m.kind) === 'surplus' && ym_(m.month) === month) || lvMarks_(month).surplus_skip === true; }
/** 生活費の余りを目標に振り分ける（alloc {目標id: 金額}。合計は余り以下） */
function goalSurplus_(person, month, alloc) {
  month = monthArg_(month);
  const d = getLvMonth_(person, month);
  const ids = Object.keys(alloc || {});
  const sum = ids.reduce((s, k) => s + (num_(alloc[k]) || 0), 0);
  if (sum <= 0 || sum > d.surplus) throw new Error('bad_amount');
  const goals = goalList_();
  const sh = sheet_('goal_moves');
  ids.forEach(k => {
    const n = num_(alloc[k]) || 0;
    if (n <= 0) return;
    if (!goals.some(g => g.id === k)) throw new Error('not_found');
    sh.appendRow([Utilities.getUuid(), k, month, String(n), 'surplus', person, now_(), month + 'の余り', 'false']);
  });
  dirty_('goal_moves'); delete MEMO.goals;
  return getLvMonth_(person, month);
}

/* ========== 予定表 ==========
   その日に予定があるかを見る用。通知やスマホのカレンダーへの書き出しはしない。
   日付は文字のまま置く（表が日付に変えても fmtDate_ で戻す）。時刻は0時からの分（空＝終日）。 */
function calEvent_(r) {
  const mi = num_(r.minute);
  return { id: String(r.id), date: fmtDate_(r.date), end: r.end ? fmtDate_(r.end) : '', minute: mi == null ? null : mi,
    title: String(r.title), who: String(r.who || 'b'), by: String(r.by), memo: String(r.memo || '') };
}
function calList_(month) {
  if (!/^\d{4}-\d{2}$/.test(String(month || ''))) month = thisMonth_();
  // 前後の月にはみ出る週も出すので、前の月の頭から次の月の末までを返す
  const p = month.split('-').map(Number);
  const from = Utilities.formatDate(new Date(p[0], p[1] - 2, 1), TZ, 'yyyy-MM-dd');
  const to = Utilities.formatDate(new Date(p[0], p[1] + 1, 0), TZ, 'yyyy-MM-dd');
  const list = rows_('cal_events').filter(r => r.id && String(r.deleted) !== 'true').map(calEvent_)
    .filter(e => e.date <= to && (e.end || e.date) >= from)
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.minute == null ? -1 : a.minute) - (b.minute == null ? -1 : b.minute));
  const today = today_();
  const next = rows_('cal_events').filter(r => r.id && String(r.deleted) !== 'true').map(calEvent_)
    .filter(e => (e.end || e.date) >= today)
    .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.minute == null ? -1 : a.minute) - (b.minute == null ? -1 : b.minute)).slice(0, 5);
  return { month: month, events: list, next: next, today: today, people: PEOPLE };
}
function calSave_(person, ev, month) {
  ev = ev || {};
  const title = String(ev.title || '').trim().slice(0, 60);
  if (!title) throw new Error('no_title');
  const date = String(ev.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('bad_date');
  let end = String(ev.end || '');
  if (end && (!/^\d{4}-\d{2}-\d{2}$/.test(end) || end <= date)) end = '';
  const mi = num_(ev.minute);
  const minute = mi == null || mi < 0 || mi >= 1440 ? '' : Math.round(mi);
  const who = ['b', 'k', 'm'].indexOf(String(ev.who)) >= 0 ? String(ev.who) : 'b';
  const memo = String(ev.memo || '').trim().slice(0, 200);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  let id;
  try {
    const sh = sheet_('cal_events'), t = now_();
    const cur = ev.id ? rows_('cal_events').find(r => String(r.id) === String(ev.id)) : null;
    if (cur) {
      id = String(cur.id);
      sh.getRange(cur._row, 2, 1, 7).setValues([[date, end, minute, title, who, String(cur.by), memo]]);
      sh.getRange(cur._row, 10).setValue(t);
    } else {
      id = Utilities.getUuid();
      sh.appendRow([id, date, end, minute, title, who, person, memo, t, t, 'false']);
    }
    dirty_('cal_events');
  } finally { lock.releaseLock(); }
  const out = calList_(month || date.slice(0, 7)); out.savedId = id;
  return out;
}
function calDelete_(id, month) {
  const sh = sheet_('cal_events');
  const r = rows_('cal_events').find(x => String(x.id) === String(id));
  if (r) { sh.getRange(r._row, 11).setValue('true'); dirty_('cal_events'); }
  return calList_(month);
}

/* ========== 引っ越し：間取り図 ==========
   画像は表のセルに分けて入れる（1セル5万文字までなので4万文字ずつ）。Googleドライブの許可は使わない。 */
const PLAN_CHUNK = 40000;
function planGet_() {
  const meta = jsonSetting_('plan_meta', null);
  if (!meta) return { plan: null };
  const parts = rows_('plan_img').filter(r => r.idx !== '' && r.idx != null).sort((a, b) => Number(a.idx) - Number(b.idx)).map(r => String(r.data));
  const g = jsonSetting_('plan_geo', null);
  return { plan: meta, data: parts.join(''), geo: g && String(g.ver) === String(meta.ver) ? g : null };
}
function planSave_(person, image, mime) {
  image = String(image || '');
  if (!image || image.length > 3000000 || !/^[A-Za-z0-9+/=]+$/.test(image)) throw new Error('bad_image');
  mime = /^image\/(jpeg|png|webp)$/.test(String(mime)) ? String(mime) : 'image/jpeg';
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_('plan_img');
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, 2).clearContent();
    const rows = [];
    for (let i = 0; i * PLAN_CHUNK < image.length; i++) rows.push([i, image.slice(i * PLAN_CHUNK, (i + 1) * PLAN_CHUNK)]);
    sh.getRange(2, 1, rows.length, 2).setNumberFormat('@').setValues(rows);
    dirty_('plan_img');
    const meta = { mime: mime, at: now_(), by: person, ver: Utilities.getUuid().slice(0, 8), size: image.length };
    setSetting_('plan_meta', JSON.stringify(meta));
    return { plan: meta };
  } finally { lock.releaseLock(); }
}
/* 今の間取り図（2026-11-29に登録した図）の縮尺。物差しで測った「洋室(3)の左の壁〜リビングの右の壁＝約5.95m」から出した、
   画像の横幅が実際に何mmか。差し替えた図には使わない（登録日で見分ける） */
const PLAN_FIXED_SCALE = { before: '2026-12-04', wmm: 6324 };
function planLayout_() {
  const meta = jsonSetting_('plan_meta', null), l = jsonSetting_('plan_layout', null);
  if (!meta) return l;
  // 以前に画面の「縮尺」で入れた値（ずれていた）があっても、物差しで測った縮尺に置き換える。
  // 置き換えたあと（fixed）に画面で縮尺をやり直した場合は、そちらを使う
  const fixedDone = l && l.ver === meta.ver && l.fixed;
  if (!fixedDone && String(meta.at || '') < PLAN_FIXED_SCALE.before) {
    const furniture = l && l.furniture ? (l.ver === meta.ver ? l.furniture : l.furniture.map(x => Object.assign({}, x, { x: -1, y: -1 }))) : [];
    return { ver: meta.ver, scale: 0, wmm: PLAN_FIXED_SCALE.wmm, furniture: furniture, fixed: true };
  }
  return l;
}
/** 縮尺と家具の置き場所（2人で同じものを見る。最後に保存した方が残る） */
function planLayoutSave_(layout) {
  layout = layout || {};
  // 古い間取り図のまま開いていた画面からの保存は受け付けない（差し替え後の縮尺を消さないため）
  const meta = jsonSetting_('plan_meta', null);
  if (meta && String(layout.ver || '') !== String(meta.ver)) return { layout: jsonSetting_('plan_layout', null), stale: true };
  const f = (Array.isArray(layout.furniture) ? layout.furniture : []).slice(0, 80).map(x => ({
    id: String(x.id || '').slice(0, 40), name: String(x.name || '').slice(0, 20),
    w: Math.max(1, Math.min(2000, Number(x.w) || 0)), d: Math.max(1, Math.min(2000, Number(x.d) || 0)),
    h: Math.max(0, Math.min(400, Math.round(Number(x.h) || 0))),
    x: Number(x.x) || 0, y: Number(x.y) || 0, rot: Number(x.rot) === 90 ? 90 : 0, c: Number(x.c) || 0 }));
  const sc = Number(layout.scale), wmm = Number(layout.wmm);
  const out = { ver: String(layout.ver || '').slice(0, 20), scale: sc > 0 && sc < 1000 ? sc : 0, wmm: wmm > 0 && wmm < 200000 ? wmm : 0, furniture: f, at: now_(), fixed: !!layout.fixed };
  const txt = JSON.stringify(out);
  if (txt.length > 45000) throw new Error('too_many');
  setSetting_('plan_layout', txt);
  return { layout: out };
}
/* 立体の間取り（壁・ドア・窓の位置）。図面ごとに作るので、図面の版（ver）が同じときだけ使う。
   取り込みは1回だけ：暗号にした図面と壁のデータを読み、鍵で戻して登録する（図面そのものは公開の場所に置かない） */
function planImport3d_(key) {
  key = String(key || '');
  if (key.length < 16) throw new Error('bad_key');
  const enc = Utilities.base64Decode(UrlFetchApp.fetch('https://iwasaki09.github.io/futaribun/gas/plan3d.enc').getContentText().trim());
  const out = new Array(enc.length);
  for (let i = 0, n = 0; i < enc.length; i += 32, n++) {
    const ks = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key + ':' + n, Utilities.Charset.UTF_8);
    for (let j = 0; j < 32 && i + j < enc.length; j++) { const v = (enc[i + j] ^ ks[j]) & 255; out[i + j] = v > 127 ? v - 256 : v; }
  }
  const pack = JSON.parse(Utilities.newBlob(out).getDataAsString('UTF-8'));
  if (!pack || !pack.image || !pack.geo) throw new Error('bad_pack');
  // 置いてある家具を、新しい図面の同じ場所へ移す
  const oldMeta = jsonSetting_('plan_meta', null), oldL = planLayout_();
  const mp = pack.map || null;
  const furn = (oldL && oldL.furniture ? oldL.furniture : []).map(f => {
    const g = Object.assign({}, f);
    if (mp && oldMeta && oldL.ver === oldMeta.ver && f.x >= 0) { g.x = mp.nx + (f.x - mp.ox) * mp.sx; g.y = mp.ny + (f.y - mp.oy) * mp.sy; }
    else { g.x = -1; g.y = -1; }
    return g;
  });
  const r = planSave_('k', pack.image, pack.mime || 'image/jpeg');
  const geo = Object.assign({}, pack.geo, { ver: r.plan.ver });
  setSetting_('plan_geo', JSON.stringify(geo));
  const saved = planLayoutSave_({ ver: r.plan.ver, scale: 0, wmm: pack.wmm, furniture: furn, fixed: true });
  return { plan: r.plan, furniture: saved.layout.furniture.length, geoWalls: (geo.walls || []).length };
}
function planDelete_() {
  const sh = sheet_('plan_img'), last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, 2).clearContent();
  dirty_('plan_img');
  setSetting_('plan_meta', '');
  return { plan: null };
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
/** 月（yyyy-MM）。表が「2026-11」を日付に変えて保存していても、月の文字に戻す */
function ym_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM') : String(v == null ? '' : v).slice(0, 7); }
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

/* ふたりぶん — 画面（GitHub Pages）。データは GAS の API（config.js の API_URL） */
'use strict';

const API_URL = window.FUTARIBUN_API_URL;
const $app = document.getElementById('app');
const S = {
  token: lsGet('fb_token'), me: lsGet('fb_me'), people: { k: 'こうへい', m: 'まあり' },
  screen: 'home', month: thisMonth(), summary: null, monthData: null, settings: null,
  draft: null, draftId: null, entry: null, manual: null, filter: 'all', backTo: 'home', searchQ: '', searchResults: null,
  move: null, moveCat: '家具家電', moveItemId: '', moveForm: null, candForm: null,
  review: null, reviewMonth: '', suggest: null, wish: null, shopDraftId: '', wishDraftId: '', templates: null, memos: null,
  roulette: null, roulSet: '', roulBudgetOnly: false, roulResult: null, mapLayer: ''
};

/* ---------- 小物 ---------- */
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
/** 前回の表示を覚えておき、開いた瞬間に出す（裏で最新に入れ替える） */
function cacheGet(k) { try { return JSON.parse(lsGet('fb_c_' + k) || 'null'); } catch (e) { return null; } }
function cacheSet(k, v) { lsSet('fb_c_' + k, JSON.stringify(v)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function yen(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('ja-JP'); }
function pad(n) { return String(n).padStart(2, '0'); }
function today() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function thisMonth() { return today().slice(0, 7); }
function monthLabel(m) { const p = m.split('-'); return p[0] + '年' + Number(p[1]) + '月'; }
function shiftMonth(m, d) { const p = m.split('-').map(Number); const t = new Date(p[0], p[1] - 1 + d, 1); return t.getFullYear() + '-' + pad(t.getMonth() + 1); }
function md(dt) { const p = dt.split('-'); return Number(p[1]) + '/' + Number(p[2]); }
function wd(dt) { const p = dt.split('-').map(Number); return '日月火水木金土'[new Date(p[0], p[1] - 1, p[2]).getDay()]; }
function daysLeft() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate(); }
function pct(a, b) { return b > 0 ? Math.max(0, Math.min(100, a / b * 100)) : 0; }
function nm(p) { return S.people[p] || ''; }
function isStandalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent); }
function isIOSChrome() { return isIOS() && /CriOS/.test(navigator.userAgent); }
function isAndroid() { return /Android/.test(navigator.userAgent); }

const ICON = {
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  cam: c => '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  pen: c => '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  photo: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2F6FD6" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.8"/><path d="M20 15l-5-5-9 9"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A8E94" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/></svg>',
  home: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 11l8-7 8 7v9H4z"/></svg>',
  chart: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
  box: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/></svg>',
  grid: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  bag: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  gear: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  cal: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  dice: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8.5" cy="8.5" r="1.4" fill="' + c + '" stroke="none"/><circle cx="15.5" cy="15.5" r="1.4" fill="' + c + '" stroke="none"/><circle cx="15.5" cy="8.5" r="1.4" fill="' + c + '" stroke="none"/><circle cx="8.5" cy="15.5" r="1.4" fill="' + c + '" stroke="none"/></svg>',
  map: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
  menu: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  up: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
};

const ERR = {
  too_many: '何度もまちがえたため、10分ほど待ってからやり直してください。',
  not_registered: 'この端末は登録されていません。',
  bad_invite: '招待リンクの期限が切れているか、すでに使われています。もう一度リンクを作ってもらってください。',
  unreadable: 'うまく読み取れませんでした。',
  no_api_key: '読み取り機能の準備がまだです（APIキー未設定）。',
  api_key_invalid: '読み取り機能のキーが無効です。',
  api_no_credit: '読み取り機能のクレジットが足りません。',
  api_error: '読み取りサービスにつながりませんでした。',
  draft_expired: '読み取り結果の有効期限（6時間）が切れました。もう一度読み取ってください。',
  network: '通信できませんでした。電波の良い場所でもう一度お試しください。',
  not_found: 'すでに削除されています。画面を開き直してください。',
  bad_url: 'リンクの形が正しくありません。',
  no_name: '名前を入れてください。',
  bad_amount: '金額が正しくありません。',
  duplicate_entry: '同じ日付・店・金額の記録が既にあります。',
  bad_feature: 'この機能はまだ使えません（サーバー側の反映待ちです）。'
};
function errMsg(e) { const k = String(e && e.message || e); return ERR[k] || ('エラー：' + k); }

/* ---------- API ---------- */
async function api(name, payload) {
  let res;
  try {
    res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ api: name, token: S.token }, payload || {})) });
  } catch (e) { throw new Error('network'); }
  let j;
  try { j = await res.json(); } catch (e) { throw new Error('network'); }
  if (!j.ok) {
    if (j.error === 'not_registered') { lsSet('fb_token', null); S.token = null; }
    throw new Error(j.error);
  }
  return j.data;
}

/* ---------- オフライン入力の預かり ----------
   通信できないときの交際費の保存は端末に預かり、復帰したら自動で送る。
   clientId を付けるので、サーバー側で二重保存にならない。 */
function pendingList() { try { return JSON.parse(lsGet('fb_pending') || '[]'); } catch (e) { return []; } }
function pendingSet(list) { lsSet('fb_pending', list.length ? JSON.stringify(list) : null); }
function pendingAdd(entry) {
  const list = pendingList();
  entry.clientId = entry.clientId || ('c' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36));
  list.push({ entry: entry, at: new Date().toISOString(), error: '' });
  pendingSet(list);
  return entry.clientId;
}
let flushing = false;
async function flushPending(showToast) {
  if (flushing || !S.token) return;
  const list = pendingList();
  if (!list.length) return;
  flushing = true;
  let sent = 0;
  try {
    while (list.length) {
      const head = list[0];
      try {
        await api('save', { entry: head.entry });
        list.shift(); pendingSet(list); sent++;
      } catch (e) {
        if (String(e.message) === 'duplicate_entry' && !head.entry.force) {
          head.error = 'duplicate_entry'; pendingSet(list); break; // 本人の確認が要るので止める
        }
        if (String(e.message) === 'network') break; // まだつながらない
        head.error = String(e.message); pendingSet(list); break;
      }
    }
  } finally { flushing = false; }
  if (sent && showToast !== false) toast('預かっていた記録 ' + sent + '件を保存しました');
  if (sent && (S.screen === 'home' || S.screen === 'top')) go(S.screen);
  else if (S.screen === 'home' && S.summary) drawHome(S.summary);
}
function pendingBanner() {
  const list = pendingList();
  if (!list.length) return '';
  const conflict = list.some(x => x.error === 'duplicate_entry');
  return '<button class="card pad between" data-act="pending" style="border:1.5px solid #F0A060;text-align:left;width:100%;color:var(--ink)">' +
    '<span class="col" style="gap:2px"><span class="b s14">送信待ちの記録 ' + list.length + '件</span>' +
    '<span class="s12 sub">' + (conflict ? '同じ記録がありそうなものがあります。押して確認してください' : '通信が戻ると自動で保存します。押すと今すぐ試します') + '</span></span>' +
    '<span class="sub" style="font-size:18px">›</span></button>';
}
function openPending() {
  const list = pendingList();
  if (!list.length) { toast('送信待ちの記録はありません'); return; }
  const label = x => {
    const e = x.entry, total = (e.items || []).reduce((a, it) => a + (Number(it.amount) || 0), 0);
    return esc(e.store || e.memo || (e.items[0] && e.items[0].name) || '記録') + '　' + yen(total) + '（' + esc(e.date || '') + '）' +
      (x.error === 'duplicate_entry' ? '<br><span style="color:var(--red)">同じ日付・店・金額の記録が既にあります</span>' : '');
  };
  const d = dialog('<div class="b s15">送信待ちの記録</div>' +
    list.map((x, i) => '<div class="col" style="gap:6px;border:1px solid var(--border);border-radius:12px;padding:10px"><span class="s13">' + label(x) + '</span>' +
      '<div class="row" style="gap:8px">' +
      (x.error === 'duplicate_entry' ? '<button class="btn sm primary" data-pforce="' + i + '" style="flex:1">このまま保存</button>' : '') +
      '<button class="btn sm ghost" data-pdel="' + i + '" style="flex:1">預かりを消す</button></div></div>').join('') +
    '<button class="btn sm primary" id="pRetry">今すぐ送る</button><button class="btn sm ghost" id="pClose">閉じる</button>');
  d.querySelector('#pClose').onclick = closeDialog;
  d.querySelector('#pRetry').onclick = () => { closeDialog(); flushPending(); };
  d.querySelectorAll('[data-pforce]').forEach(b => b.onclick = () => {
    const l = pendingList(); l[Number(b.dataset.pforce)].entry.force = true; l[Number(b.dataset.pforce)].error = ''; pendingSet(l);
    closeDialog(); flushPending();
  });
  d.querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => {
    const l = pendingList(); l.splice(Number(b.dataset.pdel), 1); pendingSet(l); closeDialog(); openPending();
    if (S.screen === 'home' && S.summary) drawHome(S.summary);
  });
}
window.addEventListener('online', () => flushPending());

/* 店名からの提案（過去記録の学習）。提案だけ出して、押したときだけ反映する */
async function fetchSuggest(store) {
  const name = String(store || '').trim();
  if (!name) { S.suggest = null; return null; }
  if (S.suggest && S.suggest.store === name) return S.suggest;
  try {
    const r = await api('suggest', { store: name });
    S.suggest = Object.assign({ store: name }, r);
  } catch (e) { S.suggest = { store: name, count: 0 }; } // GAS未反映でも画面は止めない
  return S.suggest;
}
function suggestBanner() {
  const g = S.suggest;
  if (!g || !g.count || (!g.category && !g.who)) return '';
  const whoLabel = g.who === 'b' ? '2人' : nm(g.who);
  return '<div class="card pad between" style="gap:8px"><span class="s12 sub">この店の過去 ' + g.count + '件では、' +
    esc(g.category || '') + (g.category && whoLabel ? '・' : '') + esc(whoLabel || '') + ' が多めです</span>' +
    '<button class="btn sm outline" data-act="applySuggest" style="flex-shrink:0">提案を使う</button></div>';
}

/* ---------- 表示の部品 ---------- */
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
function dialog(html) {
  closeDialog();
  const d = document.createElement('div'); d.className = 'dialog-back'; d.id = 'dlg';
  d.innerHTML = '<div class="dialog" role="dialog" aria-modal="true">' + html + '</div>';
  document.body.appendChild(d); return d;
}
function closeDialog() { const d = document.getElementById('dlg'); if (d) d.remove(); }
function sheet(html) {
  closeSheet();
  const d = document.createElement('div'); d.className = 'sheet-back'; d.id = 'sht';
  d.innerHTML = '<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
  d.addEventListener('click', e => { if (e.target === d) closeSheet(); });
  document.body.appendChild(d); return d;
}
function closeSheet() { const d = document.getElementById('sht'); if (d) d.remove(); }
function loading(msg) {
  return dialog('<div class="spin"></div><div class="b s15" style="text-align:center">' + esc(msg) + '</div>');
}
/** 下のタブは機能ごと（交際費／引っ越し）。左端の「トップ」で機能を選ぶ画面に戻る */
function tabs(on) {
  const b = (key, label, icon, cur) => '<button data-go="' + key + '" class="' + (cur ? 'on' : '') + '">' + icon('currentColor') + label + '</button>';
  let list;
  if (on === 'move' || on === 'moveSettings') {
    const f = on === 'move' && S.moveCat !== '日用品', d = on === 'move' && S.moveCat === '日用品';
    list = [b('top', 'トップ', ICON.grid), b('moveF', '家具家電', ICON.box, f), b('moveD', '日用品', ICON.bag, d), b('moveSettings', '設定', ICON.menu, on === 'moveSettings')];
  } else if (/^lv/.test(on)) {
    const o = on === 'lvResult' ? 'lvResult' : on === 'lvSettings' ? 'lvSettings' : 'lvHome';
    list = [b('top', 'トップ', ICON.grid), b('lvHome', 'ホーム', ICON.home, o === 'lvHome'), b('lvResult', '月の結果', ICON.chart, o === 'lvResult'), b('lvSettings', '設定', ICON.menu, o === 'lvSettings')];
  } else if (on === 'shop') {
    list = [b('top', 'トップ', ICON.grid), b('shop', 'リスト', ICON.bag, true)];
  } else if (on === 'cal') {
    list = [b('top', 'トップ', ICON.grid), b('cal', '予定表', ICON.cal, true)];
  } else if (on === 'goals') {
    list = [b('top', 'トップ', ICON.grid), b('goals', '目標', ICON.chart, true)];
  } else if (on === 'wish') {
    list = [b('top', 'トップ', ICON.grid), b('wish', '行きたい店', ICON.bag, true)];
  } else if (on === 'roulette') {
    list = [b('top', 'トップ', ICON.grid), b('roulette', 'ルーレット', ICON.dice, true)];
  } else if (on === 'areaMap') {
    list = [b('top', 'トップ', ICON.grid), b('areaMap', '生活圏マップ', ICON.map, true)];
  } else {
    list = [b('top', 'トップ', ICON.grid), b('home', 'ホーム', ICON.home, on === 'home'), b('result', '月の結果', ICON.chart, on === 'result'), b('settings', '設定', ICON.menu, on === 'settings')];
  }
  return '<nav class="tabs" style="grid-template-columns:repeat(' + list.length + ',minmax(0,1fr))">' + list.join('') + '</nav>';
}
function bar(title, back) {
  return '<div class="bar"><button class="icon-btn" aria-label="戻る" data-go="' + (back || 'home') + '">' + ICON.back + '</button><h1>' + esc(title) + '</h1></div>';
}
function budgetNote(d, p) {
  const parts = [];
  if (d.carryIn && d.carryIn[p] > 0) parts.push('前借り −' + yen(d.carryIn[p]));
  if (d.topup && d.topup[p] > 0) parts.push('追加 +' + yen(d.topup[p]));
  return parts.join('・');
}
function personCard(p, used, budget, note) {
  const over = used > budget;
  const color = p === 'k' ? 'var(--k)' : 'var(--m)';
  return '<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:6px;' + (over ? 'border:1.5px solid var(--red)' : '') + '">' +
    '<div class="row" style="gap:6px"><span class="dot ' + p + '"></span><span class="s13" style="font-weight:500">' + nm(p) + '</span></div>' +
    '<span style="font-size:22px;font-weight:700" class="' + (over ? 'tred' : '') + '">' + yen(used) + '</span>' +
    '<div class="pbar" style="' + (over ? 'background:var(--redSoft)' : '') + '"><div style="width:' + pct(used, budget) + '%;background:' + (over ? 'var(--red)' : color) + '"></div></div>' +
    (over ? '<span class="s12 b tred">' + yen(used - budget) + ' オーバー</span>'
      : '<span class="s11 sub">' + yen(budget) + 'まで あと' + yen(budget - used) + '</span>') +
    (note ? '<span class="s11 sub">（' + esc(note) + '）</span>' : '') + '</div>';
}
function splitLabel(e) {
  if (e.items.length === 1) {
    const w = e.items[0].who;
    if (w === 'b') return '<span class="s11 sub">2人</span>';
    return '<span class="s11 ' + (w === 'k' ? 'tk' : 'tm') + '">' + nm(w) + '</span>';
  }
  return '<span class="s11"><span class="tk">こ ' + yen(e.k) + '</span>・<span class="tm">ま ' + yen(e.m) + '</span></span>';
}
function carryLine(d) {
  if (!d.carryIn) return '';
  return ['k', 'm'].filter(p => d.carryIn[p] > 0).map(p =>
    '<span class="s12" style="color:#F0A060">' + monthLabel(d.carryFrom).replace(/^\d+年/, '') + 'の前借り分 −' + yen(d.carryIn[p]) + '（' + nm(p) + '）</span>').join('');
}
function markTags(e) {
  if (!e.marks) return '';
  return ['k', 'm'].filter(p => e.marks[p]).map(p => e.marks[p] === 'start'
    ? '<span style="font-size:10px;font-weight:700;color:#fff;background:var(--red);border-radius:8px;padding:1px 7px;white-space:nowrap">' + nm(p) + '：ここから前借り</span>'
    : '<span style="font-size:10px;font-weight:700;color:var(--red);border:1px solid var(--red);border-radius:8px;padding:0 6px;white-space:nowrap">' + nm(p) + '：前借り</span>').join(' ');
}
function entryTitle(e) { return e.store || e.memo || (e.items[0] && e.items[0].name) || '明細'; }
function entrySubtitle(e) {
  const kind = e.items.length > 1 ? e.items.length + '品目' : (e.items[0] ? e.items[0].category : '');
  return md(e.date) + '・' + kind + '・入力 ' + nm(e.inputBy);
}
function entryRow(e) {
  return '<button class="li" data-entry="' + esc(e.id) + '"><div style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0">' +
    '<span style="font-size:14px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(entryTitle(e)) + '</span>' +
    '<span class="s11 sub">' + esc(entrySubtitle(e)) + '</span>' + (e.marks && (e.marks.k || e.marks.m) ? '<span style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px">' + markTags(e) + '</span>' : '') + '</div>' +
    '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px"><span class="b">' + yen(e.total) + '</span>' + splitLabel(e) + '</div></button>';
}

/* ---------- 画面：未登録 ---------- */
function renderNotRegistered(msg) {
  if (!msg && isIOS() && isStandalone()) {
    // iPhoneのホーム画面のアプリは、ブラウザと登録を共有しない → 6桁のコードで移す
    $app.innerHTML = '<div class="screen"><div class="center">' + appIcon(80) +
      '<div class="b" style="font-size:18px">6桁のコードを入れてください</div>' +
      '<div class="sub s13" style="line-height:1.8">LINEで届いた招待の文にある6桁のコード、<br>またはブラウザで開いたふたりぶんの<br>［ホーム画面のアプリで使う］で出るコードです</div>' +
      '<input id="sc" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="000000" style="width:200px;height:56px;border:1.5px solid var(--border);border-radius:14px;text-align:center;font-size:28px;letter-spacing:8px;font-weight:700">' +
      '<button class="btn primary" id="scOk" style="max-width:280px">登録する</button><div id="scMsg" class="s12 tred"></div></div></div>';
    const inp = document.getElementById('sc');
    const go2 = async () => {
      const code = inp.value.replace(/[^0-9]/g, '');
      if (code.length !== 6) { document.getElementById('scMsg').textContent = '6桁の数字を入れてください'; return; }
      document.getElementById('scOk').disabled = true;
      try {
        const r = await api('redeemShort', { code });
        S.token = r.token; S.me = r.person; S.people = r.people;
        lsSet('fb_token', r.token); lsSet('fb_me', r.person);
        toast(nm(r.person) + 'として登録しました'); renderHome();
      } catch (e) {
        document.getElementById('scOk').disabled = false;
        document.getElementById('scMsg').textContent = String(e.message) === 'bad_code' ? 'コードが違うか、期限が切れています' : errMsg(e);
      }
    };
    document.getElementById('scOk').onclick = go2;
    inp.addEventListener('input', () => { if (inp.value.replace(/[^0-9]/g, '').length === 6) go2(); });
    return;
  }
  $app.innerHTML = '<div class="screen"><div class="center">' + appIcon(96) +
    '<div class="b" style="font-size:20px">ふたりぶん</div>' +
    '<div class="sub" style="line-height:1.8">' + esc(msg || 'このアプリは2人専用です。') + '<br>招待リンクから開いてください。</div></div></div>';
}
function appIcon(size) {
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 140 140" aria-hidden="true"><rect width="140" height="140" rx="32" fill="#F6F5F1"/><circle cx="56" cy="70" r="30" fill="#2F6FD6"/><circle cx="84" cy="70" r="30" fill="#E07A2E" fill-opacity="0.9"/><path d="M70 44a30 30 0 0 1 0 52a30 30 0 0 1 0-52z" fill="#1F2328"/></svg>';
}

/* ---------- 画面：ホーム ---------- */
async function renderHome() {
  S.screen = 'home';
  enterSub(); lsSet('fb_space', 'kosai');
  const d = S.summary;
  if (!d) { $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('home') + '</div>'; }
  else drawHome(d);
  api('template').then(d => { S.templates = d; cacheSet('templates', d); if (S.screen === 'home' && S.summary) drawHome(S.summary); }).catch(() => {});
  try {
    S.summary = await api('summary', { month: thisMonth() }); S.people = S.summary.people; cacheSet('summary', S.summary);
    if (S.screen === 'home') drawHome(S.summary);
  }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
/** 月末予測（今月だけ）：日平均から月末着地・前借り見込み・1日あたり使える額を出す。本体のみで計算し、追加通信なし */
function forecast(d) {
  if (!d || d.month !== thisMonth()) return null;
  const now = new Date(), elapsed = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const left = daysInMonth - elapsed;
  const one = p => {
    const used = Number(d[p]) || 0, budget = Number(d.budget[p]) || 0;
    const projected = elapsed > 0 ? Math.round(used + used / elapsed * left) : used;
    return { used: used, budget: budget, projected: projected, borrow: Math.max(0, projected - budget),
      perDay: left > 0 ? Math.max(0, Math.floor((budget - used) / left)) : 0 };
  };
  const k = one('k'), m = one('m');
  return { elapsed: elapsed, left: left, k: k, m: m,
    projected: k.projected + m.projected, borrow: k.borrow + m.borrow,
    perDay: left > 0 ? Math.max(0, Math.floor((Number(d.remaining) || 0) / left)) : 0 };
}
function forecastLine(d) {
  const f = forecast(d);
  if (!f || f.elapsed < 3) return ''; // 月の初めは日平均がぶれるので出さない
  const borrow = f.borrow > 0
    ? '<span style="color:#FF8A80">このペースだと前借り見込み ' + yen(f.borrow) + '（こうへい ' + yen(f.k.borrow) + '・まあり ' + yen(f.m.borrow) + '）</span>'
    : '<span>このペースなら前借り見込みなし</span>';
  return '<span class="s12 sub">月末着地の見込み ' + yen(f.projected) + '／1日あたりあと ' + yen(f.perDay) + ' まで</span>' + borrow;
}
/** 未振り分けの下書きがあるときだけ出す案内（summary に相乗り、追加通信なし） */
function draftBadge(d) {
  if (!d || !d.draftCount) return '';
  const latest = d.draftLatest;
  return '<button class="card pad between" data-act="openDraft" style="border:1.5px solid #F0A060;text-align:left;width:100%;color:var(--ink)">' +
    '<span class="col" style="gap:2px"><span class="b s14">未振り分けの下書き ' + d.draftCount + '件</span>' +
    '<span class="s12 sub">' + esc(latest && latest.store ? latest.store : 'レシートの読み取り結果') + '（6時間で消えます）</span></span>' +
    '<span class="sub" style="font-size:18px">›</span></button>';
}
async function openDraftList() {
  const drafts = (S.summary && S.summary.drafts) || [];
  if (!drafts.length) { toast('未振り分けの下書きはありません'); return renderHome(); }
  const open = async id => {
    loading('読み込んでいます');
    try {
      const d = await api('draft', { id });
      closeDialog();
      S.draftId = id;
      S.draft = { store: d.store, date: d.date, total: d.total, items: d.items, payer: '' };
      renderReceipt();
    } catch (e) { closeDialog(); toast(errMsg(e)); renderHome(); }
  };
  if (drafts.length === 1) return open(drafts[0].id);
  const dd = dialog('<div class="b s15">未振り分けの下書き</div>' +
    drafts.slice().reverse().map(d => '<button class="btn sm outline" data-draft-id="' + esc(d.id) + '">' +
      esc(d.store || 'レシート') + (d.total ? '　' + yen(d.total) : '') + '</button>').join('') +
    '<button class="btn sm ghost" id="no">閉じる</button>');
  dd.querySelector('#no').onclick = closeDialog;
  dd.querySelectorAll('[data-draft-id]').forEach(b => b.onclick = () => open(b.dataset.draftId));
}
function drawHome(d) {
  const budget = d.budget.k + d.budget.m;
  const rem = d.remaining;
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">' + monthLabel(d.month) + '</span><h1 style="margin:0;font-size:20px">ふたりの交際費</h1></div>' +
    '<div class="hero"><span class="s12 sub">今月の予算の残り（毎月1日にリセット）</span>' +
    '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:34px;font-weight:700;' + (rem < 0 ? 'color:#FF8A80' : '') + '">' + yen(rem) + '</span><span class="s13 sub">/ ' + yen(budget) + '</span></div>' +
    '<div class="meter"><div style="width:' + pct(d.k, Math.max(budget, d.total)) + '%;background:#5B93F0"></div><div style="width:' + pct(d.m, Math.max(budget, d.total)) + '%;background:#F0A060"></div></div>' +
    '<span class="s12 sub">使った額 ' + yen(d.total) + '（あと' + daysLeft() + '日）</span>' + forecastLine(d) + carryLine(d) + '</div>' +
    pendingBanner() + draftBadge(d) +
    '<div class="grid2">' + personCard('k', d.k, d.budget.k, budgetNote(d, 'k')) + personCard('m', d.m, d.budget.m, budgetNote(d, 'm')) + '</div>' +
    (isIOS() && !isStandalone() ? '<button class="btn sm ghost" data-act="shortcode" style="border-color:var(--k);color:var(--k);font-weight:700">ホーム画面のアプリで使う（6桁のコードを出す）</button>' : '') +
    '<div class="grid2"><button class="big-btn primary" data-act="capture">' + ICON.cam('#FFFFFF') + '撮影する</button>' +
    '<button class="big-btn outline" data-act="manual">' + ICON.pen('currentColor') + '手入力</button></div>' +
    templateSection() +
    '<div class="between"><h2 class="h2" style="font-size:15px">最近の明細 <span class="s11 sub" style="font-weight:400">押すと詳細・修正</span></h2><button data-go="result" style="border:none;background:none;color:var(--k);font-size:13px">すべて見る</button></div>' +
    (d.recent.length ? '<div class="card list">' + d.recent.map(entryRow).join('') + '</div>'
      : '<div class="card pad sub s13" style="text-align:center">今月の記録はまだありません</div>') +
    '</div>' + tabs('home') + '</div>';
  maybeA2HS();
}

/* ---------- 定番の支出（ワンタップ登録） ---------- */
function templateSection() {
  const d = S.templates || cacheGet('templates');
  const items = d ? d.items : [];
  return '<div class="between"><h2 class="h2" style="font-size:15px">定番 <span class="s11 sub" style="font-weight:400">押すと今日の記録の下書きに</span></h2>' +
    '<button data-act="tplAdd" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 定番を作る</button></div>' +
    (items.length ? '<div class="row" style="gap:8px;flex-wrap:wrap">' + items.map(i =>
      '<button class="chip" data-tpl="' + esc(i.id) + '" style="height:auto;padding:8px 12px;text-align:left">' + esc(i.name) + ' ' + yen(i.amount) +
      '<span class="s11 sub">・' + esc(i.category) + '・' + (i.who === 'b' ? '2人' : nm(i.who)) + '</span></button>').join('') + '</div>'
      : '<div class="card pad sub s13" style="text-align:center">よくある支出を定番にしておくと、1タップで記録できます</div>');
}
function tplUse(id) {
  const d = S.templates || cacheGet('templates');
  const it = d && d.items.filter(x => x.id === id)[0]; if (!it) return;
  S.draftId = null; S.wishDraftId = ''; S.shopDraftId = '';
  S.draft = { store: it.store || it.name, date: today(), total: it.amount, payer: '', items: [{ name: it.name, category: it.category, amount: it.amount, who: it.who }] };
  renderReceipt();
}
function tplAdd() {
  const cats = (S.summary && S.summary.categories) || ['食べ物', '飲み物', 'カフェ', '外食', '交通', '日用品', 'その他'];
  let who = 'b', cat = cats[0];
  const d = dialog('<div class="b s15">定番を作る</div>' +
    '<input id="tname" maxlength="60" placeholder="名前（例：いつものカフェ）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<div class="row" style="gap:8px;align-items:center"><span style="font-size:20px;font-weight:700;color:var(--sub)">¥</span>' +
    '<input id="tamt" inputmode="numeric" placeholder="金額" style="flex:1;height:48px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:17px;min-width:0"></div>' +
    '<div class="col" style="gap:6px"><span class="s12 sub">誰の分？</span><div class="seg" id="twho">' +
    ['k', 'm', 'b'].map(w => '<button data-w="' + w + '" class="' + (who === w ? 'on-' + w : '') + '">' + (w === 'b' ? '2人' : nm(w)) + '</button>').join('') + '</div></div>' +
    '<div class="col" style="gap:6px"><span class="s12 sub">カテゴリ</span><div class="grid4" id="tcat">' +
    cats.map(c => '<button class="chip ' + (cat === c ? 'on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>' +
    '<button class="btn sm primary" id="ok">保存</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelectorAll('#twho button').forEach(b => b.onclick = () => { who = b.dataset.w; d.querySelectorAll('#twho button').forEach(x => x.className = x.dataset.w === who ? 'on-' + who : ''); });
  d.querySelectorAll('#tcat button').forEach(b => b.onclick = () => { cat = b.dataset.c; d.querySelectorAll('#tcat button').forEach(x => x.className = 'chip ' + (x.dataset.c === cat ? 'on' : '')); });
  d.querySelector('#ok').onclick = async () => {
    const name = d.querySelector('#tname').value.trim();
    const amt = Math.round(Number(String(d.querySelector('#tamt').value).replace(/[^\d]/g, '')) || 0);
    if (!name || !amt) { toast('名前と金額を入れてください'); return; }
    closeDialog(); loading('保存しています');
    try { S.templates = await api('templateSave', { item: { name: name, store: name, amount: amt, category: cat, who: who } }); cacheSet('templates', S.templates); closeDialog(); toast('定番を作りました'); if (S.summary) drawHome(S.summary); }
    catch (e) { closeDialog(); toast(errMsg(e)); if (S.summary) drawHome(S.summary); }
  };
}
/* ---------- 共有メモ（伝言用。買い物リストとは別） ---------- */
function memoCard() {
  const d = S.memos || cacheGet('memos');
  const items = d ? d.items.slice(0, 3) : [];
  return '<div class="card pad col" style="gap:8px"><div class="between"><span class="b" style="font-size:17px">共有メモ</span>' +
    '<button data-act="memoAdd" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ メモを残す</button></div>' +
    (items.length ? items.map(i => '<div class="between s13" style="gap:8px;align-items:flex-start"><span style="flex:1;line-height:1.6;word-break:break-all">' + esc(i.text) +
      '<span class="s11 sub">（' + esc(nm(i.by)) + '・' + esc(String(i.createdAt).slice(5, 10).replace('-', '/')) + '）</span></span>' +
      '<button data-memodel="' + esc(i.id) + '" aria-label="メモを消す" style="border:none;background:none;color:var(--sub);font-size:12px;flex-shrink:0">消す</button></div>').join('')
      : '<span class="s13 sub">2人への伝言を残しておけます</span>') + '</div>';
}
function memoAdd() {
  const d = dialog('<div class="b s15">共有メモを残す</div>' +
    '<textarea id="mtext" maxlength="300" rows="3" placeholder="例：金曜は帰りが遅くなる" style="border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:15px;font-family:inherit"></textarea>' +
    '<button class="btn sm primary" id="ok">残す</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = async () => {
    const text = d.querySelector('#mtext').value.trim(); if (!text) return;
    closeDialog(); loading('保存しています');
    try { S.memos = await api('memoSave', { text: text }); cacheSet('memos', S.memos); closeDialog(); toast('メモを残しました'); if (S.screen === 'top') drawTop(); }
    catch (e) { closeDialog(); toast(errMsg(e)); if (S.screen === 'top') drawTop(); }
  };
}

/* ---------- 撮影・読み取り ---------- */
function openCapture() {
  sheet('<h1 style="margin:4px 0 6px;font-size:16px;text-align:center">レシート・注文履歴を読み取る</h1>' +
    '<label class="opt">' + ICON.cam('#2F6FD6') + '<span class="col" style="gap:2px"><span class="b s15">カメラで撮る</span><span class="s12 sub">紙のレシート</span></span>' +
    '<input type="file" accept="image/*" capture="environment" class="hidden" id="fCam"></label>' +
    '<label class="opt">' + ICON.photo + '<span class="col" style="gap:2px"><span class="b s15">写真から選ぶ</span><span class="s12 sub">注文履歴のスクショ・撮っておいたレシート</span></span>' +
    '<input type="file" accept="image/*" class="hidden" id="fPick"></label>' +
    '<button class="btn" style="background:none;color:var(--sub);font-weight:400" data-act="closeSheet">キャンセル</button>');
  ['fCam', 'fPick'].forEach(id => document.getElementById(id).addEventListener('change', ev => {
    const f = ev.target.files && ev.target.files[0]; closeSheet(); if (f) readFile(f);
  }));
}
async function readFile(file) {
  const ctrl = { cancelled: false };
  const d = dialog('<div class="spin"></div><div class="b s15" style="text-align:center">レシートを読み取っています</div><div class="s12 sub" style="text-align:center">数秒〜20秒ほどかかります</div><button class="btn sm ghost" id="cancelRead">やめる</button>');
  d.querySelector('#cancelRead').onclick = () => { ctrl.cancelled = true; closeDialog(); };
  try {
    const img = await shrink(file);
    const r = await api('read', { image: img.data, mime: img.mime });
    if (ctrl.cancelled) return;
    closeDialog();
    S.draft = { store: r.store, date: r.date, total: r.total, items: r.items, payer: '' };
    renderReceipt();
  } catch (e) {
    if (ctrl.cancelled) return;
    const unread = String(e.message) === 'unreadable';
    const dd = dialog('<div class="b s15">' + (unread ? 'うまく読み取れませんでした' : '読み取れませんでした') + '</div>' +
      '<div class="s12 sub" style="line-height:1.6">' + (unread ? 'レシート全体が入るように、明るい場所でもう一度撮るか、手入力に切り替えてください。' : esc(errMsg(e))) + '</div>' +
      '<button class="btn sm primary" id="again">撮り直す</button><button class="btn sm outline" id="toManual">手入力にする</button>');
    dd.querySelector('#again').onclick = () => { closeDialog(); openCapture(); };
    dd.querySelector('#toManual').onclick = () => { closeDialog(); openManual(); };
  }
}
/** 長辺1600pxのJPEGに縮める（通信量と読み取り速度のため） */
function shrink(file, maxSide) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const max = maxSide || 1600, s = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve({ data: c.toDataURL('image/jpeg', 0.85).split(',')[1], mime: 'image/jpeg' });
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    im.src = url;
  });
}

/* ---------- 画面：振り分け（読み取り結果・修正） ---------- */
function renderReceipt() {
  S.screen = 'receipt';
  enterSub();
  const d = S.draft;
  const cats = (S.summary && S.summary.categories) || (S.settings && S.settings.categories) || ['その他'];
  let k = 0, m = 0, left = 0, sum = 0;
  d.items.forEach(it => {
    const a = Math.round(Number(it.amount) || 0); sum += a;
    if (it.who === 'k') k += a; else if (it.who === 'm') m += a;
    else if (it.who === 'b') { const h = Math.trunc(a / 2); m += h; k += a - h; } else left++;
  });
  const diff = (Number(d.total) || sum) - sum;
  const done = left === 0 && d.items.length > 0;
  const payerOn = S.settings ? S.settings.payerTracking : false;
  $app.innerHTML = '<div class="screen">' + bar(d.id ? '振り分けを直す' : '読み取り結果の振り分け', d.id ? 'detail' : 'home') +
    '<div class="body">' +
    '<div class="card pad between"><div class="col" style="gap:4px;flex:1;min-width:0">' +
    '<input id="store" value="' + esc(d.store) + '" placeholder="店名" style="border:none;border-bottom:1px dotted #A8A49A;font-size:15px;font-weight:700;background:transparent;outline:none;padding:2px 0">' +
    '<input id="date" type="date" value="' + esc(d.date) + '" style="border:none;font-size:12px;color:var(--sub);background:transparent;padding:0"></div>' +
    '<div class="col" style="align-items:flex-end;gap:2px"><span class="s11 sub">支払額</span><span style="font-size:18px;font-weight:700">' + yen(d.total || sum) + '</span></div></div>' +
    suggestBanner() +
    (diff !== 0 ? '<div class="warn">品目の合計が支払額より ' + yen(Math.abs(diff)) + (diff > 0 ? ' 少ないです。品目の追加か金額の修正をしてください。' : ' 多いです。金額を確認してください。') + '</div>'
      : '<span class="s11 sub">割引・税は各品目に割り振り済み（品目の合計＝支払額）。点線の品名・金額は押すと直せます</span>') +
    '<div class="row" style="gap:8px"><button class="btn sm" style="flex:1;height:36px;border-radius:18px;font-size:12px;background:var(--card);border:1px solid var(--k);color:var(--k)" data-all="k">全部こうへい</button>' +
    '<button class="btn sm" style="flex:1;height:36px;border-radius:18px;font-size:12px;background:var(--card);border:1px solid var(--mText);color:var(--mText)" data-all="m">全部まあり</button>' +
    '<button class="btn sm" style="flex:1;height:36px;border-radius:18px;font-size:12px;background:var(--card);border:1px solid var(--ink);color:var(--ink)" data-all="b">全部2人</button></div>' +
    '<div class="card">' + d.items.map((it, i) =>
      '<div class="item"><div class="row" style="gap:8px">' +
      '<input class="name" data-i="' + i + '" data-f="name" value="' + esc(it.name) + '" aria-label="品名">' +
      '<button class="pill" data-cat="' + i + '">' + esc(it.category) + ' ▾</button>' +
      '<input class="amt" data-i="' + i + '" data-f="amount" inputmode="numeric" value="' + esc(it.amount) + '" aria-label="金額">' +
      '<button class="x" aria-label="この品目を消す" data-del="' + i + '">' + ICON.x + '</button></div>' +
      '<div class="seg">' + ['k', 'm', 'b'].map(w => '<button data-who="' + i + ':' + w + '" class="' + (it.who === w ? 'on-' + w : '') + '" style="' + (it.who !== w ? 'color:' + (w === 'k' ? 'var(--kText)' : w === 'm' ? 'var(--mText)' : 'var(--ink)') : '') + '">' + (w === 'b' ? '2人' : nm(w)) + '</button>').join('') + '</div></div>'
    ).join('') +
    '<button class="btn sm" style="background:none;color:var(--k);font-weight:500;font-size:13px" data-act="addItem">＋ 品目を追加（読み漏れがあったとき）</button></div>' +
    (payerOn ? payerPicker(d.payer) : '') +
    '</div><div class="foot"><div class="between s13"><span><span class="tk b">こうへい ' + yen(k) + '</span>　<span class="tm b">まあり ' + yen(m) + '</span></span>' +
    '<span class="sub">' + (done ? 'すべて振り分け済み' : '未選択 ' + left + '件') + '</span></div>' +
    '<button class="btn ' + (done ? 'primary' : 'disabled') + '" data-act="saveDraft" ' + (done ? '' : 'disabled') + '>' + (done ? '保存する' : 'すべて振り分けると保存できます') + '</button></div>' + tabs('home') + '</div>';
  // 入力欄：再描画せずに値だけ反映（フォーカスが外れたら合計を更新）
  $app.querySelectorAll('input[data-f]').forEach(inp => inp.addEventListener('change', () => {
    const it = d.items[Number(inp.dataset.i)];
    if (inp.dataset.f === 'amount') it.amount = Math.round(Number(String(inp.value).replace(/[^\d-]/g, '')) || 0);
    else it.name = inp.value;
    renderReceipt();
  }));
  $app.querySelector('#store').addEventListener('change', async e => { d.store = e.target.value; await fetchSuggest(d.store); if (S.screen === 'receipt') renderReceipt(); });
  if (d.store && (!S.suggest || S.suggest.store !== d.store.trim())) fetchSuggest(d.store).then(() => { if (S.screen === 'receipt' && S.suggest && S.suggest.count) renderReceipt(); });
  $app.querySelector('#date').addEventListener('change', e => { d.date = e.target.value; });
  $app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => pickCategory(cats, c => { d.items[Number(b.dataset.cat)].category = c; renderReceipt(); }));
}
function payerPicker(cur) {
  return '<div class="col" style="gap:8px"><span class="s13 b">払った人</span><div class="seg">' +
    [['k', nm('k')], ['m', nm('m')], ['w', '共通財布']].map(p => '<button data-payer="' + p[0] + '" class="' + (cur === p[0] ? 'on' : '') + '">' + p[1] + '</button>').join('') + '</div></div>';
}
function pickCategory(cats, cb) {
  const s = sheet('<h1 style="margin:4px 0 6px;font-size:16px;text-align:center">カテゴリ</h1><div class="grid3">' +
    cats.map(c => '<button class="chip" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>');
  s.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { closeSheet(); cb(b.dataset.c); });
}
async function saveDraft() {
  const d = S.draft;
  const entry = { id: d.id, date: d.date, store: d.store, memo: d.memo || '', payer: d.payer || '', items: d.items.map(it => ({ name: it.name, category: it.category, amount: it.amount, who: it.who })) };
  await doSave(entry);
}
async function doSave(entry) {
  loading('保存しています');
  try {
    const r = await api('save', { entry });
    if (S.draftId) { api('draftDone', { id: S.draftId }).catch(() => {}); S.draftId = null; }
    if (S.wishDraftId) { api('wishDone', { id: S.wishDraftId, done: true, entryId: r && r.id }).catch(() => {}); S.wishDraftId = ''; }
    if (S.shopDraftId) { api('shopDelete', { ids: [S.shopDraftId] }).catch(() => {}); S.shopDraftId = ''; }
    closeDialog(); toast('保存しました');
    S.draft = null; S.manual = null;
    go('home');
  } catch (e) {
    if (String(e.message) === 'network') {
      // 通信できないときは端末に預かり、復帰したら自動で送る
      pendingAdd(entry);
      closeDialog(); toast('通信できないため、記録を預かりました。つながったら自動で保存します');
      S.draft = null; S.manual = null; S.wishDraftId = ''; S.shopDraftId = '';
      go('home');
      return;
    }
    if (String(e.message) === 'duplicate_entry' && !entry.force) {
      const dd = dialog('<div class="b s15">同じ記録がありそうです</div><div class="s12 sub" style="line-height:1.6">同じ日付・店・金額の記録が既にあります。2人がそれぞれ入れた可能性があります。このまま保存しますか？</div>' +
        '<button class="btn sm primary" id="forceSave">このまま保存する</button><button class="btn sm ghost" id="closeDup">やめる</button>');
      dd.querySelector('#forceSave').onclick = () => { entry.force = true; doSave(entry); };
      dd.querySelector('#closeDup').onclick = closeDialog;
      return;
    }
    const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub" style="line-height:1.6">' +
      (String(e.message) === 'network' ? '電波の良い場所でもう一度お試しください。' : esc(errMsg(e))) + '入力した内容はそのまま残っています。</div>' +
      '<button class="btn sm primary" id="retry">もう一度保存</button><button class="btn sm ghost" id="closeD">閉じる</button>');
    dd.querySelector('#retry').onclick = () => doSave(entry);
    dd.querySelector('#closeD').onclick = closeDialog;
  }
}

/* ---------- 画面：手入力 ---------- */
function openManual() {
  S.manual = S.manual || { amount: '', sign: 1, who: '', category: '', date: today(), memo: '', payer: '' };
  renderManual();
}
function renderManual() {
  S.screen = 'manual';
  enterSub();
  const f = S.manual;
  const cats = (S.summary && S.summary.categories) || ['食べ物', '飲み物', 'カフェ', '外食', '交通', '日用品', 'その他'];
  const amt = Math.round(Number(String(f.amount).replace(/[^\d]/g, '')) || 0);
  let hint = '';
  if (f.who === 'b' && amt) { const a = amt * f.sign, h = Math.trunc(a / 2); hint = '2人：こうへい ' + yen(a - h) + '／まあり ' + yen(h) + '（端数はこうへい）'; }
  const ok = amt > 0 && f.who && f.category;
  const payerOn = S.settings ? S.settings.payerTracking : false;
  $app.innerHTML = '<div class="screen">' + bar('手入力', 'home') + '<div class="body">' +
    '<div class="card pad col" style="gap:4px"><div class="between"><label for="amt" class="s12 sub">金額</label>' +
    '<div class="toggle-group" role="group" aria-label="支払いか返金か"><button data-sign="1" class="' + (f.sign > 0 ? 'on' : '') + '">支払い</button><button data-sign="-1" class="' + (f.sign < 0 ? 'on' : '') + '">返品・返金（マイナス）</button></div></div>' +
    '<div class="amount-input"><span style="font-size:24px;font-weight:700;color:var(--sub)">' + (f.sign < 0 ? '-¥' : '¥') + '</span><input id="amt" inputmode="numeric" placeholder="0" value="' + esc(f.amount) + '"></div></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">誰の分？</span><div class="seg">' +
    ['k', 'm', 'b'].map(w => '<button style="height:48px;font-size:14px;' + (f.who !== w ? 'color:' + (w === 'k' ? 'var(--kText)' : w === 'm' ? 'var(--mText)' : 'var(--ink)') : '') + '" data-mwho="' + w + '" class="' + (f.who === w ? 'on-' + w : '') + '">' + (w === 'b' ? '2人' : nm(w)) + '</button>').join('') + '</div>' +
    (hint ? '<span class="s11 sub">' + hint + '</span>' : '') + '</div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">カテゴリ</span><div class="grid4">' +
    cats.map(c => '<button class="chip ' + (f.category === c ? 'on' : '') + '" data-mcat="' + esc(c) + '">' + esc(c) + '</button>').join('') +
    '<button class="chip add" data-go="settings">＋追加</button></div></div>' +
    '<div class="card"><div class="field"><label for="mdate" class="s13 sub">日付</label><input id="mdate" type="date" value="' + esc(f.date) + '"></div>' +
    '<div class="field"><label for="mmemo" class="s13 sub">メモ（任意）</label><input id="mmemo" value="' + esc(f.memo) + '" placeholder="例：ホテル"></div></div>' +
    suggestBanner() +
    (payerOn ? payerPicker(f.payer) : '') +
    '</div><div class="foot"><button class="btn ' + (ok ? 'primary' : 'disabled') + '" data-act="saveManual" ' + (ok ? '' : 'disabled') + '>保存する</button></div>' + tabs('home') + '</div>';
  const a = $app.querySelector('#amt');
  a.addEventListener('input', () => { f.amount = a.value.replace(/[^\d]/g, ''); });
  a.addEventListener('change', renderManual);
  $app.querySelector('#mdate').addEventListener('change', e => { f.date = e.target.value; });
  $app.querySelector('#mmemo').addEventListener('change', async e => { f.memo = e.target.value; await fetchSuggest(f.memo); if (S.screen === 'manual') renderManual(); });
}
function saveManual() {
  const f = S.manual;
  const amt = Math.round(Number(String(f.amount).replace(/[^\d]/g, '')) || 0) * f.sign;
  doSave({ date: f.date, store: '', memo: f.memo, payer: f.payer || '', items: [{ name: f.memo || f.category, category: f.category, amount: amt, who: f.who }] });
}

/* ---------- 画面：月の結果 ---------- */
async function renderResult() {
  S.screen = 'result'; lsSet('fb_space', 'kosai');
  enterSub();
  if (!S.monthData || S.monthData.month !== S.month) { const c = cacheGet('month_' + S.month); if (c) S.monthData = c; }
  if (!S.monthData || S.monthData.month !== S.month) $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('result') + '</div>';
  else drawResult(S.monthData);
  try {
    const d = await api('month', { month: S.month }); S.monthData = d; S.people = d.people; cacheSet('month_' + d.month, d);
    if (S.screen === 'result') drawResult(d);
  }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawResult(d) {
  const budget = d.budget.k + d.budget.m;
  const max = d.categories.length ? Math.max.apply(null, d.categories.map(c => Math.abs(c.amount))) : 1;
  const list = d.entries.filter(e => S.filter === 'all' ? true : e.items.some(it => it.who === S.filter || it.who === 'b'));
  let days = '', cur = '';
  list.forEach(e => {
    if (e.date !== cur) { cur = e.date; days += '<div class="day">' + md(e.date) + '（' + wd(e.date) + '）</div>'; }
    days += entryRow(e);
  });
  const personLine = p => {
    const used = d[p], b = d.budget[p], over = used > b;
    const note = budgetNote(d, p);
    return '<div class="between"><span class="row" style="gap:6px"><span class="dot ' + p + '"></span>' + nm(p) + '</span><span><b class="' + (over ? 'tred' : '') + '">' + yen(used) + '</b> <span class="s12 ' + (over ? 'tred b' : 'sub') + '">（' + (over ? yen(used - b) + 'オーバー' : '残り' + yen(b - used)) + '）</span></span></div>' +
      (note ? '<div class="s11 sub" style="text-align:right;margin-top:-6px">' + nm(p) + 'の予算 ' + yen(b) + '（' + esc(note) + '）</div>' : '');
  };
  const overP = ['k', 'm'].filter(p => d[p] > d.budget[p]);
  const nextLabel = d.nextMonth ? Number(d.nextMonth.split('-')[1]) + '月' : '来月';
  const borrowCard = (overP.length || (d.carryIn && (d.carryIn.k || d.carryIn.m)) || (d.topups && d.topups.length)) ?
    '<div class="card pad col" style="gap:8px">' +
    carryLine(d).replace(/#F0A060/g, 'var(--mText)') +
    (overP.length ? '<div class="warn">' + overP.map(p => nm(p) + 'の' + yen(d[p] - d.budget[p])).join('、') + 'は、このままなら' + nextLabel + 'の予算から自動で差し引かれます（前借り）。</div>' : '') +
    (d.topups || []).map(t => '<div class="between s12"><span>追加 +' + yen(t.amount) + '（' + nm(t.person) + '）</span><button data-undo-topup="' + esc(t.id) + '" style="border:none;background:none;color:var(--sub);font-size:12px;height:32px">取り消す</button></div>').join('') +
    '<button class="btn sm" style="background:var(--card);border:1px solid var(--k);color:var(--k)" data-act="topup">交際費を追加で入れる</button></div>' : '';
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="between"><button class="icon-btn" style="background:var(--card)" aria-label="前の月" data-month="-1">' + ICON.prev + '</button><h1 style="margin:0;font-size:18px">' + monthLabel(d.month) + '</h1>' +
    '<button class="icon-btn" style="background:var(--card);' + (d.month >= thisMonth() ? 'opacity:.3' : '') + '" aria-label="次の月" data-month="1" ' + (d.month >= thisMonth() ? 'disabled' : '') + '>' + ICON.next + '</button></div>' +
    '<div class="card pad col" style="gap:10px"><div class="between s13"><span><span class="sub">合計</span>　<b>' + yen(d.total) + ' / ' + yen(budget) + '</b></span>' +
    '<button aria-label="この月の結果を共有" data-act="share" style="height:32px;padding:0 10px;border:1px solid var(--border);border-radius:16px;background:var(--card);font-size:12px;display:flex;align-items:center;gap:4px">' + ICON.share + '共有</button></div>' +
    personLine('k') + personLine('m') + '</div>' + borrowCard +
    (d.categories.length ? '<h2 class="h2">カテゴリ別</h2><div class="card pad col" style="gap:9px">' +
      d.categories.map(c => '<div class="catbar"><span>' + esc(c.name) + '</span><div class="t"><div style="width:' + pct(Math.abs(c.amount), max) + '%"></div></div><span style="text-align:right">' + yen(c.amount) + '</span></div>').join('') + '</div>' : '') +
    (d.payerTracking ? '<div class="card pad col"><span class="s13 b">精算</span><span class="s13">' +
      (d.settle.any && d.settle.amount ? nm(d.settle.from) + ' → ' + nm(d.settle.to) + ' に <b>' + yen(d.settle.amount) + '</b> 払う' : '精算はありません') + '</span></div>' : '') +
    reviewCard(d) +
    '<div class="card pad col" style="gap:8px"><div class="row" style="gap:8px">' +
    '<input id="searchQ" value="' + esc(S.searchQ || '') + '" placeholder="店名・品名・カテゴリで全期間を検索" style="flex:1;height:40px;border:1px solid var(--border);border-radius:12px;padding:0 12px;background:var(--card);color:var(--ink)">' +
    '<button class="btn sm primary" data-act="search" style="height:40px">検索</button>' +
    (S.searchResults ? '<button class="btn sm ghost" data-act="searchClear" style="height:40px">消す</button>' : '') + '</div>' +
    (S.searchResults ? '<span class="s12 sub">「' + esc(S.searchQ) + '」の結果 ' + S.searchResults.length + '件（最大50件・新しい順）</span>' : '') + '</div>' +
    (S.searchResults ? (S.searchResults.length ? '<div class="card list" style="overflow:hidden">' + S.searchResults.map(e => '<div class="day">' + e.date.replace(/-/g, '/') + '</div>' + entryRow(e)).join('') + '</div>' : '<div class="card pad sub s13" style="text-align:center">見つかりませんでした</div>') : '') +
    '<div class="between"><h2 class="h2">明細</h2><div class="toggle-group" role="group" aria-label="表示する人">' +
    [['all', '全部', ''], ['k', 'こうへい', 'tk'], ['m', 'まあり', 'tm']].map(f => '<button data-filter="' + f[0] + '" class="' + (S.filter === f[0] ? 'on' : f[2]) + '">' + f[1] + '</button>').join('') + '</div></div>' +
    (list.length ? '<div class="card list" style="overflow:hidden">' + days + '</div>' : '<div class="card pad sub s13" style="text-align:center">この月の記録はありません</div>') +
    '</div>' + tabs('result') + '</div>';
  const sq = $app.querySelector('#searchQ');
  if (sq) sq.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
}
/** 月次振り返り（本体のみ）：前月比・カテゴリ推移・負担バランス・よく行く店。押したときだけ取得する */
function reviewCard(d) {
  if (!S.review || S.reviewMonth !== d.month) {
    return '<button class="card pad between" data-act="review" style="text-align:left;width:100%;color:var(--ink);border:none">' +
      '<span class="col" style="gap:2px"><span class="b s14">月次振り返り</span>' +
      '<span class="s12 sub">前月比・カテゴリの推移・負担バランス・よく行く店</span></span>' +
      '<span class="sub" style="font-size:18px">›</span></button>';
  }
  const r = S.review, cur = r.months[r.months.length - 1];
  const max = Math.max.apply(null, r.months.map(x => Math.abs(x.total)).concat([1]));
  const diffLabel = r.diff === 0 ? '前月と同じ' : '前月より ' + yen(Math.abs(r.diff)) + (r.diff > 0 ? ' 多い' : ' 少ない');
  const share = cur.total > 0 ? Math.round(cur.k / cur.total * 100) : 50;
  return '<h2 class="h2">月次振り返り</h2><div class="card pad col" style="gap:10px">' +
    '<div class="between s13"><span class="sub">合計 ' + yen(cur.total) + '（' + cur.count + '件）</span><b>' + diffLabel + '</b></div>' +
    '<div class="col" style="gap:5px">' + r.months.map(x =>
      '<div class="catbar"><span>' + Number(x.month.slice(5)) + '月</span><div class="t"><div style="width:' + pct(Math.abs(x.total), max) + '%"></div></div><span style="text-align:right">' + yen(x.total) + '</span></div>').join('') + '</div>' +
    '<div class="col" style="gap:4px"><span class="s12 sub">負担バランス（今月）</span>' +
    '<div class="meter"><div style="width:' + share + '%;background:#5B93F0"></div><div style="width:' + (100 - share) + '%;background:#F0A060"></div></div>' +
    '<span class="s12"><span class="tk">こうへい ' + yen(cur.k) + '（' + share + '%）</span>　<span class="tm">まあり ' + yen(cur.m) + '（' + (100 - share) + '%）</span></span></div>' +
    (r.categories.length ? '<div class="col" style="gap:5px"><span class="s12 sub">カテゴリ別（今月／前月）</span>' +
      r.categories.map(c => '<div class="between s13"><span>' + esc(c.name) + '</span><span><b>' + yen(c.cur) + '</b> <span class="s11 sub">前月 ' + yen(c.prev) + '</span></span></div>').join('') + '</div>' : '') +
    (r.stores.length ? '<div class="col" style="gap:5px"><span class="s12 sub">よく行く店（今月）</span>' +
      r.stores.map(x => '<div class="between s13"><span>' + esc(x.name) + ' <span class="s11 sub">' + x.count + '回</span></span><b>' + yen(x.total) + '</b></div>').join('') + '</div>' : '') +
    '<div class="row" style="gap:8px"><button class="btn sm outline" data-act="csvMonth" style="flex:1">この月をCSVで書き出す</button>' +
    '<button class="btn sm outline" data-act="csvAll" style="flex:1">全期間をCSVで書き出す</button></div>' +
    '</div>';
}
async function openReview() {
  loading('振り返りを作っています');
  try {
    S.review = await api('review', { month: S.month });
    S.reviewMonth = S.month;
    closeDialog();
    if (S.screen === 'result') drawResult(S.monthData);
  } catch (e) { closeDialog(); toast(errMsg(e)); }
}
/** 記録の書き出し（CSV）。明細ごとに1行。Excelで開けるようBOM付き */
function downloadCsv(entries, filename) {
  const cell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const who = w => w === 'b' ? '2人' : nm(w);
  const lines = [['日付', '店名', 'メモ', '品名', 'カテゴリ', '金額', '負担者', '払った人', '入力した人'].join(',')];
  entries.forEach(e => (e.items.length ? e.items : [{}]).forEach(it => {
    lines.push([e.date, e.store, e.memo, it.name || '', it.category || '', it.amount != null ? it.amount : e.total,
      who(it.who), e.payer === 'w' ? '共通財布' : nm(e.payer), nm(e.inputBy)].map(cell).join(','));
  }));
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('CSVを書き出しました（' + entries.length + '件）');
}
async function exportCsv(all) {
  if (!all) return downloadCsv((S.monthData && S.monthData.entries) || [], 'futaribun-' + S.month + '.csv');
  loading('全期間を集めています');
  try {
    const r = await api('export', {});
    closeDialog();
    downloadCsv(r.entries || [], 'futaribun-all.csv');
  } catch (e) { closeDialog(); toast(errMsg(e)); }
}
async function doSearch() {
  const inp = $app.querySelector('#searchQ');
  const q = String((inp && inp.value) || '').trim();
  if (!q) { S.searchQ = ''; S.searchResults = null; return drawResult(S.monthData); }
  loading('探しています');
  try {
    const r = await api('search', { q });
    closeDialog();
    S.searchQ = q; S.searchResults = r.entries || [];
    drawResult(S.monthData);
  } catch (e) { closeDialog(); toast(errMsg(e)); }
}
async function share() {
  try {
    const t = (await api('share', { month: S.month })).text;
    if (navigator.share) await navigator.share({ text: t });
    else { await navigator.clipboard.writeText(t); toast('コピーしました。LINEなどに貼り付けてください'); }
  } catch (e) { if (e && e.name !== 'AbortError') toast(errMsg(e)); }
}

/* ---------- iPhone：ホーム画面のアプリへ登録を移す ---------- */
async function showShortCode() {
  loading('コードを作っています');
  try {
    const r = await api('shortcode');
    const d = dialog('<div class="b s15">ホーム画面のアプリで使うコード</div>' +
      '<div style="font-size:40px;font-weight:700;letter-spacing:10px;text-align:center;padding:8px 0">' + esc(r.code) + '</div>' +
      '<div class="s12 sub" style="line-height:1.7">1. ホーム画面に「ふたりぶん」を追加していなければ、共有ボタン →「ホーム画面に追加」で追加<br>2. ホーム画面のアイコンから開いて、このコードを入れる<br>（' + r.minutes + '分有効・1回だけ。入れると、このブラウザでは使えなくなります）</div>' +
      '<button class="btn sm ghost" id="no">閉じる</button>');
    d.querySelector('#no').onclick = closeDialog;
  } catch (e) { closeDialog(); toast(errMsg(e)); }
}

/* ---------- 交際費を追加で入れる ---------- */
async function openTopup() {
  if (!S.monthData || S.screen === 'settings') {
    loading('読み込んでいます');
    try { S.monthData = await api('month', { month: thisMonth() }); closeDialog(); } catch (e) { closeDialog(); toast(errMsg(e)); return; }
  }
  const d = S.monthData;
  const overOf = p => Math.max(0, d[p] - d.budget[p]);
  let person = overOf('k') > 0 ? 'k' : overOf('m') > 0 ? 'm' : (d.carryIn && d.carryIn.m > 0 && !(d.carryIn.k > 0) ? 'm' : (d.carryIn && d.carryIn.k > 0 ? 'k' : S.me || 'k'));
  const borrowed = p => d.carryFrom && d.carryIn && d.carryIn[p] > 0;   // 前の月がオーバーして、この月から借りている
  let month = borrowed(person) ? d.carryFrom : d.month;
  const suggest = () => overOf(person) || (d.carryIn ? d.carryIn[person] : 0) || '';
  const mLabel = m => Number(m.split('-')[1]) + '月';
  const draw = () => {
    const dd = dialog('<div class="b s15">交際費を追加で入れる</div>' +
      '<span class="s12 sub">誰が入れる？</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      ['k', 'm'].map(p => '<button data-tp="' + p + '" class="' + (person === p ? 'on-' + p : '') + '">' + nm(p) + '</button>').join('') + '</div>' +
      '<span class="s12 sub">金額</span><input id="tpAmt" inputmode="numeric" value="' + suggest() + '" style="height:48px;border:1px solid var(--border);border-radius:12px;padding:0 14px;font-size:20px;font-weight:700">' +
      '<span class="s12 sub">どの月の分に入れる？</span><div class="seg" style="grid-template-columns:repeat(' + (d.carryFrom ? 3 : 2) + ',minmax(0,1fr))">' +
      [].concat(d.carryFrom ? [[d.carryFrom, mLabel(d.carryFrom) + (borrowed(person) ? '（オーバーした月）' : '')]] : [], [[d.month, mLabel(d.month) + (overOf(person) > 0 ? '（オーバーした月）' : '')], [d.nextMonth, mLabel(d.nextMonth) + '（来月分）']]).map(o =>
        '<button data-tm="' + o[0] + '" class="' + (month === o[0] ? 'on' : '') + '" style="font-size:12px">' + o[1] + '</button>').join('') + '</div>' +
      '<div id="tpPrev" class="s13" style="line-height:1.7;background:var(--muted);border-radius:10px;padding:8px 12px"></div>' +
      '<button class="btn sm primary" id="tpOk">追加する</button><button class="btn sm ghost" id="tpNo">やめる</button>');
    // 追加すると何がどう変わるかを先に見せる
    const prev = () => {
      const a = Number(dd.querySelector('#tpAmt').value.replace(/[^\d]/g, '')) || 0, p = person, el = dd.querySelector('#tpPrev');
      const f = forecast(d);
      const fc = f && f[p].borrow > 0
        ? '<br>このペースの前借り見込み：' + yen(f[p].borrow) + '（あと ' + yen(Math.max(0, f[p].borrow - (month === d.month || month === d.carryFrom ? a : 0))) + ' 入れれば見込みが消えます）'
        : (f ? '<br>このペースなら前借り見込みはありません' : '');
      if (!a) { el.innerHTML = '金額を入れると、どう変わるかが出ます' + fc; return; }
      if (month === d.carryFrom) {
        const b0 = d.carryIn ? d.carryIn[p] : 0;
        el.innerHTML = mLabel(d.carryFrom) + 'のオーバーに入れます<br>' + mLabel(d.month) + 'から借りている分：' + yen(b0) + ' → <b>' + yen(Math.max(0, b0 - a)) + '</b>' +
          '<br>' + mLabel(d.month) + 'の' + nm(p) + 'の予算：' + yen(d.budget[p]) + ' → <b>' + yen(d.budget[p] + Math.min(a, b0)) + '</b>' + fc;
      } else if (month === d.month) {
        const over = overOf(p), b0 = d.budget[p];
        el.innerHTML = mLabel(d.month) + 'の' + nm(p) + 'の予算：' + yen(b0) + ' → <b>' + yen(b0 + a) + '</b>' +
          (over > 0 ? '<br>' + mLabel(d.nextMonth) + 'から借りる分：' + yen(over) + ' → <b>' + yen(Math.max(0, over - a)) + '</b>' : '') + fc;
      } else {
        const carry = overOf(p);
        el.innerHTML = mLabel(d.nextMonth) + 'の' + nm(p) + 'の予算に <b>+' + yen(a) + '</b>' + (carry > 0 ? '<br>（' + mLabel(d.nextMonth) + 'は前借りで ' + yen(carry) + ' 減っている分を戻せます）' : '');
      }
    };
    dd.querySelector('#tpAmt').addEventListener('input', prev); prev();
    dd.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { person = b.dataset.tp; draw(); });
    dd.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { month = b.dataset.tm; draw(); });
    dd.querySelector('#tpNo').onclick = closeDialog;
    dd.querySelector('#tpOk').onclick = async () => {
      const amount = Number(dd.querySelector('#tpAmt').value.replace(/[^\d]/g, ''));
      if (!amount) return;
      loading('追加しています');
      try {
        await api('topup', { person, amount, month }); closeDialog();
        toast(nm(person) + 'が' + yen(amount) + '追加しました（間違えたら 設定 → 追加で入れた交際費 から取り消せます）');
        S.monthData = null;
        if (S.screen === 'settings') loadTopups(); else renderResult();
      }
      catch (e) { closeDialog(); toast(errMsg(e)); }
    };
  };
  draw();
}
function topupListHtml() {
  const L = S.topupList || cacheGet('topups');
  if (!L) return '<div class="field"><span class="s13 sub">読み込み中…</span></div>';
  if (!L.length) return '<div class="field"><span class="s13 sub">まだありません</span></div>';
  const ml = m => Number(String(m).split('-')[1]) + '月分';
  return L.map(t => '<div class="field"><span class="col" style="gap:1px"><span><span class="dot ' + t.person + '" style="display:inline-block;margin-right:6px"></span>' + nm(t.person) + ' <b>+' + yen(t.amount) + '</b></span>' +
    '<span class="s11 sub">' + ml(t.month) + '・' + esc(String(t.createdAt).slice(5, 10).replace('-', '/')) + ' 入力</span></span>' +
    '<span class="row" style="gap:6px"><button data-move-topup="' + esc(t.id) + '" style="height:34px;padding:0 10px;border:1px solid var(--border);border-radius:17px;background:var(--card);color:var(--ink);font-size:12px">月を変える</button>' +
    '<button data-undo-topup="' + esc(t.id) + '" style="height:34px;padding:0 10px;border:1px solid var(--border);border-radius:17px;background:var(--card);color:var(--ink);font-size:12px">取り消す</button></span></div>').join('');
}
function loadTopups() {
  return api('topupList').then(L => { S.topupList = L; cacheSet('topups', L); const el = document.getElementById('tpList'); if (el) el.innerHTML = topupListHtml(); }).catch(() => {});
}
function moveTopup(id) {
  const L = S.topupList || []; const t = L.filter(x => x.id === id)[0]; if (!t) return;
  const cur = thisMonth(), opts = [shiftMonth(cur, -2), shiftMonth(cur, -1), cur, shiftMonth(cur, 1)];
  const dd = dialog('<div class="b s15">何月分にしますか？</div><span class="s12 sub">' + nm(t.person) + ' +' + yen(t.amount) + '（今は' + Number(t.month.split('-')[1]) + '月分）<br>オーバーした月の分にすると、その月のオーバーと次の月の前借りが消えます</span>' +
    '<div class="seg" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + opts.map(m => '<button data-mm="' + m + '" class="' + (m === t.month ? 'on' : '') + '">' + Number(m.split('-')[1]) + '月</button>').join('') + '</div>' +
    '<button class="btn sm ghost" id="n">やめる</button>');
  dd.querySelector('#n').onclick = closeDialog;
  dd.querySelectorAll('[data-mm]').forEach(b => b.onclick = async () => {
    if (b.dataset.mm === t.month) { closeDialog(); return; }
    loading('付け替えています');
    try { S.topupList = await api('topupMove', { id, month: b.dataset.mm }); cacheSet('topups', S.topupList); closeDialog(); S.monthData = null; toast(Number(b.dataset.mm.split('-')[1]) + '月分にしました'); const el = document.getElementById('tpList'); if (el) el.innerHTML = topupListHtml(); }
    catch (e) { closeDialog(); toast(errMsg(e)); }
  });
}
async function undoTopup(id) {
  const dd = dialog('<div class="b s15">この追加を取り消しますか？</div><button class="btn sm danger" id="y">取り消す</button><button class="btn sm ghost" id="n">やめる</button>');
  dd.querySelector('#n').onclick = closeDialog;
  dd.querySelector('#y').onclick = async () => {
    loading('取り消しています');
    try { await api('topupDelete', { id }); closeDialog(); toast('取り消しました'); S.monthData = null; if (S.screen === 'settings') loadTopups(); else renderResult(); } catch (e) { closeDialog(); toast(errMsg(e)); }
  };
}

/* ---------- 画面：明細の詳細 ---------- */
async function openDetail(id) {
  S.backTo = S.screen;
  loading('読み込み中');
  try { S.entry = await api('entry', { id }); closeDialog(); renderDetail(); }
  catch (e) { closeDialog(); toast(errMsg(e)); }
}
function renderDetail() {
  S.screen = 'detail';
  enterSub();
  const e = S.entry;
  const tag = w => '<span style="width:56px;text-align:center;font-size:11px;font-weight:700;color:#fff' + (w === 'b' ? ';color:var(--onInk)' : '') + ';background:' + (w === 'k' ? 'var(--k)' : w === 'm' ? 'var(--m)' : 'var(--b)') + ';border-radius:10px;padding:3px 0;flex-shrink:0">' + (w === 'b' ? '2人' : nm(w)) + '</span>';
  $app.innerHTML = '<div class="screen">' + bar('明細の詳細', S.backTo === 'result' ? 'result' : S.backTo === 'wish' ? 'wish' : 'home') + '<div class="body">' +
    '<div class="card pad col" style="gap:8px"><div class="between"><span class="b" style="font-size:16px">' + esc(entryTitle(e)) + '</span><span class="b" style="font-size:18px">' + yen(e.total) + '</span></div>' +
    '<div class="between s12 sub"><span>' + (e.store ? 'レシートの日付 ' : '日付 ') + e.date.replace(/-/g, '/') + '</span><span>入力 ' + nm(e.inputBy) + '（' + esc(e.createdAt.slice(5, 16).replace('-', '/')) + '）</span></div>' +
    '<div class="row s13" style="gap:16px"><span class="tk b">こうへい ' + yen(e.k) + '</span><span class="tm b">まあり ' + yen(e.m) + '</span></div>' +
    (e.payer ? '<span class="s12 sub">払った人：' + (e.payer === 'w' ? '共通財布' : nm(e.payer)) + '</span>' : '') + '</div>' +
    '<div class="card">' + e.items.map(it => '<div class="row s13" style="gap:8px;padding:11px 14px;border-bottom:1px solid var(--line)"><span style="flex:1;min-width:0">' + esc(it.name) + '</span><span class="s11 sub">' + esc(it.category) + '</span><span style="width:64px;text-align:right">' + yen(it.amount) + '</span>' + tag(it.who) + '</div>').join('') + '</div>' +
    '<span class="s11 sub">「振り分けを直す」で読み取り直後と同じ画面が開き、誰の分・カテゴリ・品名・金額を直せます。</span></div>' +
    '<div class="foot" style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button class="btn sm danger" data-act="delEntry">削除</button><button class="btn sm primary" data-act="editEntry">振り分けを直す</button></div>' + tabs(S.backTo === 'result' ? 'result' : S.backTo === 'wish' ? 'wish' : 'home') + '</div>';
}
function editEntry() {
  const e = S.entry;
  S.draft = { id: e.id, store: e.store, memo: e.memo, date: e.date, total: e.total, payer: e.payer, items: e.items.map(it => Object.assign({}, it)) };
  renderReceipt();
}
function delEntry() {
  const d = dialog('<div class="b s15">この明細を削除しますか？</div><div class="s12 sub">' + esc(entryTitle(S.entry)) + '（' + yen(S.entry.total) + '）は、2人とも見えなくなります。</div>' +
    '<button class="btn sm" style="background:var(--red);color:#fff" id="yes">削除する</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#yes').onclick = async () => {
    loading('削除しています');
    try { await api('delete', { id: S.entry.id }); closeDialog(); toast('削除しました'); go(S.backTo === 'result' ? 'result' : S.backTo === 'wish' ? 'wish' : 'home'); }
    catch (e) { closeDialog(); toast(errMsg(e)); }
  };
}

/* ---------- 画面：設定 ---------- */
/** 設定は3つ：settings＝交際費の設定、moveSettings＝引っ越しの設定、common＝トップの歯車（共通の設定） */
async function renderSettings(kind) {
  S.screen = kind || 'settings';
  enterSub();
  if (S.screen === 'settings') lsSet('fb_space', 'kosai'); else if (S.screen === 'moveSettings') lsSet('fb_space', 'move');
  const tb = S.screen === 'common' ? '' : tabs(S.screen);
  if (!S.settings) $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tb + '</div>';
  else drawSettings();
  const kindNow = S.screen;
  if (S.screen === 'settings') loadTopups();
  try { S.settings = await api('settings'); S.people = S.settings.people; cacheSet('settings', S.settings); if (S.screen === kindNow) drawSettings(); }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawSettings() {
  const st = S.settings, kind = S.screen;
  const other = S.me === 'k' ? 'm' : 'k';
  const h = t => '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">' + t + '</h2>';
  let body;
  if (kind === 'common') {
    const mv = moveSet(st);
    body = '<div class="screen">' + bar('設定', 'top') + '<div class="body" style="gap:10px">' +
      h('画面の明るさ（この端末だけ）') + '<div class="seg">' +
      [['auto', '自動'], ['light', 'ライト'], ['dark', 'ダーク']].map(o => '<button data-theme-pick="' + o[0] + '" class="' + (themePref() === o[0] ? 'on' : '') + '">' + o[1] + '</button>').join('') + '</div>' +
      '<span class="s11 sub" style="padding:0 4px">自動は、スマホのダークモードの設定に合わせます。</span>' +
      h('使う機能') + '<div class="card"><div class="field"><span>交際費</span><span class="s12 sub">いつも使う</span></div>' +
      '<div class="field"><div class="col" style="gap:2px"><span>引っ越し</span><span class="s11 sub">オフにするとトップに出なくなります。データは消えません</span></div>' +
      '<button class="switch ' + (mv.tab ? 'on' : '') + '" role="switch" aria-checked="' + mv.tab + '" aria-label="引っ越しを使う" data-act="moveTab"><span></span></button></div>' +
      [['lv', '生活費', '同棲後の家計簿（手取りの比率で出し合う）'], ['shop', '買い物リスト', '2人で共有。fliphomeのウィジェットにも出せます'], ['goal', '貯金の目標', '目標ごとに積立・余りを記録'], ['cal', '予定表', 'TimeTreeの代わり。その日に予定があるかを見る'], ['map', '生活圏マップ', '国領・多摩川エリア。オフの間はトップに出ません']].map(f =>
        '<div class="field"><div class="col" style="gap:2px"><span>' + f[1] + '</span><span class="s11 sub">' + f[2] + '</span></div>' +
        '<button class="switch ' + (feat(f[0]) ? 'on' : '') + '" role="switch" aria-checked="' + feat(f[0]) + '" aria-label="' + f[1] + 'を使う" data-feat="' + f[0] + '"><span></span></button></div>').join('') + '</div>' +
      h('端末') + '<div class="card">' +
      // 相手が登録済みなら「登録し直す」（スマホを替えた・ホーム画面のアプリで消えたとき用）、まだなら「招待する」
      '<button class="field" style="width:100%;background:none;border-left:none;border-right:none;border-top:none;text-align:left" data-invite="' + other + '"><span>' +
      (st.registered && st.registered[other] ? nm(other) + 'のスマホを登録し直す' : nm(other) + 'を招待する') + '</span><span class="s12 sub">コードを出す ›</span></button>' +
      '<button class="field" style="width:100%;background:none;border:none;text-align:left" data-invite="' + S.me + '"><span>自分の新しいスマホを追加（機種変更）</span><span class="s12 sub">›</span></button>' +
      (isAndroid() && S.me === 'k' ? '<button class="field" style="width:100%;background:none;border-left:none;border-right:none;border-bottom:none;text-align:left" data-act="fliphome"><span>fliphomeのウィジェットと連携</span><span class="s12 sub">›</span></button>' : '') +
      '</div><span class="s11 sub" style="padding:0 4px">この端末：' + nm(S.me) + '</span></div></div>';
  } else if (kind === 'moveSettings') {
    body = '<div class="screen"><div class="body" style="gap:10px"><h1 style="margin:0 0 4px;font-size:20px">引っ越しの設定</h1>' + moveSettings(st) + '</div>' + tabs('moveSettings') + '</div>';
  } else {
    body = '<div class="screen"><div class="body" style="gap:10px">' +
    '<h1 style="margin:0 0 4px;font-size:20px">交際費の設定</h1>' +
    '<h2 class="s12 sub" style="margin:4px 0 0;font-weight:500">予算</h2><div class="card">' +
    '<div class="field"><label for="bk" class="row" style="gap:6px"><span class="dot k"></span>こうへいが出す額（月）</label><input id="bk" inputmode="numeric" value="' + st.budget.k + '"></div>' +
    '<div class="field"><label for="bm" class="row" style="gap:6px"><span class="dot m"></span>まありが出す額（月）</label><input id="bm" inputmode="numeric" value="' + st.budget.m + '"></div>' +
    '<div class="field"><span class="sub">合計の予算</span><b>' + yen(st.budget.k + st.budget.m) + '</b></div></div>' +
    '<span class="s11 sub" style="padding:0 4px">変更は今月から反映され、過去の月はそのまま残ります。余った分は繰り越さず、毎月1日にリセットします。</span>' +
    '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">追加で入れた交際費</h2>' +
    '<div class="card" id="tpList">' + topupListHtml() + '</div>' +
    '<button class="btn sm outline" data-act="topup">交際費を追加で入れる</button>' +
    '<span class="s11 sub" style="padding:0 4px">前借りした分を入れたときなどに使います。間違えて入れたら、ここの「取り消す」で消せます。</span>' +
    '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">記録</h2><div class="card"><div class="field">' +
    '<div class="col" style="gap:2px"><span>払った人も記録する</span><span class="s11 sub">共通財布をやめたとき用。オンで精算額を表示</span></div>' +
    '<button class="switch ' + (st.payerTracking ? 'on' : '') + '" role="switch" aria-checked="' + st.payerTracking + '" aria-label="払った人も記録する" data-act="payer"><span></span></button></div></div>' +
    '<div class="between" style="margin-top:8px"><h2 class="s12 sub" style="margin:0;font-weight:500">カテゴリ</h2><button data-act="addCat" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 追加</button></div>' +
    '<div class="card">' + st.categories.map((c, i) => '<div class="field" style="padding:6px 8px 6px 16px"><span style="flex:1">' + esc(c) + '</span>' +
      '<button class="icon-btn" style="width:36px;height:36px" aria-label="上へ" data-cup="' + i + '">' + ICON.up + '</button>' +
      '<button class="icon-btn" style="width:36px;height:36px" aria-label="下へ" data-cdown="' + i + '">' + ICON.down + '</button>' +
      '<button style="border:none;background:none;color:var(--sub);font-size:12px;height:36px" data-cedit="' + i + '">編集</button></div>').join('') + '</div>' +
    '<span class="s11 sub" style="padding:0 4px">画面の明るさ・端末の登録・使う機能は、トップの右上の歯車にあります。</span>' +
    '</div>' + tabs('settings') + '</div>';
  }
  $app.innerHTML = body;
  const saveB = async () => {
    const k = Number($app.querySelector('#bk').value.replace(/[^\d]/g, '')), m = Number($app.querySelector('#bm').value.replace(/[^\d]/g, ''));
    try { st.budget = await api('budget', { k, m }); toast('予算を変更しました（今月から）'); drawSettings(); } catch (e) { toast(errMsg(e)); }
  };
  if ($app.querySelector('#bk')) { $app.querySelector('#bk').addEventListener('change', saveB); $app.querySelector('#bm').addEventListener('change', saveB); }
  if ($app.querySelector('#mvb')) $app.querySelector('#mvb').addEventListener('change', async e => {
    const amount = Number(e.target.value.replace(/[^\d]/g, ''));
    try {
      const v = await api('moveBudget', { amount });
      st.move = Object.assign(moveSet(st), { budget: v }); cacheSet('settings', st);
      if (S.move) { S.move.budget = v; cacheSet('move', S.move); }
      toast('家具家電の予算を変更しました'); drawSettings();
    } catch (er) { toast(errMsg(er)); }
  });
}
/* 画面の明るさ（端末ごと）：auto＝スマホの設定に合わせる */
function themePref() { return lsGet('fb_theme') || 'auto'; }
function applyTheme() {
  const pref = themePref();
  const dark = pref === 'dark' || (pref === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', dark ? '#16181C' : '#F6F5F1');
}
if (window.matchMedia) { const mq = window.matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(() => applyTheme()); }
applyTheme();
function moveSet(st) { return Object.assign({ budget: 1000000, tab: true }, st.move || {}); }
function moveSettings(st) {
  const mv = moveSet(st);
  return '<h2 class="s12 sub" style="margin:4px 0 0;font-weight:500">予算</h2><div class="card">' +
    '<div class="field"><label for="mvb">家具家電の予算</label><input id="mvb" inputmode="numeric" value="' + mv.budget + '"></div></div>' +
    '<span class="s11 sub" style="padding:0 4px">引っ越しが終わったら、トップの歯車の「使う機能」でオフにできます。データは消えません。</span>' +
    '<div class="between" style="margin-top:8px"><h2 class="s12 sub" style="margin:0;font-weight:500">部屋</h2><button data-act="addRoom" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 追加</button></div>' +
    '<div class="card">' + mvRooms().map((c, i) => '<div class="field" style="padding:6px 8px 6px 16px"><span style="flex:1;display:flex;flex-direction:column;gap:1px"><span>' + esc(c) + '</span><span class="s11 sub">' + roomTabLabel(c) + '</span></span>' +
      '<button class="icon-btn" style="width:36px;height:36px" aria-label="上へ" data-mrup="' + i + '">' + ICON.up + '</button>' +
      '<button class="icon-btn" style="width:36px;height:36px" aria-label="下へ" data-mrdown="' + i + '">' + ICON.down + '</button>' +
      '<button style="border:none;background:none;color:var(--sub);font-size:12px;height:36px" data-mredit="' + i + '">編集</button></div>').join('') + '</div>' +
    '<span class="s11 sub" style="padding:0 4px">部屋を消すと、その部屋の品目は「未定」に出ます。</span>' +
    '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">候補のサイズ</h2>' +
    '<button class="btn sm outline" data-act="sizeAll">サイズをまとめて取る</button>' +
    '<span class="s11 sub" style="padding:0 4px;line-height:1.6">候補のリンクから、幅と奥行きを取ってきます（無料）。ニトリなど取れないお店は、候補の「直す」で手入力かスクショで入れてください。間取り図に家具を置くときに使えます。</span>';
}
function roomTabLabel(r) { const t = roomTabs()[r] || ['家具家電', '日用品']; return t.length > 1 ? '家具家電・日用品' : t[0] + 'だけ'; }
async function saveRooms(list, renames, tabs) {
  try {
    const d = await api('moveRooms', { names: list, renames: renames || {}, tabs: tabs || {} });
    S.move = d; cacheSet('move', d);
    S.settings.move = Object.assign(moveSet(S.settings), { rooms: d.rooms, roomTabs: d.roomTabs }); cacheSet('settings', S.settings);
    drawSettings();
  } catch (e) { toast(errMsg(e)); }
}
function editRoom(i) {
  const rooms = mvRooms().slice();
  const isNew = i < 0;
  const cur = isNew ? ['家具家電', '日用品'] : (roomTabs()[rooms[i]] || ['家具家電', '日用品']).slice();
  const d = dialog('<div class="b s15">' + (isNew ? '部屋を追加' : '部屋を編集') + '</div>' +
    '<input id="rname" maxlength="12" value="' + esc(isNew ? '' : rooms[i]) + '" placeholder="例：ベランダ" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<span class="s12 sub">どのタブに出す？（両方選べます）</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
    ['家具家電', '日用品'].map(t => '<button data-rt="' + t + '" class="' + (cur.indexOf(t) >= 0 ? 'on' : '') + '">' + t + '</button>').join('') + '</div>' +
    '<button class="btn sm primary" id="ok">保存</button>' + (isNew ? '' : '<button class="btn sm danger" id="rm">この部屋を消す</button>') + '<button class="btn sm ghost" id="no">やめる</button>');
  d.querySelectorAll('[data-rt]').forEach(b => b.onclick = ev => {
    ev.stopPropagation();
    const t = b.dataset.rt, k = cur.indexOf(t);
    if (k >= 0) { if (cur.length < 2) { toast('どちらか1つは選んでください'); return; } cur.splice(k, 1); } else cur.push(t);
    b.classList.toggle('on', cur.indexOf(t) >= 0);
  });
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = () => {
    const v = d.querySelector('#rname').value.trim(); if (!v || v === MV_NOROOM) return;
    const ren = {}, tb = {};
    if (isNew) rooms.push(v); else { if (rooms[i] !== v) ren[rooms[i]] = v; rooms[i] = v; }
    tb[v] = cur.slice();
    closeDialog(); saveRooms(rooms, ren, tb);
  };
  if (!isNew) d.querySelector('#rm').onclick = () => { if (rooms.length < 2) return; rooms.splice(i, 1); closeDialog(); saveRooms(rooms, {}); };
  setTimeout(() => d.querySelector('#rname').focus(), 50);
}
async function saveCats(list) {
  try { S.settings.categories = await api('categories', { names: list }); if (S.summary) S.summary.categories = S.settings.categories; drawSettings(); }
  catch (e) { toast(errMsg(e)); }
}
function editCat(i) {
  const cats = S.settings.categories.slice();
  const isNew = i < 0;
  const d = dialog('<div class="b s15">' + (isNew ? 'カテゴリを追加' : 'カテゴリを編集') + '</div>' +
    '<input id="cname" maxlength="12" value="' + esc(isNew ? '' : cats[i]) + '" placeholder="例：プレゼント" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<button class="btn sm primary" id="ok">保存</button>' + (isNew ? '' : '<button class="btn sm danger" id="rm">このカテゴリを消す</button>') + '<button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = () => { const v = d.querySelector('#cname').value.trim(); if (!v) return; if (isNew) cats.push(v); else cats[i] = v; closeDialog(); saveCats(cats); };
  if (!isNew) d.querySelector('#rm').onclick = () => { cats.splice(i, 1); closeDialog(); saveCats(cats); };
  setTimeout(() => d.querySelector('#cname').focus(), 50);
}
async function invite(person) {
  loading('リンクを作っています');
  try {
    const r = await api('invite', { person, label: 'phone' });
    closeDialog();
    // LINEで押したときも、いつも使っているブラウザで開くようにする（LINEの中のブラウザだと登録が残らない）
    const url = location.origin + location.pathname + '?invite=' + r.code + '&openExternalBrowser=1';
    const self = person === S.me;
    const who = self ? '新しいスマホ' : nm(person);
    // リンク用の文（アイコンがない人・Android向け）と、コードだけの文（iPhoneのホーム画面アプリ向け）
    const linkText = (self ? 'ふたりぶん：新しいスマホで開いてください' : 'ふたりぶん（2人の交際費アプリ）\nこのリンクを開くだけで使えます') +
      '（' + r.days + '日間有効・1回だけ）\n' + url;
    const codeText = 'ふたりぶんのアイコンから開いて、この数字を入れてね：' + r.short + '（' + r.days + '日間有効）';
    const send = async (text) => { try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('コピーしました'); } } catch (e) {} };
    const d = dialog('<div class="b s15">' + (self ? '新しいスマホを登録' : nm(person) + 'のスマホを登録') + '</div>' +
      (r.short ? '<div style="font-size:40px;font-weight:700;letter-spacing:10px;text-align:center;padding:4px 0">' + esc(r.short) + '</div>' +
        '<div class="s12 sub" style="line-height:1.6">ホーム画面の「ふたりぶん」アイコンから開いて、この数字を入れると登録されます。（' + r.days + '日間有効・1回だけ）</div>' +
        '<button class="btn sm primary" id="shCode">コードだけ送る</button>' : '') +
      '<div class="s12 sub" style="line-height:1.6;margin-top:4px">アイコンがまだない場合（Androidなど）は、リンクを送って開いてもらいます。' + (self ? '古いスマホは使えなくなります。' : '') + '</div>' +
      '<button class="btn sm ghost" id="shLink">リンクを送る</button><button class="btn sm ghost" id="no">閉じる</button>');
    d.querySelector('#no').onclick = closeDialog;
    d.querySelector('#shLink').onclick = () => send(linkText);
    if (r.short) d.querySelector('#shCode').onclick = () => send(codeText);
  } catch (e) { closeDialog(); toast(errMsg(e)); }
}
async function linkFliphome() {
  loading('連携の準備をしています');
  try {
    const r = await api('invite', { person: S.me, label: 'widget' });
    closeDialog();
    const q = 'code=' + encodeURIComponent(r.code) + '&api=' + encodeURIComponent(API_URL) + '&app=' + encodeURIComponent(location.origin + location.pathname);
    const href = 'intent://futaribun?' + q + '#Intent;scheme=fliphome;package=com.iwasaki.fliphome;end';
    const d = dialog('<div class="b s15">fliphomeと連携</div><div class="s12 sub" style="line-height:1.6">下のボタンを押すとfliphomeが開き、「ふたりぶんと連携しました」と出れば完了です。</div>' +
      '<a class="btn sm primary" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="' + esc(href) + '">fliphomeを開いて連携する</a><button class="btn sm ghost" id="no">閉じる</button>');
    d.querySelector('#no').onclick = closeDialog;
  } catch (e) { closeDialog(); toast(errMsg(e)); }
}

/* ---------- ホーム画面に追加の案内（初回だけ） ---------- */
function maybeA2HS() {
  if (isStandalone() || lsGet('fb_a2hs')) return;
  lsSet('fb_a2hs', '1');
  sheet('<span class="b s15">ホーム画面に追加すると、アプリのように開けます</span>' +
    '<div class="card" style="background:var(--bg);padding:14px;line-height:1.8;font-size:13px">' +
    (isIOSChrome() ? '1. アドレスバーの右の共有ボタン（□に↑）を押す<br>2.「ホーム画面に追加」を押す<br>3. 右上の「追加」を押す'
      : isIOS() ? '1. 下の共有ボタン（□に↑）を押す<br>2.「ホーム画面に追加」を押す<br>3. 右上の「追加」を押す'
      : '1. 右上の︙を押す<br>2.「ホーム画面に追加」を押す<br>3.「追加」（または「インストール」）を押す') + '</div>' +
    '<button class="btn sm ghost" data-act="closeSheet">あとで</button>');
}

/* ---------- 戻るボタン ----------
   ホーム以外の画面に入ったら履歴を1つだけ積む。戻るを押すとホームに戻る。
   ホームで戻ると、いつもどおりアプリを閉じる。 */
function inSub() { return !!(history.state && history.state.fbSub); }
function enterSub() { if (!inSub()) history.pushState({ fbSub: 1 }, ''); }
function hasUnsaved() {
  if (S.screen === 'receipt' && S.draft && S.draft.items && S.draft.items.length) return true;
  if (S.screen === 'manual' && S.manual && (S.manual.amount || S.manual.who || S.manual.category)) return true;
  if (S.screen === 'moveEdit' && S.moveForm && S.moveForm.dirty) return true;
  if (S.screen === 'moveCand' && S.candForm && S.candForm.dirty) return true;
  if (S.screen === 'lvReceipt' && S.lvDraft && S.lvDraft.dirty) return true;
  if (S.screen === 'lvManual' && S.lvManual && (S.lvManual.amount || S.lvManual.category)) return true;
  if (S.screen === 'goalEdit' && S.goalForm && S.goalForm.dirty) return true;
  return false;
}
/** 戻ったときの行き先。トップ ← 各機能のホーム ← その先の画面 */
function parentOf(sc) {
  switch (sc) {
    case 'home': case 'move': case 'common': case 'lvHome': case 'shop': case 'goals': case 'cal': case 'wish': case 'roulette': case 'areaMap': return 'top';
    case 'lvResult': case 'lvSettings': case 'lvManual': return 'lvHome';
    case 'lvDetail': return S.lvBack || 'lvHome';
    case 'lvReceipt': return S.lvDraft && S.lvDraft.id ? 'lvDetail' : 'lvHome';
    case 'goalDetail': return 'goals';
    case 'goalEdit': return S.goalForm && S.goalForm.id ? 'goalDetail' : 'goals';
    case 'result': case 'settings': case 'manual': return 'home';
    case 'detail': return S.backTo === 'result' ? 'result' : S.backTo === 'wish' ? 'wish' : 'home';
    case 'receipt': return S.draft && S.draft.id ? 'detail' : 'home';
    case 'moveSettings': case 'moveItem': return 'move';
    case 'moveCand': return 'moveItem';
    case 'moveEdit': return S.moveForm && S.moveForm.id ? 'moveItem' : 'move';
    default: return '';
  }
}
function clearForms() { S.draft = null; S.manual = null; S.moveForm = null; S.candForm = null; S.lvDraft = null; S.lvManual = null; S.goalForm = null; }
let goingTop = false;
window.addEventListener('popstate', () => {
  if (document.getElementById('dlg') || document.getElementById('sht') || document.getElementById('planv')) {
    // 開いている確認やシート・間取り図を閉じるだけにする
    closeDialog(); closeSheet(); closePlan();
    if (S.screen !== 'top') enterSub();
    return;
  }
  if (goingTop) { goingTop = false; clearForms(); renderTop(); window.scrollTo(0, 0); return; }
  const up = parentOf(S.screen) || 'top';
  if (hasUnsaved()) {
    enterSub();
    const d = dialog('<div class="b s15">保存せずに戻りますか？</div><div class="s12 sub">入力した内容は消えます。</div>' +
      '<button class="btn sm danger" id="leave">保存せずに戻る</button><button class="btn sm ghost" id="stay">入力を続ける</button>');
    d.querySelector('#stay').onclick = closeDialog;
    d.querySelector('#leave').onclick = () => { closeDialog(); clearForms(); go(up); };
    return;
  }
  clearForms(); closeSheet();
  if (up === 'top') { renderTop(); window.scrollTo(0, 0); return; }
  go(up);
});

/* ---------- 画面の切り替え ---------- */
function go(screen) {
  closeSheet();
  if (screen === 'top') { if (inSub()) { goingTop = true; history.back(); return; } renderTop(); window.scrollTo(0, 0); return; }
  enterSub();
  if (screen === 'home') renderHome();
  else if (screen === 'result') renderResult();
  else if (screen === 'settings' || screen === 'moveSettings' || screen === 'common') renderSettings(screen);
  else if (screen === 'detail') renderDetail();
  else if (screen === 'moveF' || screen === 'moveD') { S.moveCat = screen === 'moveD' ? '日用品' : '家具家電'; renderMove(); }
  else if (screen === 'move') renderMove();
  else if (screen === 'moveItem') renderMoveItem();
  else if (screen === 'lvHome') renderLvHome();
  else if (screen === 'lvResult') renderLvResult();
  else if (screen === 'lvSettings') renderLvSettings();
  else if (screen === 'lvDetail') renderLvDetail();
  else if (screen === 'lvReceipt') renderLvReceipt();
  else if (screen === 'lvManual') renderLvManual();
  else if (screen === 'shop') renderShop();
  else if (screen === 'wish') renderWish();
  else if (screen === 'roulette') renderRoulette();
  else if (screen === 'areaMap') renderAreaMap();
  else if (screen === 'goals') renderGoals();
  else if (screen === 'cal') renderCal();
  else if (screen === 'goalDetail') renderGoalDetail();
  else if (screen === 'goalEdit') renderGoalEdit();
  window.scrollTo(0, 0);
}

/* ---------- 画面：トップ（機能を選ぶ） ---------- */
function renderTop() {
  S.screen = 'top'; lsSet('fb_space', 'top');
  drawTop();
  api('summary', { month: thisMonth() }).then(d => { S.summary = d; S.people = d.people; cacheSet('summary', d); if (S.screen === 'top') drawTop(); }).catch(e => { if (!S.token) renderNotRegistered(); });
  if (moveTabOn() && !mvPending) api('move').then(d => { if (mvPending) return; S.move = d; cacheSet('move', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  if (feat('lv')) api('lvMonth', { month: thisMonth() }).then(d => { S.lv = d; cacheSet('lv_' + d.month, d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  if (feat('shop') && !shopPending) api('shop').then(d => { if (shopPending) return; S.shop = d; cacheSet('shop', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  if (feat('cal')) api('cal', { month: thisMonth() }).then(d => { if (calPending) return; S.cal = d; S.calMonth = S.calMonth || d.month; cacheSet('cal_' + d.month, d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  if (feat('goal')) api('goals').then(d => { S.goals = d; cacheSet('goals', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  api('wish').then(d => { S.wish = d; cacheSet('wish', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  api('memo').then(d => { S.memos = d; cacheSet('memos', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
  api('roulette').then(d => { S.roulette = d; cacheSet('roulette', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
}
function drawTop() {
  const d = S.summary, mv = S.move;
  const card = (go, title, body) => '<button data-go="' + go + '" class="card pad col" style="gap:8px;border:none;text-align:left;width:100%;color:var(--ink)">' +
    '<div class="between"><span class="b" style="font-size:17px">' + title + '</span><span class="sub" style="font-size:18px">›</span></div>' + body + '</button>';
  const kosai = d ? '<span class="s12 sub">' + monthLabel(d.month) + 'の残り</span>' +
    '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:28px;font-weight:700;' + (d.remaining < 0 ? 'color:var(--red)' : '') + '">' + yen(d.remaining) + '</span><span class="s13 sub">/ ' + yen(d.budget.k + d.budget.m) + '</span></div>' +
    '<span class="s12"><span class="tk">こうへい ' + yen(d.k) + '</span>　<span class="tm">まあり ' + yen(d.m) + '</span></span>' +
    (d.draftCount ? '<span class="s12" style="color:#F0A060">未振り分けの下書き ' + d.draftCount + '件</span>' : '')
    : '<span class="s13 sub">読み込み中…</span>';
  let move = '';
  if (moveTabOn()) {
    if (mv && mv.totals) {
      const t = mv.totals[mv.cats[0]], rem = mv.budget - t.expect;
      const left = mv.items.filter(i => i.status !== 'bought').length;
      move = card('move', '引っ越し', '<span class="s12 sub">家具家電の予算の残り（見込み）</span>' +
        '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:28px;font-weight:700;' + (rem < 0 ? 'color:var(--red)' : '') + '">' + (rem < 0 ? yen(-rem) + ' オーバー' : yen(rem)) + '</span><span class="s13 sub">/ ' + yen(mv.budget) + '</span></div>' +
        '<span class="s12 sub">まだ買っていない物 ' + left + '件' + (t.unknown ? '・金額未定 ' + t.unknown + '件' : '') + '</span>');
    } else move = card('move', '引っ越し', '<span class="s13 sub">読み込み中…</span>');
  }
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="between" style="min-height:44px"><h1 style="margin:0;font-size:22px">ふたりぶん</h1>' +
    '<button class="icon-btn" data-go="common" aria-label="設定">' + ICON.gear('currentColor') + '</button></div>' +
    card('home', '交際費', kosai) + memoCard() + move + topExtra(card) + wishCard(card) + rouletteCard(card) +
    '</div></div>';
  maybeA2HS();
}

function wishCard(card) {
  const d = S.wish || cacheGet('wish');
  if (!d) return '';
  const todo = d.items.filter(i => !i.done);
  return card('wish', '行きたい店', todo.length
    ? '<span class="s13">' + todo.slice(0, 4).map(i => esc(i.name)).join('・') + (todo.length > 4 ? ' ほか' + (todo.length - 4) + '件' : '') + '</span>'
    : '<span class="s13 sub">行きたい店をメモしておけます</span>');
}
function topExtra(card) {
  let h = '';
  if (feat('lv')) {
    const d = S.lv || cacheGet('lv_' + thisMonth());
    h += card('lvHome', '生活費', d ? '<span class="s12 sub">' + monthLabel(d.month) + 'の使える残り</span><div class="row" style="align-items:baseline;gap:6px"><span style="font-size:28px;font-weight:700;' + (d.remaining < 0 ? 'color:var(--red)' : '') + '">' + yen(d.remaining) + '</span><span class="s13 sub">/ ' + yen(d.usable) + '</span></div>' + (d.pending ? '<span class="s12" style="color:#F0A060">金額待ちの固定費 ' + d.pending + '件</span>' : '') : '<span class="s13 sub">読み込み中…</span>');
  }
  if (feat('shop')) {
    const d = S.shop || cacheGet('shop');
    const todo = d ? d.items.filter(i => !i.done) : null;
    h += card('shop', '買い物リスト', todo ? (todo.length ? '<span class="s13">' + todo.slice(0, 4).map(i => esc(i.name)).join('・') + (todo.length > 4 ? ' ほか' + (todo.length - 4) + '件' : '') + '</span>' : '<span class="s13 sub">買う物はありません</span>') : '<span class="s13 sub">読み込み中…</span>');
  }
  if (feat('cal')) {
    const d = cacheGet('cal_' + thisMonth());
    const nx = d ? d.next : null;
    h += card('cal', '予定表', nx ? (nx.length ? nx.slice(0, 3).map(e => '<div class="row s13" style="gap:8px"><span style="width:4px;height:16px;border-radius:2px;background:' + calColor(e.who) + '"></span><span class="sub" style="flex-shrink:0">' + (e.date === d.today ? '今日' : Number(e.date.slice(5, 7)) + '/' + Number(e.date.slice(8)) + '（あと' + Math.round((new Date(e.date) - new Date(d.today)) / 86400000) + '日）') + (e.minute != null ? ' ' + calTime(e.minute) : '') + '</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(e.title) + '</span></div>').join('') : '<span class="s13 sub">これからの予定はありません</span>') : '<span class="s13 sub">読み込み中…</span>');
  }
  if (feat('map')) {
    h += card('areaMap', '生活圏マップ', '<span class="s13 sub">' + esc(AREA_MAP.centerName) + 'を中心に、' + esc(AREA_MAP.areaName) + 'エリアの暮らしの場所</span>');
  }
  if (feat('goal')) {
    const d = S.goals || cacheGet('goals');
    h += card('goals', '貯金の目標', d ? (d.goals.length ? d.goals.slice(0, 3).map(g => '<div class="between s13"><span>' + esc(g.name) + '</span><span class="b">' + yen(g.saved) + (g.target ? '<span class="s11 sub" style="font-weight:400"> / ' + yen(g.target) + '</span>' : '') + '</span></div>').join('') : '<span class="s13 sub">目標はまだありません</span>') : '<span class="s13 sub">読み込み中…</span>');
  }
  return h;
}

document.addEventListener('click', ev => {
  const t = ev.target.closest('button,[data-go],[data-mvitem],[data-shopitem]');
  if (!t) return;
  const ds = t.dataset;
  if (ds.go) {
    if (hasUnsaved()) {
      const dl = dialog('<div class="b s15">保存せずに移動しますか？</div><div class="s12 sub">入力した内容は消えます。</div>' +
        '<button class="btn sm danger" id="leave">保存せずに移動する</button><button class="btn sm ghost" id="stay">入力を続ける</button>');
      dl.querySelector('#stay').onclick = closeDialog;
      dl.querySelector('#leave').onclick = () => { closeDialog(); clearForms(); go(ds.go); };
      return;
    }
    return go(ds.go);
  }
  if (Object.keys(ds).some(k => /^lv/.test(k))) return lvClick(ds, t);
  if (Object.keys(ds).some(k => /^shop/.test(k))) return shopClick(ds);
  if (Object.keys(ds).some(k => /^roul/.test(k))) return rouletteClick(ds);
  if (Object.keys(ds).some(k => /^wish/.test(k))) return wishClick(ds);
  if (ds.tpl) return tplUse(ds.tpl);
  if (ds.memodel) {
    return api('memoDelete', { id: ds.memodel }).then(d => { S.memos = d; cacheSet('memos', d); if (S.screen === 'top') drawTop(); }).catch(e => toast(errMsg(e)));
  }
  if (Object.keys(ds).some(k => /^cal/.test(k))) return calClick(ds);
  if (Object.keys(ds).some(k => /^(goal|gmode|gsrc)/.test(k))) return goalClick(ds);
  if (ds.entry) return openDetail(ds.entry);
  if (ds.month) { S.month = shiftMonth(S.month, Number(ds.month)); S.monthData = null; S.review = null; S.reviewMonth = ''; return renderResult(); }
  if (ds.filter) { S.filter = ds.filter; return drawResult(S.monthData); }
  if (ds.all) { S.draft.items.forEach(it => { it.who = ds.all; }); return renderReceipt(); }
  if (ds.who) { const p = ds.who.split(':'); S.draft.items[Number(p[0])].who = p[1]; return renderReceipt(); }
  if (ds.del) { S.draft.items.splice(Number(ds.del), 1); return renderReceipt(); }
  if (ds.payer) { if (S.screen === 'manual') { S.manual.payer = ds.payer; return renderManual(); } S.draft.payer = ds.payer; return renderReceipt(); }
  if (ds.mwho) { S.manual.who = ds.mwho; return renderManual(); }
  if (ds.mcat) { S.manual.category = ds.mcat; return renderManual(); }
  if (ds.sign) { S.manual.sign = Number(ds.sign); return renderManual(); }
  if (ds.cup || ds.cdown) {
    const i = Number(ds.cup || ds.cdown), j = ds.cup ? i - 1 : i + 1, c = S.settings.categories.slice();
    if (j < 0 || j >= c.length) return; const tmp = c[i]; c[i] = c[j]; c[j] = tmp; return saveCats(c);
  }
  if (ds.cedit) return editCat(Number(ds.cedit));
  if (ds.invite) return invite(ds.invite);
  if (ds.feat) {
    const k = ds.feat, on = !feat(k), st = S.settings, label = { lv: '生活費', shop: '買い物リスト', goal: '貯金の目標', cal: '予定表', map: '生活圏マップ' }[k];
    return api('feature', { key: k, on }).then(v => { st.features = Object.assign({}, st.features, { [k]: v }); cacheSet('settings', st); if (!v && lsGet('fb_space') === k) lsSet('fb_space', 'top'); drawSettings(); toast(v ? label + 'をトップに出しました' : label + 'をオフにしました'); }).catch(e => toast(errMsg(e)));
  }
  if (ds.undoTopup) return undoTopup(ds.undoTopup);
  if (ds.moveTopup) return moveTopup(ds.moveTopup);
  if (ds.mvcat) { S.moveCat = ds.mvcat; return drawMove(); }
  if (ds.mvitem) { if (mvSaving(ds.mvitem)) { toast('保存が終わるまで少し待ってください'); return; } S.moveItemId = ds.mvitem; return go('moveItem'); }
  if (ds.themePick) { lsSet('fb_theme', ds.themePick); applyTheme(); return drawSettings(); }
  if (ds.mvcheck) {
    const it = S.move.items.filter(x => x.id === ds.mvcheck)[0]; if (!it) return;
    if (mvSaving(it.id)) { toast('保存が終わるまで少し待ってください'); return; }
    const to = it.status === 'bought' ? 'consider' : 'bought';
    it.status = to; mvRecalc(S.move); drawMove();
    return mvSend('moveStatus', { id: it.id, status: to }, '「' + it.name + '」を' + MV_STATUS[to] + 'にする');
  }
  if (ds.mvaddroom) return openMoveEdit(null, ds.mvaddroom);
  if (ds.mvfroom) { S.moveForm.room = ds.mvfroom === MV_NOROOM ? '' : ds.mvfroom; S.moveForm.dirty = true; return renderMoveEdit(); }
  if (ds.mrup || ds.mrdown) {
    const i = Number(ds.mrup || ds.mrdown), j = ds.mrup ? i - 1 : i + 1, c = mvRooms().slice();
    if (j < 0 || j >= c.length) return; const tmp = c[i]; c[i] = c[j]; c[j] = tmp; return saveRooms(c, {});
  }
  if (ds.mredit) return editRoom(Number(ds.mredit));
  if (ds.mvfcat) { S.moveForm.category = ds.mvfcat; S.moveForm.dirty = true; return renderMoveEdit(); }
  if (ds.mvstatus) { const it = mvItem(); if (!it || it.status === ds.mvstatus) return; it.status = ds.mvstatus; mvRecalc(S.move); renderMoveItem(); return mvSend('moveStatus', { id: it.id, status: ds.mvstatus }, '「' + it.name + '」を' + MV_STATUS[ds.mvstatus] + 'にする'); }
  if (ds.mvpick) {
    const it = mvItem(); if (!it) return;
    if (mvSaving(ds.mvpick)) { toast('保存が終わるまで少し待ってください'); return; }
    const off = it.chosen === ds.mvpick;
    it.chosen = off ? '' : ds.mvpick; mvRecalc(S.move); renderMoveItem(); window.scrollTo(0, 0);
    return mvSend('candPick', { itemId: it.id, candId: off ? '' : ds.mvpick }, '「' + it.name + '」の候補を' + (off ? '選ぶのをやめる' : '選ぶ'));
  }
  if (ds.mvcand) { const it = mvItem(); const c = it && it.cands.filter(x => x.id === ds.mvcand)[0]; if (c && mvSaving(c.id)) { toast('保存が終わるまで少し待ってください'); return; } if (c) openCand(c); return; }
  switch (ds.act) {
    case 'capture': return openCapture();
    case 'manual': S.manual = null; return openManual();
    case 'closeSheet': return closeSheet();
    case 'addItem': {
      const cats = (S.summary && S.summary.categories) || ['その他'];
      S.draft.items.push({ name: '品目', category: cats[cats.length - 1], amount: 0, who: '' });
      return renderReceipt();
    }
    case 'saveDraft': return saveDraft();
    case 'saveManual': return saveManual();
    case 'share': return share();
    case 'editEntry': return editEntry();
    case 'delEntry': return delEntry();
    case 'payer': return api('payerTracking', { on: !S.settings.payerTracking }).then(v => { S.settings.payerTracking = v; drawSettings(); }).catch(e => toast(errMsg(e)));
    case 'addCat': return editCat(-1);
    case 'fliphome': return linkFliphome();
    case 'topup': return openTopup();
    case 'openDraft': return openDraftList();
    case 'tplAdd': return tplAdd();
    case 'memoAdd': return memoAdd();
    case 'search': return doSearch();
    case 'pending': return openPending();
    case 'review': return openReview();
    case 'csvMonth': return exportCsv(false);
    case 'csvAll': return exportCsv(true);
    case 'applySuggest': {
      const g = S.suggest; if (!g) return;
      if (S.screen === 'manual' && S.manual) {
        if (g.category) S.manual.category = g.category;
        if (g.who) S.manual.who = g.who;
        return renderManual();
      }
      if (S.draft) {
        S.draft.items.forEach(it => {
          if (g.who && !it.who) it.who = g.who; // 未選択の分だけ。決めた分は上書きしない
          if (g.category && (!it.category || it.category === 'その他')) it.category = g.category;
        });
        return renderReceipt();
      }
      return;
    }
    case 'searchClear': S.searchQ = ''; S.searchResults = null; return drawResult(S.monthData);
    case 'shortcode': return showShortCode();
    case 'moveAdd': return openMoveEdit(null);
    case 'planOpen': return planOpen();
    case 'candShot': return candShot();
    case 'sizeAll': return sizeAll();
    case 'addRoom': return editRoom(-1);
    case 'moveEdit': return openMoveEdit(mvItem());
    case 'moveSave': return saveMoveItem();
    case 'moveDel': return delMoveItem();
    case 'candAdd': return openCand(null);
    case 'candSave': return saveCand();
    case 'candDel': return delCand();
    case 'moveTab': {
      const st = S.settings, on = !moveSet(st).tab;
      return api('moveTab', { on }).then(v => { st.move = Object.assign(moveSet(st), { tab: v }); cacheSet('settings', st); if (!v && lsGet('fb_space') === 'move') lsSet('fb_space', 'top'); drawSettings(); toast(v ? '引っ越しをトップに出しました' : '引っ越しをオフにしました'); }).catch(e => toast(errMsg(e)));
    }
  }
});

/* ---------- 画面：引っ越し ----------
   買う物（品目）と候補（店・商品名・金額・リンク）を2人で登録して、合計を見る。
   交際費の数字とは別（データも計算も混ぜない）。部屋ごとに分け、長押しで並べ替える。 */
const MV_STATUS = { consider: '検討中', bought: '購入済み' };
const MV_NOROOM = '未定';
function moveTabOn() { return !(S.settings && S.settings.move && S.settings.move.tab === false); }
function mvItem() { return S.move && S.move.items.filter(i => i.id === S.moveItemId)[0]; }
function mvRooms() { return (S.move && S.move.rooms) || (S.settings && S.settings.move && S.settings.move.rooms) || ['リビング', 'キッチン', '寝室', 'まありの部屋', 'こうへいの部屋', '洗面所', '風呂', 'トイレ', '玄関']; }
function roomTabs() { return (S.move && S.move.roomTabs) || (S.settings && S.settings.move && S.settings.move.roomTabs) || {}; }
function roomIn(r, cat) { const t = roomTabs()[r]; return !t || t.indexOf(cat) >= 0; }
function roomOf(i) { return mvRooms().indexOf(i.room) >= 0 ? i.room : MV_NOROOM; }
function isHttp(u) { return /^https?:\/\/[^\s<>"']+$/i.test(String(u || '')); }
function sourceLabel(i) {
  return { chosen: '選んだ候補', cheapest: '最安の候補', est: 'だいたいの金額' }[i.source] || '';
}
const ICON_CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
async function renderMove() {
  S.screen = 'move'; lsSet('fb_space', 'move'); lsSet('fb_mvcat', S.moveCat);
  enterSub();
  if (!S.move) S.move = cacheGet('move');
  if (!S.move || !S.move.rooms) $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('move') + '</div>';
  else drawMove();
  try {
    const d = await api('move');
    if (mvPending) return; // 送っている途中の変更があるときは、画面の内容を優先する
    S.move = d; cacheSet('move', d);
    if (S.screen === 'move' && !mvDrag) drawMove();
  } catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawMove() {
  const d = S.move, c = S.moveCat, t = d.totals[c] || { expect: 0, bought: 0, unknown: 0, count: 0 };
  const furn = c === d.cats[0];
  let head;
  if (furn) {
    const rem = d.budget - t.expect, scale = Math.max(d.budget, t.expect);
    head = '<div class="hero"><span class="s12 sub">' + (rem < 0 ? '家具家電の予算（見込みで計算）' : '家具家電の予算の残り（見込みで計算）') + '</span>' +
      '<div class="row" style="align-items:baseline;gap:6px;flex-wrap:wrap"><span style="font-size:34px;font-weight:700;' + (rem < 0 ? 'color:#FF8A80' : '') + '">' + yen(Math.abs(rem)) + '</span>' +
      (rem < 0 ? '<span class="s15 b" style="color:#FF8A80">オーバー</span>' : '') + '<span class="s13 sub">/ ' + yen(d.budget) + '</span></div>' +
      '<div class="meter"><div style="width:' + pct(t.bought, scale) + '%;background:#5B93F0"></div><div style="width:' + pct(t.expect - t.bought, scale) + '%;background:#8A8E94"></div></div>' +
      '<div class="row s12" style="gap:14px;flex-wrap:wrap"><span><span style="color:#5B93F0">■</span> 購入済み ' + yen(t.bought) + '</span><span><span style="color:#8A8E94">■</span> これから ' + yen(t.expect - t.bought) + '</span><span class="sub">見込み ' + yen(t.expect) + '</span></div>' +
      (t.unknown ? '<span class="s12" style="color:#F0A060">金額未定 ' + t.unknown + '件（見込みに入っていません）</span>' : '') + '</div>';
  } else {
    head = '<div class="card pad col" style="gap:6px"><span class="s12 sub">日用品の見込み（予算なし）</span>' +
      '<span style="font-size:28px;font-weight:700">' + yen(t.expect) + '</span>' +
      '<span class="s12 sub">購入済み ' + yen(t.bought) + '</span>' +
      (t.unknown ? '<span class="s12 tred">金額未定 ' + t.unknown + '件（見込みに入っていません）</span>' : '') + '</div>';
  }
  const list = d.items.filter(i => i.category === c);
  const left = list.filter(i => i.status !== 'bought').length;
  const rooms = [MV_NOROOM].concat(mvRooms()); // 部屋が未定の物は、決め忘れないよう一番上に出す
  const sections = rooms.map(r => {
    const its = list.filter(i => roomOf(i) === r);
    if (r === MV_NOROOM && !its.length) return '';
    if (r !== MV_NOROOM && !its.length && !roomIn(r, c)) return ''; // このタブでは使わない部屋（品目が入っていれば出す）
    const sum = its.reduce((a, i) => a + (i.amount || 0), 0);
    const todo = its.filter(i => i.status !== 'bought'), done = its.filter(i => i.status === 'bought');
    const grp = (arr, st) => arr.length ? '<div class="mvgrp" data-grp="' + esc(r + '|' + st) + '">' + arr.map(moveRow).join('') + '</div>' : '';
    return '<div class="col" style="gap:6px"><div class="between" style="padding:0 4px">' +
      '<span class="s13 b">' + esc(r) + ' <span class="s11 sub" style="font-weight:400">' + (its.length ? its.length + '件' + (sum ? '・' + yen(sum) : '') : '') + '</span></span>' +
      '<button data-mvaddroom="' + esc(r) + '" aria-label="' + esc(r) + 'に追加" style="height:28px;padding:0 10px;border:none;background:none;color:var(--k);font-size:12px">＋ 追加</button></div>' +
      (its.length ? '<div class="card list">' + grp(todo, 'consider') + grp(done, 'bought') + '</div>'
        : '<div class="card sub s12" style="padding:10px 14px;background:var(--soft)">まだありません</div>') + '</div>';
  }).join('');
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">引っ越しの買い物</span><h1 style="margin:0;font-size:20px">' + esc(c) + '</h1></div>' +
    planBtn() + head +
    '<span class="s12 sub" style="padding:0 4px">家具家電＋日用品の見込み <b style="color:var(--ink)">' + yen(d.all.expect) + '</b>（購入済み ' + yen(d.all.bought) + '）</span>' +
    '<div class="between"><h2 class="h2" style="font-size:15px">' + esc(c) + ' <span class="s11 sub" style="font-weight:400">まだ買っていない物 ' + left + '件</span></h2>' +
    '<button data-act="moveAdd" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 追加</button></div>' +
    '<span class="s11 sub" style="padding:0 4px;margin-top:-8px">左の○で購入済みに。長押しして上下に動かすと並べ替え（同じ部屋の中）</span>' +
    sections + '</div>' + tabs('move') + '</div>';
  bindDrag();
}
function moveRow(i) {
  const ch = i.chosen ? i.cands.filter(x => x.id === i.chosen)[0] : null;
  const sub = [i.cands.length ? '候補 ' + i.cands.length + '件' : '', ch ? (ch.shop || ch.name) : '', !i.cands.length && i.memo ? i.memo : ''].filter(Boolean).join('・');
  const done = i.status === 'bought', saving = mvSaving(i.id);
  return '<div class="li mvrow" role="button" tabindex="0" data-mvitem="' + esc(i.id) + '" style="cursor:pointer;' + (done || saving ? 'opacity:.55;' : '') + '">' +
    '<button class="mvcheck" data-mvcheck="' + esc(i.id) + '" aria-label="' + esc(i.name) + 'を' + (done ? '検討中に戻す' : '購入済みにする') + '" style="' + (done ? 'background:var(--k);border-color:var(--k)' : '') + '">' + (done ? ICON_CHECK : '') + '</button>' +
    '<div style="flex:1;display:flex;flex-direction:column;gap:3px;min-width:0">' +
    '<span style="font-size:14px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(i.name) + '</span>' +
    (sub ? '<span class="s11 sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(sub) + '</span>' : '') + '</div>' +
    '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex-shrink:0">' +
    (saving ? '<span class="s12 sub">保存中…</span>' : i.amount == null ? '<span class="s13 sub">金額未定</span>' : '<span class="b">' + yen(i.amount) + '</span><span class="s11 sub">' + (done ? '購入済み' : sourceLabel(i)) + '</span>') + '</div></div>';
}

/* ---- 長押しで並べ替え（同じ部屋・同じ状態の中だけ） ---- */
let mvDrag = null, mvNoClick = 0;
function bindDrag() {
  $app.querySelectorAll('.mvrow').forEach(row => {
    row.addEventListener('contextmenu', e => e.preventDefault());
    row.addEventListener('touchstart', e => { if (e.touches.length === 1) pressStart(row, e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
    row.addEventListener('mousedown', e => { if (e.button === 0) pressStart(row, e.clientX, e.clientY, e.target); });
  });
}
function pressStart(row, x, y, target) {
  if (mvDrag || (target && target.closest && target.closest('.mvcheck'))) return;
  const p = { row, x0: x, y0: y, y, timer: 0, on: false };
  p.timer = setTimeout(() => dragBegin(p), 450);
  mvDrag = p;
}
function dragBegin(p) {
  if (mvDrag !== p) return;
  const grp = p.row.parentElement;
  if (!grp || grp.children.length < 2) { mvDrag = null; toast(grp.dataset.kind === 'shop' ? '並べ替える物がありません' : '同じ部屋の中に並べ替える物がありません'); return; }
  p.on = true; p.grp = grp; p.before = [...grp.children].map(r => r.dataset.mvitem || r.dataset.shopitem).join(',');
  p.base = p.y; p.shift = 0; p.row.style.transform = '';
  p.row.classList.add('dragging');
  document.body.classList.add('mv-dragging');
}
function pressMove(x, y, e) {
  const p = mvDrag; if (!p) return;
  if (!p.on) { if (Math.abs(x - p.x0) > 8 || Math.abs(y - p.y0) > 8) { clearTimeout(p.timer); mvDrag = null; } return; }
  if (e && e.cancelable) e.preventDefault(); // 並べ替え中は画面をスクロールさせない
  p.y = y;
  // 画面の端に来たら少しずつスクロール
  const edge = 70, H = window.innerHeight - 64;
  if (y < edge) { window.scrollBy(0, -10); p.base += 10; } else if (y > H - edge) { window.scrollBy(0, 10); p.base -= 10; }
  // 指が隣の行の真ん中を越えたら入れ替える（DOMの位置が変わった分は base で打ち消す）
  const row = p.row;
  const r = row.getBoundingClientRect();
  const center = (r.top - p.shift) + (y - p.base) + r.height / 2;
  const prev = row.previousElementSibling, next = row.nextElementSibling;
  if (prev) { const q = prev.getBoundingClientRect(); if (center < q.top + q.height / 2) { p.grp.insertBefore(row, prev); p.base -= q.height; } }
  if (next && row.nextElementSibling === next) { const q = next.getBoundingClientRect(); if (center > q.top + q.height / 2) { p.grp.insertBefore(next, row); p.base += q.height; } }
  p.shift = y - p.base;
  row.style.transform = 'translateY(' + p.shift + 'px)';
}
function pressEnd() {
  const p = mvDrag; if (!p) return;
  clearTimeout(p.timer); mvDrag = null;
  if (!p.on) return;
  mvNoClick = Date.now();
  p.row.classList.remove('dragging'); p.row.style.transform = '';
  document.body.classList.remove('mv-dragging');
  if (p.grp.dataset.kind === 'shop') {
    const sids = [...p.grp.children].map(r => r.dataset.shopitem);
    if (sids.join(',') === p.before) return;
    const moved = sids.map(id => S.shop.items.filter(it => it.id === id)[0]);
    const keys = moved.map(it => it.k || 0).sort((a, b) => a - b);
    for (let i = 1; i < keys.length; i++) if (keys[i] <= keys[i - 1]) keys[i] = keys[i - 1] + 1;
    moved.forEach((it, i) => { it.k = keys[i]; });
    shopResort();
    if (sids.some(mvSaving)) return;
    return shopSend('shopOrder', { ids: sids }, '並べ替え');
  }
  const ids = [...p.grp.children].map(r => r.dataset.mvitem);
  if (ids.join(',') === p.before) return;
  // 先に画面の並びを変えておき、裏で保存する
  const moved = ids.map(id => S.move.items.filter(it => it.id === id)[0]);
  const keys = moved.map(it => it.k || 0).sort((a, b) => a - b);
  for (let i = 1; i < keys.length; i++) if (keys[i] <= keys[i - 1]) keys[i] = keys[i - 1] + 1;
  moved.forEach((it, i) => { it.k = keys[i]; });
  mvRecalc(S.move);
  if (ids.some(mvSaving)) return; // 保存中の行があるときは、並びは画面だけ（保存後に最新へ戻る）
  mvSend('moveOrder', { ids }, '並べ替え');
}
document.addEventListener('touchmove', e => { if (mvDrag) pressMove(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
document.addEventListener('mousemove', e => { if (mvDrag) pressMove(e.clientX, e.clientY, e); });
document.addEventListener('touchend', pressEnd); document.addEventListener('touchcancel', pressEnd);
document.addEventListener('mouseup', pressEnd);
document.addEventListener('click', e => { if (Date.now() - mvNoClick < 500) { e.stopPropagation(); e.preventDefault(); } }, true);

/* 品目の詳細と候補 */
function renderMoveItem() {
  const i = mvItem();
  if (!i) return go('move');
  S.screen = 'moveItem';
  enterSub();
  $app.innerHTML = '<div class="screen">' + bar('品目の詳細', 'move') + '<div class="body">' +
    '<div class="card pad col" style="gap:8px"><div class="between" style="align-items:flex-start"><div class="col" style="gap:3px;min-width:0">' +
    '<span class="b" style="font-size:17px;word-break:break-all">' + esc(i.name) + '</span><span class="s12 sub">' + esc(i.category) + '・登録 ' + esc(nm(i.by)) + '</span></div>' +
    '<button data-act="moveEdit" style="height:32px;padding:0 12px;border:1px solid var(--border);border-radius:16px;background:var(--card);font-size:12px;flex-shrink:0">名前・金額を直す</button></div>' +
    '<div class="row" style="align-items:baseline;gap:8px">' + (i.amount == null ? '<span class="s15 sub b">金額未定</span>' : '<span style="font-size:24px;font-weight:700">' + yen(i.amount) + '</span><span class="s12 sub">' + sourceLabel(i) + '</span>') + '</div>' +
    (i.est != null && i.source !== 'est' ? '<span class="s11 sub">だいたいの金額 ' + yen(i.est) + '</span>' : '') +
    (i.memo ? '<span class="s13" style="line-height:1.6;word-break:break-all">' + esc(i.memo) + '</span>' : '') + '</div>' +
    '<span class="s12 sub">部屋：' + esc(roomOf(i)) + '</span>' +
    '<div class="col" style="gap:8px"><span class="s13 b">状態</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + Object.keys(MV_STATUS).map(s =>
      '<button data-mvstatus="' + s + '" class="' + (i.status === s ? 'on' : '') + '">' + MV_STATUS[s] + '</button>').join('') + '</div></div>' +
    '<div class="between"><h2 class="h2">候補 <span class="s11 sub" style="font-weight:400">安い順</span></h2>' +
    '<button data-act="candAdd" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 候補を追加</button></div>' +
    (i.cands.length ? i.cands.map(c => candCard(i, c)).join('')
      : '<div class="card pad sub s13" style="text-align:center;line-height:1.7">候補はまだありません。<br>お店や商品のリンクを貼ると商品名が入ります</div>') +
    '<span class="s11 sub" style="line-height:1.6">「これにする」を押すと、その金額が品目の金額になります。選んでいない間は、いちばん安い候補の金額で見込みを出します。買ったら状態を「購入済み」にしてください。</span>' +
    '</div>' + tabs('move') + '</div>';
}
function candCard(i, c) {
  const on = i.chosen === c.id;
  if (mvSaving(c.id)) return '<div class="card pad col" style="gap:6px;opacity:.55"><span class="s12 sub">' + esc(c.shop || 'お店未入力') + '・保存中…</span><span style="font-size:14px;font-weight:500;word-break:break-all">' + esc(c.name || '（商品名なし）') + '</span>' +
    '<span class="b">' + (c.price == null ? '金額なし' : yen(c.price)) + '</span></div>';
  return '<div class="card pad col" style="gap:8px;' + (on ? 'border:1.5px solid var(--k)' : '') + '">' +
    '<div class="between" style="align-items:flex-start"><div class="col" style="gap:3px;min-width:0">' +
    (on ? '<span style="font-size:10px;font-weight:700;color:#fff;background:var(--k);border-radius:8px;padding:2px 7px;align-self:flex-start">これにした</span>' : '') +
    '<span class="s12 sub">' + esc(c.shop || 'お店未入力') + '</span>' +
    '<span style="font-size:14px;font-weight:500;line-height:1.5;word-break:break-all">' + esc(c.name || '（商品名なし）') + '</span></div>' +
    '<span class="b" style="font-size:17px;flex-shrink:0">' + (c.price == null ? '<span class="s13 sub">金額なし</span>' : yen(c.price)) + '</span></div>' +
    (c.memo ? '<span class="s12" style="line-height:1.6;word-break:break-all">' + esc(c.memo) + '</span>' : '') +
    (c.size ? '<span class="s12">サイズ ' + c.size.w + '×' + c.size.d + 'cm（幅×奥行き）</span>' : c.sizeNone ? '<span class="s11 sub">サイズはリンクから取れませんでした（「直す」で入れられます）</span>' : '') +
    '<span class="s11 sub">登録 ' + esc(nm(c.by)) + '</span>' +
    '<div class="row" style="gap:8px">' +
    (isHttp(c.url) ? '<a href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer" style="flex:1;height:38px;border-radius:10px;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:13px;color:var(--ink);text-decoration:none;background:var(--card)">リンクを開く</a>' : '') +
    '<button data-mvpick="' + esc(c.id) + '" style="flex:1;height:38px;border-radius:10px;font-size:13px;font-weight:700;' + (on ? 'border:1px solid var(--border);background:var(--card);color:var(--sub)' : 'border:none;background:var(--k);color:#fff') + '">' + (on ? '選ぶのをやめる' : 'これにする') + '</button>' +
    '<button data-mvcand="' + esc(c.id) + '" style="width:56px;height:38px;border-radius:10px;border:1px solid var(--border);background:var(--card);font-size:12px">直す</button></div></div>';
}

/* 書き込み：画面は先に変えておき（mvRecalc で金額・合計を計算し直す）、保存は裏で順番に送る。
   送り終わって待ちがなくなったら、データ側の最新で入れ替える。失敗したら知らせて、もう一度送るか最新に戻す。 */
let mvChain = Promise.resolve(), mvPending = 0;
function mvRecalc(d) {
  d.items.forEach(i => {
    i.cands.sort((a, b) => ((a.price == null) - (b.price == null)) || ((a.price || 0) - (b.price || 0)));
    const ch = i.cands.filter(c => c.id === i.chosen)[0] || null;
    if (!ch) i.chosen = '';
    const priced = i.cands.filter(c => c.price != null);
    i.amount = null; i.source = '';
    if (ch && ch.price != null) { i.amount = ch.price; i.source = 'chosen'; }
    else if (!ch && priced.length) { i.amount = priced[0].price; i.source = 'cheapest'; }
    else if (i.est != null) { i.amount = i.est; i.source = 'est'; }
  });
  d.items.sort((a, b) => ((a.status === 'bought') - (b.status === 'bought')) || ((a.k || 0) - (b.k || 0)));
  d.totals = {};
  d.cats.forEach(c => { d.totals[c] = { expect: 0, bought: 0, unknown: 0, count: 0 }; });
  d.items.forEach(i => {
    const t = d.totals[i.category]; if (!t) return;
    t.count++;
    if (i.amount == null) { t.unknown++; return; }
    t.expect += i.amount;
    if (i.status === 'bought') t.bought += i.amount;
  });
  d.all = { expect: d.cats.reduce((a, c) => a + d.totals[c].expect, 0), bought: d.cats.reduce((a, c) => a + d.totals[c].bought, 0) };
  cacheSet('move', d);
}
function mvRedraw() {
  if (mvDrag) return;
  if (S.screen === 'move') drawMove();
  else if (S.screen === 'moveItem') { if (mvItem()) renderMoveItem(); else go('move'); }
}
/** label：失敗したときに何の保存だったかを出す言葉。onOk(d)：成功したときに受け取った最新で行う追加の処理 */
function mvSend(name, payload, label, onOk) {
  mvPending++;
  const run = () => api(name, payload);
  mvChain = mvChain.then(run).then(d => {
    mvPending--;
    if (onOk) onOk(d);
    if (!mvPending) { S.move = d; cacheSet('move', d); mvRedraw(); }
  }, e => {
    mvPending--;
    const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub" style="line-height:1.6">' + esc(label) + '<br>' +
      (String(e.message) === 'network' ? '電波の良い場所でもう一度お試しください。' : esc(errMsg(e))) + '</div>' +
      '<button class="btn sm primary" id="retry">もう一度送る</button><button class="btn sm ghost" id="closeD">やめる（最新の状態に戻す）</button>');
    dd.querySelector('#retry').onclick = () => { closeDialog(); mvSend(name, payload, label, onOk); };
    dd.querySelector('#closeD').onclick = () => { closeDialog(); mvReload(); };
  });
}
function mvReload() {
  api('move').then(d => { if (mvPending) return; S.move = d; cacheSet('move', d); mvRedraw(); }).catch(e => toast(errMsg(e)));
}
function mvTmpId() { return 'tmp_' + Date.now() + Math.floor(Math.random() * 1000); }
function mvSaving(id) { return String(id || '').indexOf('tmp_') === 0; }

/* 品目の追加・修正 */
function openMoveEdit(item, room) {
  S.moveForm = item ? { id: item.id, name: item.name, category: item.category, est: item.est == null ? '' : String(item.est), memo: item.memo, room: roomOf(item) === MV_NOROOM ? '' : item.room, dirty: false }
    : { id: '', name: '', category: S.moveCat, est: '', memo: '', room: room && room !== MV_NOROOM ? room : '', dirty: false };
  renderMoveEdit();
}
function renderMoveEdit() {
  S.screen = 'moveEdit';
  enterSub();
  const f = S.moveForm;
  const cats = (S.move && S.move.cats) || ['家具家電', '日用品'];
  $app.innerHTML = '<div class="screen">' + bar(f.id ? '品目を直す' : '品目を追加', f.id ? 'moveItem' : 'move') + '<div class="body">' +
    '<div class="card"><div class="field"><label for="mvName" class="s13 sub" style="flex-shrink:0">名前</label><input id="mvName" maxlength="60" value="' + esc(f.name) + '" placeholder="例：冷蔵庫"></div>' +
    '<div class="field"><label for="mvEst" class="s13 sub" style="flex-shrink:0">だいたいの金額</label><input id="mvEst" inputmode="numeric" value="' + esc(f.est) + '" placeholder="空でもOK"></div>' +
    '<div class="field"><label for="mvMemo" class="s13 sub" style="flex-shrink:0">メモ</label><input id="mvMemo" maxlength="200" value="' + esc(f.memo) + '" placeholder="例：ニトリで見る"></div></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">分類</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' + cats.map(c =>
      '<button data-mvfcat="' + esc(c) + '" class="' + (f.category === c ? 'on' : '') + '">' + esc(c) + '</button>').join('') + '</div></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">部屋</span><div class="grid3">' + mvRooms().concat([MV_NOROOM]).map(r =>
      '<button class="chip ' + ((f.room || MV_NOROOM) === r ? 'on' : '') + '" data-mvfroom="' + esc(r) + '" style="font-size:12px">' + esc(r) + '</button>').join('') + '</div></div>' +
    '<span class="s11 sub" style="line-height:1.6">同じ物が何台かあるときは、台数分を別々に登録してください（例：エアコンを3つ）。金額は候補を入れると、そちらが優先されます。</span>' +
    '</div><div class="foot"' + (f.id ? ' style="display:grid;grid-template-columns:1fr 2fr;gap:8px"' : '') + '>' +
    (f.id ? '<button class="btn sm danger" data-act="moveDel">削除</button>' : '') +
    '<button class="btn ' + (f.id ? 'sm ' : '') + 'primary" data-act="moveSave">保存する</button></div>' + tabs('move') + '</div>';
  const bind = (id, key, clean) => $app.querySelector('#' + id).addEventListener('input', e => { f[key] = clean ? clean(e.target.value) : e.target.value; f.dirty = true; });
  bind('mvName', 'name'); bind('mvMemo', 'memo'); bind('mvEst', 'est', v => v.replace(/[^\d]/g, ''));
}
function saveMoveItem() {
  const f = S.moveForm;
  if (!f.name.trim()) { toast('名前を入れてください'); return; }
  const est = f.est === '' ? null : Math.round(Number(f.est));
  const payload = { item: { id: f.id, name: f.name.trim(), category: f.category, est: f.est, memo: f.memo.trim(), room: f.room } };
  S.moveForm = null; S.moveCat = f.category;
  if (f.id) {
    const it = S.move.items.filter(x => x.id === f.id)[0];
    if (it) Object.assign(it, { name: f.name.trim(), category: f.category, est, memo: f.memo.trim(), room: f.room });
    mvRecalc(S.move);
    mvSend('moveSave', payload, '「' + f.name.trim() + '」の修正');
    S.moveItemId = f.id; go('moveItem');
  } else {
    const tmp = mvTmpId(), k = S.move.items.reduce((m, x) => Math.max(m, x.k || 0), 0) + 1;
    S.move.items.push({ id: tmp, category: f.category, name: f.name.trim(), est, status: 'consider', chosen: '', memo: f.memo.trim(), by: S.me, room: f.room, cands: [], k });
    mvRecalc(S.move);
    // 保存できたら、仮の番号を本物に付け替える（ほかの保存が続いていても、すぐ開けるように）
    mvSend('moveSave', payload, '「' + f.name.trim() + '」の追加', d => {
      const it = S.move.items.filter(x => x.id === tmp)[0];
      if (it && d.savedId) { it.id = d.savedId; cacheSet('move', S.move); if (mvPending) mvRedraw(); }
    });
    go('move');
  }
  toast('保存しました');
}
function delMoveItem() {
  const i = mvItem(); if (!i) return;
  const d = dialog('<div class="b s15">この品目を削除しますか？</div><div class="s12 sub" style="line-height:1.6">' + esc(i.name) + (i.cands.length ? '（候補 ' + i.cands.length + '件も一緒に消えます）' : '') + 'は、2人とも見えなくなります。</div>' +
    '<button class="btn sm" style="background:var(--red);color:#fff" id="yes">削除する</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#yes').onclick = () => {
    closeDialog();
    S.move.items = S.move.items.filter(x => x.id !== i.id); mvRecalc(S.move);
    mvSend('moveDelete', { id: i.id }, '「' + i.name + '」の削除');
    toast('削除しました'); S.moveForm = null; go('move');
  };
}

/* 候補の追加・修正（リンクを貼ると商品名と店名が入る） */
function openCand(c) {
  S.candForm = c ? { id: c.id, url: c.url, name: c.name, shop: c.shop, price: c.price == null ? '' : String(c.price), memo: c.memo, size: c.size ? c.size.w + '×' + c.size.d : '', size0: c.size ? c.size.w + '×' + c.size.d : '', auto: {}, dirty: false, msg: '' }
    : { id: '', url: '', name: '', shop: '', price: '', memo: '', size: '', size0: '', auto: {}, dirty: false, msg: '' };
  renderCand();
}
function renderCand() {
  const i = mvItem();
  if (!i) return go('move');
  S.screen = 'moveCand';
  enterSub();
  const f = S.candForm;
  $app.innerHTML = '<div class="screen">' + bar(f.id ? '候補を直す' : '候補を追加', 'moveItem') + '<div class="body">' +
    '<span class="s12 sub">' + esc(i.name) + 'の候補</span>' +
    '<div class="card pad col" style="gap:6px"><label for="cdUrl" class="s13 b">リンク</label>' +
    '<input id="cdUrl" type="url" inputmode="url" autocomplete="off" value="' + esc(f.url) + '" placeholder="商品ページのリンクを貼る（なくてもOK）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:14px;min-width:0">' +
    '<span id="cdMsg" class="s12 sub" style="min-height:18px;line-height:1.5">' + esc(f.msg) + '</span></div>' +
    '<div class="card"><div class="field"><label for="cdName" class="s13 sub" style="flex-shrink:0">商品名</label><input id="cdName" maxlength="120" value="' + esc(f.name) + '" placeholder="リンクから自動で入ります"></div>' +
    '<div class="field"><label for="cdShop" class="s13 sub" style="flex-shrink:0">お店</label><input id="cdShop" maxlength="40" value="' + esc(f.shop) + '" placeholder="例：ニトリ"></div>' +
    '<div class="field"><label for="cdPrice" class="s13 sub" style="flex-shrink:0">金額</label><input id="cdPrice" inputmode="numeric" value="' + esc(f.price) + '" placeholder="例：98000（送料・工事費込みで）"></div>' +
    '<div class="field"><label for="cdMemo" class="s13 sub" style="flex-shrink:0">メモ</label><input id="cdMemo" maxlength="200" value="' + esc(f.memo) + '" placeholder="例：5年保証つき"></div>' +
    '<div class="field"><label for="cdSize" class="s13 sub" style="flex-shrink:0">サイズ</label><input id="cdSize" value="' + esc(f.size) + '" placeholder="幅×奥行き（商品ページの文をそのまま貼ってOK）">' +
    '<button data-act="candShot" aria-label="スクショから大きさを読み取る" style="flex-shrink:0;width:36px;height:36px;border:1px solid var(--border);border-radius:10px;background:var(--card);display:flex;align-items:center;justify-content:center">' + ICON.photo + '</button></div></div>' +
    '<span class="s11 sub" style="line-height:1.6">金額は自動では入りません。ページを見て入れてください。</span>' +
    '</div><div class="foot"' + (f.id ? ' style="display:grid;grid-template-columns:1fr 2fr;gap:8px"' : '') + '>' +
    (f.id ? '<button class="btn sm danger" data-act="candDel">削除</button>' : '') +
    '<button class="btn ' + (f.id ? 'sm ' : '') + 'primary" data-act="candSave">保存する</button></div>' + tabs('move') + '</div>';
  const bind = (id, key, clean) => $app.querySelector('#' + id).addEventListener('input', e => { f[key] = clean ? clean(e.target.value) : e.target.value; f.dirty = true; });
  bind('cdName', 'name'); bind('cdShop', 'shop'); bind('cdMemo', 'memo'); bind('cdSize', 'size');
  $app.querySelector('#cdSize').addEventListener('change', e => { const z = parseSize(e.target.value); if (z) { f.size = z.w + '×' + z.d; e.target.value = f.size; } }); bind('cdPrice', 'price', v => v.replace(/[^\d]/g, ''));
  const u = $app.querySelector('#cdUrl');
  u.addEventListener('input', () => { f.url = u.value; f.dirty = true; });
  u.addEventListener('change', () => fetchLink());
  u.addEventListener('paste', () => setTimeout(fetchLink, 0));
}
/** 共有で貼った文に商品名が入っているとき（「商品名 https://…」など）は、その文を商品名の候補にする */
function nameFromShareText(raw, url) {
  let t = raw.replace(url, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim();
  t = t.replace(/^Amazon(\.co\.jp)?\s*[:：|]\s*/i, '').replace(/^【楽天市場】\s*/, '').replace(/\s*[|｜]\s*ニトリ.*$/, '').replace(/\s*通販\s*$/, '');
  t = t.replace(/^(こちらの商品をチェック|この商品をチェック|チェックしてね)[!！。:：\s]*/, '').trim();
  return t.length >= 2 ? t.slice(0, 120) : '';
}
/** 貼った文からリンクを取り出し、商品名と店名を取りに行く（お店によっては10〜20秒かかるので25秒であきらめる） */
async function fetchLink() {
  const f = S.candForm; if (!f || S.screen !== 'moveCand') return;
  const inp = $app.querySelector('#cdUrl'), msgEl = $app.querySelector('#cdMsg');
  const raw = inp.value.trim();
  const m = raw.match(/https?:\/\/[^\s<>"'「」、。]+/i);
  const say = t => { f.msg = t; if (msgEl) msgEl.textContent = t; };
  if (!raw) { say(''); return; }
  if (!m) { say('リンクの形ではありません。商品名などは手で入れられます'); return; }
  const url = m[0];
  if (url !== raw) { inp.value = url; }
  f.url = url;
  if (f.fetched === url) return;
  f.fetched = url;
  const put = (key, id, val) => {
    if (!val) return;
    if (f[key] && f[key] !== f.auto[key]) return; // 自分で入れた値は上書きしない
    f[key] = val; f.auto[key] = val;
    const el = $app.querySelector('#' + id); if (el) el.value = val;
  };
  const shared = nameFromShareText(raw, url);
  put('name', 'cdName', shared);
  say('商品名を取得しています…（お店によっては10〜20秒かかります。その間に金額を入れて大丈夫です）');
  let r = null;
  try {
    r = await Promise.race([api('linkInfo', { url }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 25000))]);
  } catch (e) { r = null; }
  if (S.candForm !== f || S.screen !== 'moveCand' || f.url !== url) return;
  if (r) { put('name', 'cdName', r.name); put('shop', 'cdShop', r.shop); if (r.size) put('size', 'cdSize', r.size.w + '×' + r.size.d); }
  if (r && r.name) say('商品名' + (r.size ? 'とサイズ' : '') + 'を入れました。違っていたら直してください');
  else if (shared) say('貼った文から商品名を入れました。違っていたら直してください');
  else if (r && r.skipped) say('このお店は商品名を自動で取れません。手で入れてください');
  else say('商品名を取れませんでした。手で入れてください');
}
function saveCand() {
  const f = S.candForm, i = mvItem(); if (!i) return;
  const url = String(f.url || '').trim();
  if (url && !isHttp(url)) { toast('リンクの形が正しくありません'); return; }
  if (!f.name.trim() && !url && !f.shop.trim()) { toast('リンクか商品名を入れてください'); return; }
  const price = f.price === '' ? null : Math.round(Number(f.price));
  const sz = String(f.size || '').trim() ? parseSize(f.size) : null;
  if (String(f.size || '').trim() && !sz) { toast('サイズは「180×90」のように入れてください'); return; }
  const sizeOut = sz ? sz.w + '×' + sz.d : '';
  const vals = { url, name: f.name.trim(), shop: f.shop.trim(), price, memo: f.memo.trim() };
  if (sizeOut !== f.size0 || !f.id) { vals.size = sz; vals.sizeNone = false; }
  const label = '「' + (vals.name || vals.shop || i.name) + '」の候補の' + (f.id ? '修正' : '追加');
  if (f.id) {
    const c = i.cands.filter(x => x.id === f.id)[0]; if (c) Object.assign(c, vals);
    mvRecalc(S.move);
    mvSend('candSave', { cand: Object.assign({ id: f.id, itemId: i.id, url, name: f.name, shop: f.shop, price: f.price, memo: f.memo }, sizeOut !== f.size0 ? { size: sizeOut } : {}) }, label);
  } else {
    i.cands.push(Object.assign({ id: mvTmpId(), by: S.me }, vals));
    mvRecalc(S.move);
    mvSend('candSave', { cand: { itemId: i.id, url, name: f.name, shop: f.shop, price: f.price, memo: f.memo, size: sizeOut } }, label);
  }
  toast('保存しました'); S.candForm = null; go('moveItem');
}
function delCand() {
  const f = S.candForm;
  const d = dialog('<div class="b s15">この候補を削除しますか？</div><div class="s12 sub">' + esc(f.name || f.shop || 'この候補') + 'は、2人とも見えなくなります。</div>' +
    '<button class="btn sm" style="background:var(--red);color:#fff" id="yes">削除する</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#yes').onclick = () => {
    closeDialog();
    const i = mvItem();
    if (i) { i.cands = i.cands.filter(x => x.id !== f.id); mvRecalc(S.move); }
    mvSend('candDelete', { id: f.id }, '候補の削除');
    toast('削除しました'); S.candForm = null; go('moveItem');
  };
}

/* ==========================================================
   生活費（同棲後の家計簿）・買い物リスト・貯金の目標
   どれも共通の設定の「使う機能」でオンにするまで出さない。交際費の数字には混ぜない。
   ========================================================== */
function feat(k) { return !!(S.settings && S.settings.features && S.settings.features[k]); }

/* ---------- 生活圏マップ（設定の「使う機能」でオンにするまで出さない） ----------
   中心地点・層・地点データはここ1か所にまとめる。マップ本体は後から
   drawAreaMap() の中身を差し替える（地点は AREA_MAP.places に入れる）。 */
const AREA_MAP = {
  centerName: 'シティテラス多摩川D棟',
  areaName: '国領・多摩川',
  center: { lat: 35.6373, lng: 139.5622 },
  layers: [
    { key: 'daily', label: '日常の買い物・用事' },
    { key: 'station', label: '駅の使い分け' },
    { key: 'river', label: '多摩川・野川あそび' },
    { key: 'move', label: '引っ越し・新生活' },
    { key: 'disaster', label: '防災' },
    { key: 'food', label: '外食・デート' }
  ],
  places: [] // {layer, name, lat, lng, note, source} を層ごとに近い順で入れる
};
function renderAreaMap() {
  if (!feat('map')) { renderTop(); return; } // オフの間は開けない（導線も出さない）
  S.screen = 'areaMap'; enterSub(); lsSet('fb_space', 'map');
  if (!AREA_MAP.layers.some(l => l.key === S.mapLayer)) S.mapLayer = AREA_MAP.layers[0].key;
  drawAreaMap();
}
function drawAreaMap() {
  const layer = AREA_MAP.layers.filter(l => l.key === S.mapLayer)[0] || AREA_MAP.layers[0];
  const places = AREA_MAP.places.filter(p => p.layer === layer.key);
  $app.innerHTML = '<div class="screen">' + bar('生活圏マップ', 'top') + '<div class="body" style="gap:10px">' +
    '<div class="card pad col" style="gap:8px">' +
    '<span class="s13 sub">中心：<b style="color:var(--ink)">' + esc(AREA_MAP.centerName) + '</b>（' + esc(AREA_MAP.areaName) + 'エリア）</span>' +
    '<div class="field" style="padding:0;border:none"><label for="mapLayer">表示する層</label>' +
    '<select id="mapLayer" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 10px;font-size:15px;background:var(--card);color:var(--ink)">' + AREA_MAP.layers.map(l =>
      '<option value="' + l.key + '"' + (l.key === layer.key ? ' selected' : '') + '>' + esc(l.label) + '</option>').join('') +
    '</select></div></div>' +
    '<div class="card pad col" id="areaMapBody" style="gap:8px;min-height:240px;align-items:center;justify-content:center;text-align:center">' +
    (places.length
      ? places.map(p => '<div class="between" style="width:100%"><span class="s13">' + esc(p.name) + '</span>' +
          (p.note ? '<span class="s12 sub">' + esc(p.note) + '</span>' : '') + '</div>').join('')
      : '<span class="s13 sub">「' + esc(layer.label) + '」の地点は準備中です。</span>' +
        '<span class="s11 sub">マップ本体を入れたら、ここに地図と近い順の一覧が出ます。</span>') +
    '</div></div>' + tabs('areaMap') + '</div>';
  const sel = $app.querySelector('#mapLayer');
  if (sel) sel.onchange = () => { S.mapLayer = sel.value; drawAreaMap(); };
}
const LV_PAYER = { c: '共通口座', k: 'こうへい', m: 'まあり' };

/* ---------- 生活費：ホーム ---------- */
async function renderLvHome() {
  S.screen = 'lvHome'; enterSub(); lsSet('fb_space', 'lv');
  const m = thisMonth();
  if (!S.lv || S.lv.month !== m) S.lv = cacheGet('lv_' + m);
  if (!S.lv) $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('lvHome') + '</div>';
  else drawLvHome();
  try { S.lv = await api('lvMonth', { month: m }); cacheSet('lv_' + m, S.lv); if (S.screen === 'lvHome') drawLvHome(); }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function contribLine(d) {
  const c = d.contrib;
  const who = p => '<div class="between s13"><span class="row" style="gap:6px"><span class="dot ' + p + '"></span>' + nm(p) + ' ' + yen(c[p]) + '<span class="s11 sub">（' + c.ratio[p] + '%）</span></span>' +
    (d.paid[p] ? '<span class="s12" style="color:var(--k)">入金済み</span>'
      : (p === S.me ? '<button data-lv="paid" style="height:28px;padding:0 10px;border:1px solid var(--k);border-radius:14px;background:var(--card);color:var(--k);font-size:12px">入れた</button>' : '<span class="s12 sub">まだ</span>')) + '</div>';
  return '<div class="card pad col" style="gap:8px"><div class="between"><span class="s13 b">今月それぞれが入れる額</span>' +
    (c.provisional ? '<span class="s11" style="color:#F0A060">仮（手取りがそろうと確定）</span>' : '<span class="s11 sub">手取りの比率</span>') + '</div>' +
    who('k') + who('m') +
    (!d.income.mine ? '<button data-go="lvSettings" style="min-height:34px;padding:6px 10px;line-height:1.5;border:1px dashed var(--k);border-radius:10px;background:none;color:var(--k);font-size:12px">今月の自分の手取りを入れる（相手には金額は見えません）</button>' : '') + '</div>';
}
function drawLvHome() {
  const d = S.lv, rem = d.remaining;
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">' + monthLabel(d.month) + '</span><h1 style="margin:0;font-size:20px">生活費</h1></div>' +
    '<div class="hero"><span class="s12 sub">今月使える残り</span>' +
    '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:34px;font-weight:700;' + (rem < 0 ? 'color:#FF8A80' : '') + '">' + yen(rem) + '</span><span class="s13 sub">/ ' + yen(d.usable) + '</span></div>' +
    '<div class="meter"><div style="width:' + pct(d.spent, Math.max(d.usable, d.spent)) + '%;background:#5B93F0"></div></div>' +
    '<span class="s12 sub">使った額 ' + yen(d.spent) + '（あと' + daysLeft() + '日）' + (d.savingsIn ? '・貯金の積立 ' + yen(d.savingsIn) + 'を先に引いています' : '') + '</span></div>' +
    (d.pending ? '<button class="warn" data-go="lvResult" style="border:none;text-align:left">金額待ちの固定費が ' + d.pending + '件あります。請求が来たら金額を入れてください ›</button>' : '') +
    contribLine(d) +
    '<div class="grid2"><button class="big-btn primary" data-lv="capture">' + ICON.cam('#FFFFFF') + '撮影する</button>' +
    '<button class="big-btn outline" data-lv="manual">' + ICON.pen('currentColor') + '手入力</button></div>' +
    '<div class="between"><h2 class="h2" style="font-size:15px">最近の明細</h2><button data-go="lvResult" style="border:none;background:none;color:var(--k);font-size:13px">すべて見る</button></div>' +
    (d.entries.length ? '<div class="card list">' + d.entries.slice(0, 5).map(lvRow).join('') + '</div>'
      : '<div class="card pad sub s13" style="text-align:center">今月の記録はまだありません</div>') +
    '</div>' + tabs('lvHome') + '</div>';
}
function lvRow(e) {
  const cats = e.items.map(i => i.category).filter((c, i, a) => a.indexOf(c) === i).join('・');
  return '<button class="li" data-lventry="' + esc(e.id) + '"><div style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0">' +
    '<span style="font-size:14px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(e.store || e.items[0] && e.items[0].name || '明細') + '</span>' +
    '<span class="s11 sub">' + esc(e.date.slice(5).replace('-', '/') + '・' + cats + (e.payer !== 'c' ? '・' + LV_PAYER[e.payer] + 'が立て替え' : '') + (e.inputBy === 'auto' ? '・固定費' : '')) + '</span></div>' +
    '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">' +
    (e.pending ? '<span class="s12" style="color:#F0A060;font-weight:700">金額待ち</span>' : '<span class="b">' + yen(e.total) + '</span>') + '</div></button>';
}

/* ---------- 生活費：月の結果 ---------- */
async function renderLvResult() {
  S.screen = 'lvResult'; enterSub(); lsSet('fb_space', 'lv');
  S.lvMonth = S.lvMonth || thisMonth();
  const c = cacheGet('lv_' + S.lvMonth);
  if (c) { S.lvR = c; drawLvResult(); } else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('lvResult') + '</div>';
  const mo = S.lvMonth;
  try { const d = await api('lvMonth', { month: mo }); cacheSet('lv_' + mo, d); if (S.screen === 'lvResult' && S.lvMonth === mo) { S.lvR = d; drawLvResult(); } }
  catch (e) { toast(errMsg(e)); }
}
function trendSvg(d) {
  const sel = S.lvTrendCat || '';
  const vals = sel ? d.trend.cats[sel] || [] : d.trend.total;
  const max = Math.max(1, Math.max.apply(null, vals));
  const W = 320, H = 120, bw = 34, gap = (W - bw * vals.length) / (vals.length + 1);
  return '<svg viewBox="0 0 ' + W + ' ' + (H + 34) + '" width="100%" role="img" aria-label="直近6か月の推移">' + vals.map((v, i) => {
    const h = Math.round(v / max * H), x = gap + i * (bw + gap), last = i === vals.length - 1;
    return '<rect x="' + x + '" y="' + (H - h + 14) + '" width="' + bw + '" height="' + Math.max(h, v ? 2 : 0) + '" rx="4" fill="' + (last ? 'var(--k)' : 'var(--dotted)') + '"/>' +
      '<text x="' + (x + bw / 2) + '" y="' + (H - h + 10) + '" font-size="9" text-anchor="middle" fill="var(--sub)">' + (v ? Math.round(v / 1000) + '千' : '') + '</text>' +
      '<text x="' + (x + bw / 2) + '" y="' + (H + 30) + '" font-size="10" text-anchor="middle" fill="var(--sub)">' + Number(d.trend.months[i].slice(5)) + '月</text>';
  }).join('') + '</svg>';
}
function drawLvResult() {
  const d = S.lvR;
  const over = d.cats.filter(c => (c.budget && c.spent > c.budget) || (c.prev > 0 && c.spent > c.prev * 1.3 && c.spent - c.prev >= 3000));
  const diff = d.spent - d.prevSpent;
  const reimb = ['k', 'm'].filter(p => d.reimburse[p] > 0);
  const surplusGoals = d.surplus > 0 && !d.surplusDone && feat('goal');
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="between" style="min-height:44px"><button class="icon-btn" data-lv="prev" aria-label="前の月">' + ICON.prev + '</button><h1 style="margin:0;font-size:18px">生活費 ' + monthLabel(d.month) + '</h1>' +
    '<button class="icon-btn" data-lv="next" aria-label="次の月"' + (d.month >= thisMonth() ? ' disabled style="opacity:.3"' : '') + '>' + ICON.next + '</button></div>' +
    '<div class="card pad col" style="gap:6px"><div class="between"><span class="s13 sub">使った額</span><span class="b" style="font-size:20px">' + yen(d.spent) + '</span></div>' +
    '<div class="between s12"><span class="sub">使える額 ' + yen(d.usable) + '</span><span class="' + (d.remaining < 0 ? 'tred b' : 'sub') + '">' + (d.remaining < 0 ? yen(-d.remaining) + ' オーバー' : '残り ' + yen(d.remaining)) + '</span></div>' +
    '<span class="s12 sub">前の月より ' + (diff >= 0 ? '+' : '−') + yen(Math.abs(diff)).replace('-', '') + '</span>' +
    '<button data-lv="share" style="align-self:flex-end;height:30px;padding:0 12px;border:1px solid var(--border);border-radius:15px;background:var(--card);font-size:12px">共有</button></div>' +
    (surplusGoals ? '<button class="card pad col" data-lv="surplus" style="gap:4px;border:1.5px solid var(--k);text-align:left;color:var(--ink)"><span class="b s15">余り ' + yen(d.surplus) + ' を貯金に入れる</span><span class="s12 sub">貯金の目標に振り分けます ›</span></button>' : '') +
    (over.length ? '<div class="warn"><b>使いすぎの費目</b><br>' + over.map(c => esc(c.name) + '：' + yen(c.spent) + (c.budget && c.spent > c.budget ? '（予算 ' + yen(c.budget) + '）' : '（前の月 ' + yen(c.prev) + '）')).join('<br>') + '</div>' : '') +
    (reimb.length ? '<div class="card pad col" style="gap:8px"><span class="s13 b">立て替えの精算</span>' + reimb.map(p => '<span class="s13">共通口座から' + nm(p) + 'に ' + yen(d.reimburse[p]) + ' 返す</span>').join('') +
      (d.settled ? '<span class="s12" style="color:var(--k)">精算済み</span>' : '<button data-lv="settle" class="btn sm ghost">精算した</button>') + '</div>' : '') +
    '<h2 class="h2">費目ごと</h2><div class="card">' + d.cats.filter(c => c.spent || c.budget).map(c => {
      const ov = c.budget && c.spent > c.budget, cd = c.spent - c.prev;
      return '<button class="field" data-lvcat="' + esc(c.name) + '" style="width:100%;background:none;border-left:none;border-right:none;border-top:none;text-align:left;flex-direction:column;align-items:stretch;gap:4px">' +
        '<div class="between"><span>' + esc(c.name) + '</span><span class="' + (ov ? 'tred b' : 'b') + '">' + yen(c.spent) + (c.budget ? '<span class="s11 sub" style="font-weight:400"> / ' + yen(c.budget) + '</span>' : '') + '</span></div>' +
        (c.budget ? '<div class="pbar"><div style="width:' + pct(c.spent, c.budget) + '%;background:' + (ov ? 'var(--red)' : 'var(--k)') + '"></div></div>' : '') +
        '<span class="s11 sub">前の月より ' + (cd >= 0 ? '+' : '−') + yen(Math.abs(cd)).replace('-', '') + '</span></button>';
    }).join('') + '</div>' +
    '<div class="between"><h2 class="h2">推移（6か月）</h2><span class="s12 sub">' + esc(S.lvTrendCat || '合計') + (S.lvTrendCat ? ' <button data-lv="trendAll" style="border:none;background:none;color:var(--k);font-size:12px">合計に戻す</button>' : '・費目を押すと切り替え') + '</span></div>' +
    '<div class="card pad">' + trendSvg(d) + '</div>' +
    '<h2 class="h2">明細</h2>' +
    (d.entries.length ? '<div class="card list">' + d.entries.map(lvRow).join('') + '</div>' : '<div class="card pad sub s13" style="text-align:center">記録はありません</div>') +
    '</div>' + tabs('lvResult') + '</div>';
}
function lvShareText(d) {
  return monthLabel(d.month) + 'の生活費\n使った額 ' + yen(d.spent) + '（使える額 ' + yen(d.usable) + '）\n' +
    d.cats.filter(c => c.spent).sort((a, b) => b.spent - a.spent).map(c => '・' + c.name + ' ' + yen(c.spent)).join('\n') +
    (d.reimburse.k || d.reimburse.m ? '\n立て替え：' + ['k', 'm'].filter(p => d.reimburse[p]).map(p => nm(p) + 'に' + yen(d.reimburse[p])).join('、') : '');
}

/* ---------- 生活費：明細の詳細 ---------- */
async function openLvEntry(id, from) {
  S.lvBack = from || 'lvHome';
  loading('読み込んでいます');
  try { S.lvEntry = await api('lvEntry', { id }); closeDialog(); go('lvDetail'); }
  catch (e) { closeDialog(); toast(errMsg(e)); }
}
function renderLvDetail() {
  S.screen = 'lvDetail'; enterSub();
  const e = S.lvEntry;
  $app.innerHTML = '<div class="screen">' + bar('明細の詳細', S.lvBack) + '<div class="body">' +
    '<div class="card pad col" style="gap:6px"><div class="between"><span class="b" style="font-size:17px">' + esc(e.store || '明細') + '</span><span class="b" style="font-size:20px">' + (e.pending ? '<span style="color:#F0A060">金額待ち</span>' : yen(e.total)) + '</span></div>' +
    '<span class="s12 sub">' + esc(e.date) + '・' + (e.inputBy === 'auto' ? '固定費（自動）' : '入力 ' + esc(nm(e.inputBy))) + '・払った：' + LV_PAYER[e.payer] + '</span>' +
    (e.memo && e.memo !== '固定費' ? '<span class="s13">' + esc(e.memo) + '</span>' : '') + '</div>' +
    '<div class="card">' + e.items.map(it => '<div class="field"><span>' + esc(it.name) + ' <span class="s11 sub">' + esc(it.category) + '</span></span><b>' + yen(it.amount) + '</b></div>').join('') + '</div>' +
    '</div><div class="foot" style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button class="btn sm danger" data-lv="del">削除</button>' +
    '<button class="btn sm primary" data-lv="edit">' + (e.pending ? '金額を入れる' : '直す') + '</button></div>' + tabs(S.lvBack === 'lvResult' ? 'lvResult' : 'lvHome') + '</div>';
}

/* ---------- 生活費：読み取り結果・修正 ---------- */
function lvCats() { return (S.lv && S.lv.catNames) || (S.lvR && S.lvR.catNames) || (S.lvCfg && S.lvCfg.categories) || ['食費', '日用品', 'その他']; }
function renderLvReceipt() {
  S.screen = 'lvReceipt'; enterSub();
  const d = S.lvDraft;
  const sum = d.items.reduce((s, it) => s + (Math.round(Number(it.amount) || 0)), 0);
  const diff = d.total ? d.total - sum : 0;
  const ok = d.items.length && d.items.every(it => Math.round(Number(it.amount) || 0) !== 0);
  $app.innerHTML = '<div class="screen">' + bar(d.id ? (d.pending ? '金額を入れる' : '明細を直す') : '読み取り結果', d.id ? 'lvDetail' : 'lvHome') + '<div class="body">' +
    '<div class="card pad between"><div class="col" style="gap:4px;flex:1;min-width:0">' +
    '<input id="lstore" value="' + esc(d.store) + '" placeholder="店名" style="border:none;border-bottom:1px dotted var(--dotted);font-size:15px;font-weight:700;background:transparent;outline:none;padding:2px 0">' +
    '<input id="ldate" type="date" value="' + esc(d.date) + '" style="border:none;font-size:12px;color:var(--sub);background:transparent;padding:0"></div>' +
    '<div class="col" style="align-items:flex-end;gap:2px"><span class="s11 sub">合計</span><span id="lsum" style="font-size:18px;font-weight:700">' + yen(sum) + '</span></div></div>' +
    (diff ? '<div class="warn">品目の合計が支払額（' + yen(d.total) + '）と ' + yen(Math.abs(diff)) + ' ずれています。</div>' : '<span class="s11 sub">品名・金額は押すと直せます。費目を押すと選び直せます</span>') +
    '<div class="card">' + d.items.map((it, i) =>
      '<div class="item"><div class="row" style="gap:8px">' +
      '<input class="name" data-li="' + i + '" data-lf="name" value="' + esc(it.name) + '" aria-label="品名">' +
      '<button class="pill" data-lvpick="' + i + '">' + esc(it.category) + ' ▾</button>' +
      '<input class="amt" data-li="' + i + '" data-lf="amount" inputmode="numeric" value="' + esc(it.amount === 0 ? '' : it.amount) + '" placeholder="金額" aria-label="金額">' +
      '<button class="x" aria-label="この品目を消す" data-lvdel="' + i + '">' + ICON.x + '</button></div></div>').join('') +
    '<button class="btn sm" style="background:none;color:var(--k);font-weight:500;font-size:13px" data-lv="addItem">＋ 品目を追加</button></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">払ったお金</span><div class="seg">' +
    ['c', 'k', 'm'].map(p => '<button data-lvpayer="' + p + '" class="' + ((d.payer || 'c') === p ? 'on' : '') + '">' + (p === 'c' ? '共通口座' : nm(p) + 'が立て替え') + '</button>').join('') + '</div></div>' +
    '</div><div class="foot"><button class="btn ' + (ok ? 'primary' : 'disabled') + '" data-lv="save" ' + (ok ? '' : 'disabled') + '>保存する</button></div>' + tabs('lvHome') + '</div>';
  $app.querySelectorAll('input[data-lf]').forEach(inp => inp.addEventListener('input', () => {
    const it = d.items[Number(inp.dataset.li)];
    if (inp.dataset.lf === 'amount') it.amount = Math.round(Number(String(inp.value).replace(/[^\d-]/g, '')) || 0); else it.name = inp.value;
    d.dirty = true;
    // 画面を描き直すと、そのまま押した「保存する」が消えるので、合計とボタンだけ直す
    const sum2 = d.items.reduce((s2, x) => s2 + (Math.round(Number(x.amount) || 0)), 0), ok2 = d.items.every(x => Math.round(Number(x.amount) || 0) !== 0);
    const st = $app.querySelector('#lsum'); if (st) st.textContent = yen(sum2);
    const btn = $app.querySelector('[data-lv=save]'); btn.disabled = !ok2; btn.className = 'btn ' + (ok2 ? 'primary' : 'disabled');
  }));
  $app.querySelector('#lstore').addEventListener('change', e => { d.store = e.target.value; d.dirty = true; });
  $app.querySelector('#ldate').addEventListener('change', e => { d.date = e.target.value; d.dirty = true; });
}
function lvCapture() {
  sheet('<h1 style="margin:4px 0 6px;font-size:16px;text-align:center">生活費のレシートを読み取る</h1>' +
    '<label class="opt">' + ICON.cam('#2F6FD6') + '<span class="col" style="gap:2px"><span class="b s15">カメラで撮る</span><span class="s12 sub">紙のレシート</span></span>' +
    '<input type="file" accept="image/*" capture="environment" class="hidden" id="lfCam"></label>' +
    '<label class="opt">' + ICON.photo + '<span class="col" style="gap:2px"><span class="b s15">写真から選ぶ</span><span class="s12 sub">注文履歴のスクショ・撮っておいたレシート</span></span>' +
    '<input type="file" accept="image/*" class="hidden" id="lfPick"></label>' +
    '<button class="btn" style="background:none;color:var(--sub);font-weight:400" data-act="closeSheet">キャンセル</button>');
  ['lfCam', 'lfPick'].forEach(id => document.getElementById(id).addEventListener('change', ev => {
    const f = ev.target.files && ev.target.files[0]; closeSheet(); if (f) lvReadFile(f);
  }));
}
async function lvReadFile(file) {
  const ctrl = { cancelled: false };
  const d = dialog('<div class="spin"></div><div class="b s15" style="text-align:center">レシートを読み取っています</div><div class="s12 sub" style="text-align:center">数秒〜20秒ほどかかります</div><button class="btn sm ghost" id="cancelRead">やめる</button>');
  d.querySelector('#cancelRead').onclick = () => { ctrl.cancelled = true; closeDialog(); };
  try {
    const img = await shrink(file);
    const r = await api('read', { image: img.data, mime: img.mime, kind: 'lv' });
    if (ctrl.cancelled) return;
    closeDialog();
    S.lvDraft = { store: r.store, date: r.date, total: r.total, items: r.items.map(i => ({ name: i.name, category: i.category, amount: i.amount })), payer: 'c', dirty: true };
    renderLvReceipt();
  } catch (e) {
    if (ctrl.cancelled) return;
    const dd = dialog('<div class="b s15">読み取れませんでした</div><div class="s12 sub" style="line-height:1.6">' + (String(e.message) === 'unreadable' ? 'レシート全体が入るように、明るい場所でもう一度撮るか、手入力に切り替えてください。' : esc(errMsg(e))) + '</div>' +
      '<button class="btn sm primary" id="again">撮り直す</button><button class="btn sm outline" id="toManual">手入力にする</button>');
    dd.querySelector('#again').onclick = () => { closeDialog(); lvCapture(); };
    dd.querySelector('#toManual').onclick = () => { closeDialog(); openLvManual(); };
  }
}

/* ---------- 生活費：手入力 ---------- */
function openLvManual() { S.lvManual = { amount: '', sign: 1, category: '', date: today(), memo: '', payer: 'c', dirty: false }; go('lvManual'); }
function renderLvManual() {
  S.screen = 'lvManual'; enterSub();
  const f = S.lvManual, cats = lvCats();
  const amt = Math.round(Number(String(f.amount).replace(/[^\d]/g, '')) || 0);
  const ok = amt > 0 && f.category;
  $app.innerHTML = '<div class="screen">' + bar('生活費の手入力', 'lvHome') + '<div class="body">' +
    '<div class="card pad col" style="gap:4px"><div class="between"><label for="lamt" class="s12 sub">金額</label>' +
    '<div class="toggle-group" role="group" aria-label="支払いか返金か"><button data-lvsign="1" class="' + (f.sign > 0 ? 'on' : '') + '">支払い</button><button data-lvsign="-1" class="' + (f.sign < 0 ? 'on' : '') + '">返金（マイナス）</button></div></div>' +
    '<div class="amount-input"><span style="font-size:24px;font-weight:700;color:var(--sub)">' + (f.sign < 0 ? '-¥' : '¥') + '</span><input id="lamt" inputmode="numeric" placeholder="0" value="' + esc(f.amount) + '"></div></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">費目</span><div class="grid4">' +
    cats.map(c => '<button class="chip ' + (f.category === c ? 'on' : '') + '" data-lvmcat="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>' +
    '<div class="card"><div class="field"><label for="ldate2" class="s13 sub">日付</label><input id="ldate2" type="date" value="' + esc(f.date) + '"></div>' +
    '<div class="field"><label for="lmemo" class="s13 sub">メモ（任意）</label><input id="lmemo" value="' + esc(f.memo) + '" placeholder="例：スーパー"></div></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">払ったお金</span><div class="seg">' +
    ['c', 'k', 'm'].map(p => '<button data-lvmpayer="' + p + '" class="' + (f.payer === p ? 'on' : '') + '">' + (p === 'c' ? '共通口座' : nm(p) + 'が立て替え') + '</button>').join('') + '</div></div>' +
    '</div><div class="foot"><button class="btn ' + (ok ? 'primary' : 'disabled') + '" data-lv="saveManual" ' + (ok ? '' : 'disabled') + '>保存する</button></div>' + tabs('lvHome') + '</div>';
  const a = $app.querySelector('#lamt');
  a.addEventListener('input', () => {
    f.amount = a.value.replace(/[^\d]/g, ''); f.dirty = true;
    const ok2 = Number(f.amount) > 0 && f.category, btn = $app.querySelector('[data-lv=saveManual]');
    btn.disabled = !ok2; btn.className = 'btn ' + (ok2 ? 'primary' : 'disabled');
  });
  $app.querySelector('#ldate2').addEventListener('change', e => { f.date = e.target.value; });
  $app.querySelector('#lmemo').addEventListener('change', e => { f.memo = e.target.value; });
}

/** 保存の前に、買い物リストに似た品があれば「買ったにしますか？」と聞く */
function shopMatches(items) {
  const list = (S.shop && S.shop.items) || cacheGet('shop') && cacheGet('shop').items || [];
  const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\s×x\d]+/g, '');
  const names = items.map(i => norm(i.name)).filter(Boolean);
  return list.filter(s => !s.done).filter(s => { const n = norm(s.name); return n.length >= 1 && names.some(x => x.indexOf(n) >= 0 || (x.length >= 2 && n.indexOf(x) >= 0)); });
}
async function lvSaveEntry(entry) {
  const m = feat('shop') ? shopMatches(entry.items) : [];
  if (m.length) {
    const d = dialog('<div class="b s15">買い物リストの物を買いましたか？</div><div class="s12 sub">チェックした物を「買った」にします</div>' +
      m.map(s => '<label class="row" style="gap:10px;font-size:15px"><input type="checkbox" checked data-sm="' + esc(s.id) + '" style="width:20px;height:20px">' + esc(s.name) + '</label>').join('') +
      '<button class="btn sm primary" id="yes">保存する</button><button class="btn sm ghost" id="no">リストはそのままで保存</button>');
    d.querySelector('#yes').onclick = () => { const ids = [...d.querySelectorAll('[data-sm]:checked')].map(x => x.dataset.sm); closeDialog(); doLvSave(entry, ids); };
    d.querySelector('#no').onclick = () => { closeDialog(); doLvSave(entry, []); };
    return;
  }
  doLvSave(entry, []);
}
async function doLvSave(entry, shopIds) {
  loading('保存しています');
  try {
    await api('lvSave', { entry });
    if (shopIds.length) { try { S.shop = await api('shopDone', { ids: shopIds, done: true }); cacheSet('shop', S.shop); } catch (e) {} }
    closeDialog(); toast(shopIds.length ? '保存して、買い物リストを' + shopIds.length + '件チェックしました' : '保存しました');
    S.lvDraft = null; S.lvManual = null;
    go(entry.id ? S.lvBack || 'lvHome' : 'lvHome');
  } catch (e) {
    const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub" style="line-height:1.6">' + (String(e.message) === 'network' ? '電波の良い場所でもう一度お試しください。' : esc(errMsg(e))) + '入力した内容はそのまま残っています。</div>' +
      '<button class="btn sm primary" id="retry">もう一度保存</button><button class="btn sm ghost" id="closeD">閉じる</button>');
    dd.querySelector('#retry').onclick = () => doLvSave(entry, shopIds);
    dd.querySelector('#closeD').onclick = closeDialog;
  }
}

/* ---------- 生活費：設定 ---------- */
async function renderLvSettings() {
  S.screen = 'lvSettings'; enterSub(); lsSet('fb_space', 'lv');
  if (!S.lvCfg) S.lvCfg = cacheGet('lvCfg');
  S.lvIncMonth = S.lvIncMonth || thisMonth();
  if (S.lvCfg && S.lvInc) drawLvSettings(); else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('lvSettings') + '</div>';
  try {
    const [cfg, mo] = await Promise.all([api('lvConfig'), api('lvMonth', { month: S.lvIncMonth })]);
    S.lvCfg = cfg; S.lvInc = mo; cacheSet('lvCfg', cfg);
    if (S.screen === 'lvSettings') drawLvSettings();
  } catch (e) { toast(errMsg(e)); }
}
function drawLvSettings() {
  const c = S.lvCfg, mo = S.lvInc, mine = mo.income.mine || { salary: '', bonus: '' };
  const h = t => '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">' + t + '</h2>';
  $app.innerHTML = '<div class="screen"><div class="body" style="gap:10px"><h1 style="margin:0 0 4px;font-size:20px">生活費の設定</h1>' +
    '<div class="between" style="margin-top:4px"><h2 class="s12 sub" style="margin:0;font-weight:500">自分の手取り（' + nm(S.me) + 'だけに見えます）</h2>' +
    '<span class="row" style="gap:2px"><button class="icon-btn" style="width:32px;height:32px" data-lv="incPrev" aria-label="前の月">' + ICON.prev + '</button><span class="s13">' + monthLabel(S.lvIncMonth) + '</span>' +
    '<button class="icon-btn" style="width:32px;height:32px" data-lv="incNext" aria-label="次の月">' + ICON.next + '</button></span></div>' +
    '<div class="card"><div class="field"><label for="isal">給料（手取り）</label><input id="isal" inputmode="numeric" value="' + esc(mine.salary) + '" placeholder="給料日に入れる"></div>' +
    '<div class="field"><label for="ibon">ボーナス（手取り）</label><input id="ibon" inputmode="numeric" value="' + esc(mine.bonus || '') + '" placeholder="ない月は空"></div></div>' +
    '<span class="s11 sub" style="padding:0 4px">その月の生活費の比率に使います。相手の画面には「入力済み」とだけ出て、金額は出ません。比率と、それぞれが入れる額は2人とも見えます。<br>' +
    '入力済み：' + nm('k') + (mo.income.entered.k ? ' ✓' : ' まだ') + '・' + nm('m') + (mo.income.entered.m ? ' ✓' : ' まだ') + '</span>' +
    h('毎月2人で入れる合計') + '<div class="card"><div class="field"><label for="ltot">合計（今月から反映）</label><input id="ltot" inputmode="numeric" value="' + c.total + '"></div></div>' +
    '<div class="between" style="margin-top:8px"><h2 class="s12 sub" style="margin:0;font-weight:500">費目と月の予算（空なら予算なし）</h2><button data-lv="addCat" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 追加</button></div>' +
    '<div class="card">' + c.categories.map((n, i) => '<div class="field" style="padding:6px 8px 6px 16px;gap:6px"><span style="flex:1;min-width:0">' + esc(n) + '</span>' +
      '<input data-lvbud="' + esc(n) + '" inputmode="numeric" value="' + (c.catBudgets[n] || '') + '" placeholder="予算" style="width:84px;flex:none">' +
      '<button class="icon-btn" style="width:32px;height:32px" aria-label="上へ" data-lvcup="' + i + '">' + ICON.up + '</button>' +
      '<button class="icon-btn" style="width:32px;height:32px" aria-label="下へ" data-lvcdown="' + i + '">' + ICON.down + '</button>' +
      '<button style="border:none;background:none;color:var(--sub);font-size:12px;height:32px" data-lvcedit="' + i + '">編集</button></div>').join('') + '</div>' +
    '<div class="between" style="margin-top:8px"><h2 class="s12 sub" style="margin:0;font-weight:500">固定費（毎月自動で明細に入る）</h2><button data-lv="addFixed" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 追加</button></div>' +
    (c.fixed.length ? '<div class="card">' + c.fixed.map(f => '<button class="field" data-lvfixed="' + esc(f.id) + '" style="width:100%;background:none;border-left:none;border-right:none;border-top:none;text-align:left">' +
      '<span class="col" style="gap:1px"><span>' + esc(f.name) + '</span><span class="s11 sub">毎月' + f.day + '日・' + esc(f.category) + '</span></span><span class="b">' + (f.variable ? '<span class="s12 sub" style="font-weight:400">毎月変わる</span>' : yen(f.amount)) + '</span></button>').join('') + '</div>'
      : '<div class="card pad s12 sub">ローン・通信・保険・サブスクなど。電気やガスのように毎月変わるものは「金額待ち」で入ります</div>') +
    '</div>' + tabs('lvSettings') + '</div>';
  const saveInc = async () => {
    const salary = $app.querySelector('#isal').value.replace(/[^\d]/g, ''), bonus = $app.querySelector('#ibon').value.replace(/[^\d]/g, '');
    if (salary === '') return;
    try { S.lvInc = await api('lvIncome', { month: S.lvIncMonth, salary, bonus }); cacheSet('lv_' + S.lvIncMonth, S.lvInc); if (S.lvIncMonth === thisMonth()) S.lv = S.lvInc; toast('手取りを保存しました（' + nm('k') + ' ' + S.lvInc.contrib.ratio.k + '%・' + nm('m') + ' ' + S.lvInc.contrib.ratio.m + '%' + (S.lvInc.contrib.provisional ? '・仮' : '') + '）'); drawLvSettings(); }
    catch (e) { toast(errMsg(e)); }
  };
  $app.querySelector('#isal').addEventListener('change', saveInc);
  $app.querySelector('#ibon').addEventListener('change', saveInc);
  $app.querySelector('#ltot').addEventListener('change', async e => {
    try { S.lvCfg = await api('lvTotal', { amount: e.target.value.replace(/[^\d]/g, '') }); cacheSet('lvCfg', S.lvCfg); toast('合計を変えました（今月から）'); drawLvSettings(); } catch (er) { toast(errMsg(er)); }
  });
  $app.querySelectorAll('[data-lvbud]').forEach(inp => inp.addEventListener('change', async () => {
    try { S.lvCfg = await api('lvCatBudget', { cat: inp.dataset.lvbud, amount: inp.value.replace(/[^\d]/g, '') }); cacheSet('lvCfg', S.lvCfg); toast('予算を保存しました'); } catch (er) { toast(errMsg(er)); }
  }));
}
async function lvSaveCats(list, renames) {
  try { S.lvCfg = await api('lvCats', { names: list, renames: renames || {} }); cacheSet('lvCfg', S.lvCfg); drawLvSettings(); } catch (e) { toast(errMsg(e)); }
}
function lvEditCat(i) {
  const cats = S.lvCfg.categories.slice(), isNew = i < 0;
  const d = dialog('<div class="b s15">' + (isNew ? '費目を追加' : '費目を編集') + '</div><input id="cname" maxlength="12" value="' + esc(isNew ? '' : cats[i]) + '" placeholder="例：ペット" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<button class="btn sm primary" id="ok">保存</button>' + (isNew ? '' : '<button class="btn sm danger" id="rm">この費目を消す</button>') + '<button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = () => { const v = d.querySelector('#cname').value.trim(); if (!v) return; const rn = {}; if (isNew) cats.push(v); else { if (cats[i] !== v) rn[cats[i]] = v; cats[i] = v; } closeDialog(); lvSaveCats(cats, rn); };
  if (!isNew) d.querySelector('#rm').onclick = () => { if (cats.length < 2) return; cats.splice(i, 1); closeDialog(); lvSaveCats(cats, {}); };
}
function lvEditFixed(f) {
  const cats = S.lvCfg.categories, isNew = !f;
  f = f || { name: '', category: cats[0], amount: '', day: 27, variable: false };
  const d = dialog('<div class="b s15">' + (isNew ? '固定費を追加' : '固定費を直す') + '</div>' +
    '<input id="fname" maxlength="40" value="' + esc(f.name) + '" placeholder="名前（例：住宅ローン）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<select id="fcat" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 10px;font-size:15px;background:var(--card);color:var(--ink)">' + cats.map(c => '<option' + (c === f.category ? ' selected' : '') + '>' + esc(c) + '</option>').join('') + '</select>' +
    '<label class="row" style="gap:8px;font-size:14px"><input type="checkbox" id="fvar"' + (f.variable ? ' checked' : '') + ' style="width:20px;height:20px">毎月金額が変わる（電気・ガス・水道など）</label>' +
    '<input id="famt" inputmode="numeric" value="' + esc(f.amount == null ? '' : f.amount) + '" placeholder="金額" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<label class="row" style="gap:8px;font-size:14px">毎月 <input id="fday" inputmode="numeric" value="' + f.day + '" style="width:60px;height:40px;border:1px solid var(--border);border-radius:10px;padding:0 8px;font-size:15px"> 日（1〜28）</label>' +
    '<button class="btn sm primary" id="ok">保存</button>' + (isNew ? '' : '<button class="btn sm danger" id="rm">この固定費を消す</button>') + '<button class="btn sm ghost" id="no">やめる</button>');
  const sync = () => { d.querySelector('#famt').style.display = d.querySelector('#fvar').checked ? 'none' : ''; };
  d.querySelector('#fvar').onchange = sync; sync();
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = async () => {
    const body = { id: f.id, name: d.querySelector('#fname').value, category: d.querySelector('#fcat').value, variable: d.querySelector('#fvar').checked, amount: d.querySelector('#famt').value.replace(/[^\d]/g, ''), day: d.querySelector('#fday').value };
    closeDialog();
    try { S.lvCfg = await api('lvFixedSave', { fixed: body }); cacheSet('lvCfg', S.lvCfg); toast('固定費を保存しました。今月分は次に開いたときに入ります'); drawLvSettings(); } catch (e) { toast(errMsg(e)); }
  };
  if (!isNew) d.querySelector('#rm').onclick = async () => { closeDialog(); try { S.lvCfg = await api('lvFixedDelete', { id: f.id }); cacheSet('lvCfg', S.lvCfg); toast('消しました（入っている明細はそのまま）'); drawLvSettings(); } catch (e) { toast(errMsg(e)); } };
}

/* ---------- 生活費のクリック ---------- */
function lvClick(ds, t) {
  if (ds.lventry) return openLvEntry(ds.lventry, S.screen === 'lvResult' ? 'lvResult' : 'lvHome');
  if (ds.lvpick) return pickCategory(lvCats(), c => { S.lvDraft.items[Number(ds.lvpick)].category = c; S.lvDraft.dirty = true; renderLvReceipt(); });
  if (ds.lvdel) { S.lvDraft.items.splice(Number(ds.lvdel), 1); S.lvDraft.dirty = true; return renderLvReceipt(); }
  if (ds.lvpayer) { S.lvDraft.payer = ds.lvpayer; S.lvDraft.dirty = true; return renderLvReceipt(); }
  if (ds.lvsign) { S.lvManual.sign = Number(ds.lvsign); return renderLvManual(); }
  if (ds.lvmcat) { S.lvManual.category = ds.lvmcat; S.lvManual.dirty = true; return renderLvManual(); }
  if (ds.lvmpayer) { S.lvManual.payer = ds.lvmpayer; return renderLvManual(); }
  if (ds.lvcat) { S.lvTrendCat = ds.lvcat; return drawLvResult(); }
  if (ds.lvcup || ds.lvcdown) { const i = Number(ds.lvcup || ds.lvcdown), j = ds.lvcup ? i - 1 : i + 1, c = S.lvCfg.categories.slice(); if (j < 0 || j >= c.length) return; const x = c[i]; c[i] = c[j]; c[j] = x; return lvSaveCats(c, {}); }
  if (ds.lvcedit) return lvEditCat(Number(ds.lvcedit));
  if (ds.lvfixed) return lvEditFixed(S.lvCfg.fixed.filter(f => f.id === ds.lvfixed)[0]);
  switch (ds.lv) {
    case 'capture': return lvCapture();
    case 'manual': return openLvManual();
    case 'paid': return api('lvMark', { month: S.lv.month, key: 'paid_' + S.me, value: true }).then(d => { S.lv = d; cacheSet('lv_' + d.month, d); toast('入金済みにしました'); drawLvHome(); }).catch(e => toast(errMsg(e)));
    case 'settle': return api('lvMark', { month: S.lvR.month, key: 'settled', value: true }).then(d => { S.lvR = d; cacheSet('lv_' + d.month, d); toast('精算済みにしました'); drawLvResult(); }).catch(e => toast(errMsg(e)));
    case 'prev': S.lvMonth = shiftMonth(S.lvMonth, -1); return renderLvResult();
    case 'next': if (S.lvMonth < thisMonth()) { S.lvMonth = shiftMonth(S.lvMonth, 1); renderLvResult(); } return;
    case 'trendAll': S.lvTrendCat = ''; return drawLvResult();
    case 'share': { const text = lvShareText(S.lvR); if (navigator.share) navigator.share({ text }).catch(() => {}); else navigator.clipboard.writeText(text).then(() => toast('コピーしました')); return; }
    case 'surplus': return openSurplus(S.lvR);
    case 'del': {
      const d = dialog('<div class="b s15">この明細を削除しますか？</div><button class="btn sm" style="background:var(--red);color:#fff" id="yes">削除する</button><button class="btn sm ghost" id="no">やめる</button>');
      d.querySelector('#no').onclick = closeDialog;
      d.querySelector('#yes').onclick = async () => { loading('削除しています'); try { await api('lvDelete', { id: S.lvEntry.id }); closeDialog(); toast('削除しました'); go(S.lvBack || 'lvHome'); } catch (e) { closeDialog(); toast(errMsg(e)); } };
      return;
    }
    case 'edit': { const e = S.lvEntry; S.lvDraft = { id: e.id, store: e.store, date: e.date, total: 0, payer: e.payer, pending: e.pending, items: e.items.map(i => ({ name: i.name, category: i.category, amount: i.amount })), dirty: false }; return go('lvReceipt'); }
    case 'addItem': S.lvDraft.items.push({ name: '', category: lvCats()[0], amount: 0 }); S.lvDraft.dirty = true; return renderLvReceipt();
    case 'save': { const d = S.lvDraft; return lvSaveEntry({ id: d.id, date: d.date, store: d.store, payer: d.payer || 'c', items: d.items.map(i => ({ name: i.name, category: i.category, amount: i.amount })) }); }
    case 'saveManual': { const f = S.lvManual, amt = Math.round(Number(f.amount) || 0) * f.sign; return lvSaveEntry({ date: f.date, store: f.memo, memo: f.memo, payer: f.payer, items: [{ name: f.memo || f.category, category: f.category, amount: amt }] }); }
    case 'incPrev': S.lvIncMonth = shiftMonth(S.lvIncMonth, -1); return renderLvSettings();
    case 'incNext': S.lvIncMonth = shiftMonth(S.lvIncMonth, 1); return renderLvSettings();
    case 'addCat': return lvEditCat(-1);
    case 'addFixed': return lvEditFixed(null);
  }
}

/* ---------- 余りを貯金に振り分ける ---------- */
async function openSurplus(d) {
  let g = S.goals || cacheGet('goals');
  try { g = await api('goals'); S.goals = g; cacheSet('goals', g); } catch (e) {}
  const list = (g && g.goals || []).filter(x => !x.done);
  if (!list.length) { toast('先に貯金の目標を作ってください'); return; }
  const dd = dialog('<div class="b s15">' + monthLabel(d.month) + 'の余り ' + yen(d.surplus) + '</div><div class="s12 sub">目標ごとに入れる額を決めてください（合計は余りまで）</div>' +
    list.map(x => '<label class="between" style="gap:8px;font-size:14px"><span>' + esc(x.name) + (x.mode === 'surplus' ? ' <span class="s11 sub">余りを入れる目標</span>' : '') + '</span><input data-ga="' + esc(x.id) + '" inputmode="numeric" placeholder="0" style="width:100px;height:40px;border:1px solid var(--border);border-radius:10px;padding:0 8px;font-size:15px;text-align:right"></label>').join('') +
    '<button class="btn sm primary" id="ok">振り分ける</button><button class="btn sm ghost" id="skip">今月は入れない</button><button class="btn sm ghost" id="no">あとで</button>');
  const first = list.filter(x => x.mode === 'surplus')[0] || list[0];
  const fi = dd.querySelector('[data-ga="' + first.id + '"]'); if (fi) fi.value = d.surplus;
  dd.querySelector('#no').onclick = closeDialog;
  dd.querySelector('#skip').onclick = async () => { closeDialog(); try { S.lvR = await api('lvMark', { month: d.month, key: 'surplus_skip', value: true }); drawLvResult(); } catch (e) { toast(errMsg(e)); } };
  dd.querySelector('#ok').onclick = async () => {
    const alloc = {}; let sum = 0;
    dd.querySelectorAll('[data-ga]').forEach(i => { const v = Number(i.value.replace(/[^\d]/g, '')) || 0; if (v > 0) { alloc[i.dataset.ga] = v; sum += v; } });
    if (!sum) return; if (sum > d.surplus) { toast('余りより多くなっています'); return; }
    closeDialog(); loading('保存しています');
    try { S.lvR = await api('goalSurplus', { month: d.month, alloc }); cacheSet('lv_' + d.month, S.lvR); closeDialog(); toast('貯金に ' + yen(sum) + ' 入れました'); drawLvResult(); } catch (e) { closeDialog(); toast(errMsg(e)); }
  };
}

/* ==========================================================
   買い物リスト
   ========================================================== */
async function renderShop() {
  S.screen = 'shop'; enterSub(); lsSet('fb_space', 'shop');
  if (!S.shop) S.shop = cacheGet('shop');
  if (S.shop) drawShop(); else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('shop') + '</div>';
  try { const d = await api('shop'); if (shopPending) return; S.shop = d; cacheSet('shop', d); if (S.screen === 'shop' && !mvDrag) drawShop(); }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawShop() {
  const items = S.shop.items, todo = items.filter(i => !i.done), done = items.filter(i => i.done);
  const row = i => '<div class="li mvrow" role="button" tabindex="0" data-shopitem="' + esc(i.id) + '" style="cursor:pointer;' + (i.done || mvSaving(i.id) ? 'opacity:.55;' : '') + '">' +
    '<button class="mvcheck" data-shopcheck="' + esc(i.id) + '" aria-label="' + esc(i.name) + 'を' + (i.done ? 'まだにする' : '買ったにする') + '" style="' + (i.done ? 'background:var(--k);border-color:var(--k)' : '') + '">' + (i.done ? ICON_CHECK : '') + '</button>' +
    '<div style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:15px;font-weight:500;' + (i.done ? 'text-decoration:line-through' : '') + '">' + esc(i.name) + '</span>' +
    '<span class="s11 sub">' + esc([i.note, i.assignee ? '担当 ' + (i.assignee === 'b' ? '2人' : nm(i.assignee)) : '', mvSaving(i.id) ? '保存中…' : '入力 ' + nm(i.by)].filter(Boolean).join('・')) + '</span></div>' +
    (i.done && !mvSaving(i.id) ? '<button class="btn sm outline" data-shoprecord="' + esc(i.id) + '" style="flex-shrink:0;height:34px">交際費に記録</button>' : '') + '</div>';
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">2人で共有</span><h1 style="margin:0;font-size:20px">買い物リスト</h1></div>' +
    '<div class="row" style="gap:8px"><input id="shopNew" maxlength="40" placeholder="買う物を入れる（例：牛乳）" style="flex:1;height:46px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px;background:var(--card);min-width:0">' +
    '<button class="btn sm primary" data-shop="add" style="width:72px;height:46px">追加</button></div>' +
    '<span class="s11 sub" style="padding:0 4px">左の○で買ったに。長押しで並べ替え。生活費のレシートを読み取ると、似た物を「買った」にできます</span>' +
    ((S.shop.frequent && S.shop.frequent.length) ? '<div class="col" style="gap:6px"><span class="s12 sub" style="padding:0 4px">よく買う物（押すと追加）</span><div class="row" style="gap:6px;flex-wrap:wrap">' +
      S.shop.frequent.map((f, i) => '<button class="chip" data-shopfreq="' + i + '">' + esc(f.name) + ' <span class="s11 sub">' + f.count + '回</span></button>').join('') + '</div></div>' : '') +
    (todo.length ? '<div class="card list"><div class="mvgrp" data-grp="shop|todo" data-kind="shop">' + todo.map(row).join('') + '</div></div>' : '<div class="card pad sub s13" style="text-align:center">買う物はありません</div>') +
    (done.length ? '<div class="between"><h2 class="h2" style="font-size:14px">買った物 ' + done.length + '件</h2><button data-shop="clear" style="border:none;background:none;color:var(--k);font-size:13px">片付ける</button></div>' +
      '<div class="card list">' + done.map(row).join('') + '</div>' : '') +
    '</div>' + tabs('shop') + '</div>';
  const inp = $app.querySelector('#shopNew');
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); shopAdd(); } });
  bindDrag();
}
let shopPending = 0;
function shopSend(name, payload, label, onOk) {
  shopPending++;
  mvChain = mvChain.then(() => api(name, payload)).then(d => {
    shopPending--; if (onOk) onOk(d);
    if (!shopPending) { S.shop = d; cacheSet('shop', d); if (S.screen === 'shop' && !mvDrag) drawShop(); }
  }, e => {
    shopPending--;
    const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub">' + esc(label) + '<br>' + esc(errMsg(e)) + '</div><button class="btn sm primary" id="retry">もう一度送る</button><button class="btn sm ghost" id="closeD">やめる</button>');
    dd.querySelector('#retry').onclick = () => { closeDialog(); shopSend(name, payload, label, onOk); };
    dd.querySelector('#closeD').onclick = () => { closeDialog(); api('shop').then(d => { S.shop = d; cacheSet('shop', d); if (S.screen === 'shop') drawShop(); }); };
  });
}
function shopResort() { S.shop.items.sort((a, b) => ((a.done) - (b.done)) || ((a.k || 0) - (b.k || 0))); cacheSet('shop', S.shop); }
function shopAdd(preset) {
  const inp = $app.querySelector('#shopNew');
  const name = preset ? preset.name : inp.value.trim(); if (!name) return;
  const note = preset ? (preset.note || '') : '', assignee = preset ? (preset.assignee || '') : '';
  const tmp = mvTmpId(), k = S.shop.items.reduce((m, x) => Math.max(m, x.k || 0), 0) + 1;
  S.shop.items.push({ id: tmp, name, note: note, assignee: assignee, by: S.me, done: false, k }); shopResort(); drawShop();
  if (!preset) setTimeout(() => { const i = $app.querySelector('#shopNew'); if (i) i.focus(); }, 0);
  shopSend('shopSave', { item: { name: name, note: note, assignee: assignee } }, '「' + name + '」の追加', d => { const it = S.shop.items.filter(x => x.id === tmp)[0]; if (it && d.savedId) it.id = d.savedId; });
}
/** 買い物→交際費：買った物から、金額を入れるだけで振り分け（下書き）を作る */
function shopToRecord(id) {
  const it = S.shop.items.filter(x => x.id === id)[0]; if (!it) return;
  const cats = (S.summary && S.summary.categories) || ['食べ物', '飲み物', 'カフェ', '外食', '交通', '日用品', 'その他'];
  let who = it.assignee || '', cat = cats.indexOf('日用品') >= 0 ? '日用品' : cats[0];
  const d = dialog('<div class="b s15">「' + esc(it.name) + '」を交際費に記録</div>' +
    '<div class="row" style="gap:8px;align-items:center"><span style="font-size:20px;font-weight:700;color:var(--sub)">¥</span>' +
    '<input id="samt" inputmode="numeric" placeholder="金額" style="flex:1;height:48px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:17px;min-width:0"></div>' +
    '<div class="col" style="gap:6px"><span class="s12 sub">誰の分？</span><div class="seg" id="swho">' +
    ['k', 'm', 'b'].map(w => '<button data-w="' + w + '" class="' + (who === w ? 'on-' + w : '') + '">' + (w === 'b' ? '2人' : nm(w)) + '</button>').join('') + '</div></div>' +
    '<div class="col" style="gap:6px"><span class="s12 sub">カテゴリ</span><div class="grid4" id="scat">' +
    cats.map(c => '<button class="chip ' + (cat === c ? 'on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>' +
    '<button class="btn sm primary" id="ok">振り分け画面へ</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelectorAll('#swho button').forEach(b => b.onclick = () => { who = b.dataset.w; d.querySelectorAll('#swho button').forEach(x => x.className = x.dataset.w === who ? 'on-' + who : ''); });
  d.querySelectorAll('#scat button').forEach(b => b.onclick = () => { cat = b.dataset.c; d.querySelectorAll('#scat button').forEach(x => x.className = 'chip ' + (x.dataset.c === cat ? 'on' : '')); });
  d.querySelector('#ok').onclick = () => {
    const amt = Math.round(Number(String(d.querySelector('#samt').value).replace(/[^\d]/g, '')) || 0);
    if (!amt) { toast('金額を入れてください'); return; }
    if (!who) { toast('誰の分かを選んでください'); return; }
    closeDialog();
    S.shopDraftId = it.id;
    S.draft = { store: '', date: today(), total: amt, memo: it.name, payer: '', items: [{ name: it.name, category: cat, amount: amt, who: who }] };
    renderReceipt();
  };
}
function shopEdit(id) {
  const it = S.shop.items.filter(x => x.id === id)[0]; if (!it) return;
  let assignee = it.assignee || '';
  const d = dialog('<div class="b s15">買う物を直す</div><input id="sname" maxlength="40" value="' + esc(it.name) + '" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<input id="snote" maxlength="60" value="' + esc(it.note) + '" placeholder="メモ（例：2本・安い方）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<div class="col" style="gap:6px"><span class="s12 sub">担当（買う人）</span><div class="seg" id="sassignee">' +
    [['', '未定'], ['k', nm('k')], ['m', nm('m')], ['b', '2人']].map(p => '<button data-a="' + p[0] + '" class="' + (assignee === p[0] ? 'on' : '') + '">' + p[1] + '</button>').join('') + '</div></div>' +
    '<button class="btn sm primary" id="ok">保存</button><button class="btn sm danger" id="rm">リストから消す</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelectorAll('#sassignee button').forEach(b => b.onclick = () => { assignee = b.dataset.a; d.querySelectorAll('#sassignee button').forEach(x => x.className = x.dataset.a === assignee ? 'on' : ''); });
  d.querySelector('#ok').onclick = () => { const name = d.querySelector('#sname').value.trim(), note = d.querySelector('#snote').value.trim(); if (!name) return; closeDialog(); it.name = name; it.note = note; it.assignee = assignee; drawShop(); shopSend('shopSave', { item: { id, name, note, assignee } }, '「' + name + '」の修正'); };
  d.querySelector('#rm').onclick = () => { closeDialog(); S.shop.items = S.shop.items.filter(x => x.id !== id); drawShop(); shopSend('shopDelete', { ids: [id] }, '「' + it.name + '」の削除'); };
}
function shopClick(ds) {
  if (ds.shoprecord) return shopToRecord(ds.shoprecord);
  if (ds.shopfreq !== undefined) { const f = (S.shop.frequent || [])[Number(ds.shopfreq)]; if (f) return shopAdd(f); return; }
  if (ds.shopcheck) {
    const it = S.shop.items.filter(x => x.id === ds.shopcheck)[0]; if (!it || mvSaving(it.id)) return;
    it.done = !it.done; shopResort(); drawShop();
    return shopSend('shopDone', { ids: [it.id], done: it.done }, '「' + it.name + '」のチェック');
  }
  if (ds.shopitem) { if (mvSaving(ds.shopitem)) return; return shopEdit(ds.shopitem); }
  if (ds.shop === 'add') return shopAdd();
  if (ds.shop === 'clear') {
    const ids = S.shop.items.filter(i => i.done).map(i => i.id);
    S.shop.items = S.shop.items.filter(i => !i.done); drawShop();
    return shopSend('shopDelete', { ids }, '買った物の片付け');
  }
}

/* ==========================================================
   行きたい店・デート候補（位置情報は使わない。行ったら記録と紐付ける）
   ========================================================== */
async function renderWish() {
  S.screen = 'wish'; enterSub();
  if (!S.wish) S.wish = cacheGet('wish');
  if (S.wish) drawWish(); else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('wish') + '</div>';
  try { const d = await api('wish'); S.wish = d; cacheSet('wish', d); if (S.screen === 'wish') drawWish(); }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawWish() {
  const items = S.wish.items, todo = items.filter(i => !i.done), done = items.filter(i => i.done);
  const row = i => '<div class="li mvrow" role="button" tabindex="0" data-wishitem="' + esc(i.id) + '" style="cursor:pointer;' + (i.done ? 'opacity:.55;' : '') + '">' +
    '<button class="mvcheck" data-wishcheck="' + esc(i.id) + '" aria-label="' + esc(i.name) + 'を' + (i.done ? 'まだにする' : '行ったにする') + '" style="' + (i.done ? 'background:var(--k);border-color:var(--k)' : '') + '">' + (i.done ? ICON_CHECK : '') + '</button>' +
    '<div style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:15px;font-weight:500;' + (i.done ? 'text-decoration:line-through' : '') + '">' + esc(i.name) + '</span>' +
    '<span class="s11 sub">' + esc([i.note, i.est ? '目安 ' + yen(i.est) : '', i.done ? '行った' + (i.entryId ? '・記録あり' : '') : '入力 ' + nm(i.by)].filter(Boolean).join('・')) + '</span></div></div>';
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">2人で共有</span><h1 style="margin:0;font-size:20px">行きたい店</h1></div>' +
    '<div class="row" style="gap:8px"><input id="wishNew" maxlength="60" placeholder="店名を入れる（例：駅前の焼き鳥）" style="flex:1;height:46px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px;background:var(--card);min-width:0">' +
    '<button class="btn sm primary" data-wish="add" style="width:72px;height:46px">追加</button></div>' +
    wishEstimate(todo) +
    '<span class="s11 sub" style="padding:0 4px">左の○で「行った」に。行ったときに交際費の記録も作れます</span>' +
    (todo.length ? '<div class="card list">' + todo.map(row).join('') + '</div>' : '<div class="card pad sub s13" style="text-align:center">行きたい店はまだありません</div>') +
    (done.length ? '<h2 class="h2" style="font-size:14px">行った店 ' + done.length + '件</h2><div class="card list">' + done.map(row).join('') + '</div>' : '') +
    '</div>' + tabs('wish') + '</div>';
  const inp = $app.querySelector('#wishNew');
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); wishAdd(); } });
}
/* デート予算の目安：目安金額が入っている店から、今月の残りで何回行けるか出す（支払い予定にはしない） */
function wishEstimate(todo) {
  const withEst = todo.filter(i => i.est > 0);
  if (!withEst.length) return '';
  const avg = Math.round(withEst.reduce((a, i) => a + i.est, 0) / withEst.length);
  const rem = S.summary ? Number(S.summary.remaining) || 0 : null;
  const times = rem != null && avg > 0 ? Math.max(0, Math.floor(rem / avg)) : null;
  return '<div class="card pad col" style="gap:2px"><span class="s12 sub">デート予算の目安（目安金額が入っている ' + withEst.length + '件の平均 ' + yen(avg) + '）</span>' +
    (times != null ? '<span class="s13">今月の残り ' + yen(rem) + ' なら、あと <b>' + times + '回</b> くらい行けます</span>'
      : '<span class="s13">店ごとに目安金額を入れると、今月の残りで何回行けるか出ます</span>') + '</div>';
}
function wishSend(name, payload, label) {
  api(name, payload).then(d => { S.wish = d; cacheSet('wish', d); if (S.screen === 'wish') drawWish(); })
    .catch(e => {
      const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub">' + esc(label) + '<br>' + esc(errMsg(e)) + '</div><button class="btn sm primary" id="retry">もう一度送る</button><button class="btn sm ghost" id="closeD">やめる</button>');
      dd.querySelector('#retry').onclick = () => { closeDialog(); wishSend(name, payload, label); };
      dd.querySelector('#closeD').onclick = () => { closeDialog(); renderWish(); };
    });
}
function wishAdd() {
  const inp = $app.querySelector('#wishNew'); const name = inp.value.trim(); if (!name) return;
  wishSend('wishSave', { item: { name: name } }, '「' + name + '」の追加');
}
function wishEdit(id) {
  const it = S.wish.items.filter(x => x.id === id)[0]; if (!it) return;
  const d = dialog('<div class="b s15">行きたい店を直す</div>' +
    '<input id="wname" maxlength="60" value="' + esc(it.name) + '" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<input id="wnote" maxlength="120" value="' + esc(it.note) + '" placeholder="メモ（例：予約が要る・ランチが安い）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<div class="row" style="gap:8px;align-items:center"><span style="font-size:16px;font-weight:700;color:var(--sub)">¥</span>' +
    '<input id="west" inputmode="numeric" value="' + (it.est || '') + '" placeholder="目安金額（任意）" style="flex:1;height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px;min-width:0"></div>' +
    (it.entryId ? '<button class="btn sm outline" id="went">紐付いた記録を見る</button>' : '') +
    '<button class="btn sm primary" id="ok">保存</button><button class="btn sm danger" id="rm">リストから消す</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  if (it.entryId) d.querySelector('#went').onclick = () => { closeDialog(); S.backTo = 'wish'; openDetail(it.entryId); };
  d.querySelector('#ok').onclick = () => {
    const name = d.querySelector('#wname').value.trim(), note = d.querySelector('#wnote').value.trim();
    const est = Math.round(Number(String(d.querySelector('#west').value).replace(/[^\d]/g, '')) || 0);
    if (!name) return; closeDialog();
    wishSend('wishSave', { item: { id: id, name: name, note: note, est: est } }, '「' + name + '」の修正');
  };
  d.querySelector('#rm').onclick = () => { closeDialog(); wishSend('wishDelete', { id: id }, '「' + it.name + '」の削除'); };
}
/** 「行った」：そのまま交際費の記録（下書き）を作って紐付けるか、印だけ付けるか選べる */
function wishWent(id) {
  const it = S.wish.items.filter(x => x.id === id)[0]; if (!it) return;
  if (it.done) { wishSend('wishDone', { id: id, done: false }, '「' + it.name + '」をまだにする'); return; }
  const cats = (S.summary && S.summary.categories) || ['食べ物', '飲み物', 'カフェ', '外食', '交通', '日用品', 'その他'];
  let who = 'b', cat = cats.indexOf('外食') >= 0 ? '外食' : cats[0];
  const d = dialog('<div class="b s15">「' + esc(it.name) + '」に行った</div>' +
    '<div class="s12 sub">金額を入れると交際費の記録を作って紐付けます。空のままなら印だけ付けます</div>' +
    '<div class="row" style="gap:8px;align-items:center"><span style="font-size:20px;font-weight:700;color:var(--sub)">¥</span>' +
    '<input id="wamt" inputmode="numeric" value="' + (it.est || '') + '" placeholder="金額（任意）" style="flex:1;height:48px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:17px;min-width:0"></div>' +
    '<div class="col" style="gap:6px"><span class="s12 sub">誰の分？</span><div class="seg" id="wwho">' +
    ['k', 'm', 'b'].map(w => '<button data-w="' + w + '" class="' + (who === w ? 'on-' + w : '') + '">' + (w === 'b' ? '2人' : nm(w)) + '</button>').join('') + '</div></div>' +
    '<div class="col" style="gap:6px"><span class="s12 sub">カテゴリ</span><div class="grid4" id="wcat">' +
    cats.map(c => '<button class="chip ' + (cat === c ? 'on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>' +
    '<button class="btn sm primary" id="ok">行ったにする</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelectorAll('#wwho button').forEach(b => b.onclick = () => { who = b.dataset.w; d.querySelectorAll('#wwho button').forEach(x => x.className = x.dataset.w === who ? 'on-' + who : ''); });
  d.querySelectorAll('#wcat button').forEach(b => b.onclick = () => { cat = b.dataset.c; d.querySelectorAll('#wcat button').forEach(x => x.className = 'chip ' + (x.dataset.c === cat ? 'on' : '')); });
  d.querySelector('#ok').onclick = () => {
    const amt = Math.round(Number(String(d.querySelector('#wamt').value).replace(/[^\\d]/g, '')) || 0);
    closeDialog();
    if (!amt) { wishSend('wishDone', { id: id, done: true }, '「' + it.name + '」を行ったにする'); return; }
    S.wishDraftId = it.id;
    S.draft = { store: it.name, date: today(), total: amt, payer: '', items: [{ name: it.name, category: cat, amount: amt, who: who }] };
    renderReceipt();
  };
}
function wishClick(ds) {
  if (ds.wishcheck) return wishWent(ds.wishcheck);
  if (ds.wishitem) return wishEdit(ds.wishitem);
  if (ds.wish === 'add') return wishAdd();
}

/* ==========================================================
   ルーレット（項目は2人で共有。プリセットも編集できる初期値）
   「行きたい店」セットだけは wishes からその場で作り、予算で絞れる。
   ========================================================== */
function rouletteCard(card) {
  const d = S.roulette || cacheGet('roulette');
  const last = d && d.history && d.history[0];
  return card('roulette', 'ルーレット', last
    ? '<span class="s13">前回：' + esc(last.setName) + ' → <b>' + esc(last.result) + '</b></span>'
    : '<span class="s13 sub">今日のごはんや休日の過ごし方を、回して決められます</span>');
}
async function renderRoulette() {
  S.screen = 'roulette'; enterSub(); lsSet('fb_space', 'roulette');
  if (!S.roulette) S.roulette = cacheGet('roulette');
  if (!S.wish) S.wish = cacheGet('wish');
  if (S.roulette) drawRoulette(); else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('roulette') + '</div>';
  try {
    const d = await api('roulette'); S.roulette = d; cacheSet('roulette', d);
    if (!S.wish) { try { S.wish = await api('wish'); cacheSet('wish', S.wish); } catch (e) {} }
    if (!S.summary) { try { S.summary = await api('summary', { month: thisMonth() }); cacheSet('summary', S.summary); } catch (e) {} }
    if (S.screen === 'roulette' && !roulSpinning) drawRoulette();
  } catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
/** セット名の一覧（保存済み＋行きたい店）。項目は {id?, name, weight, est?} */
function roulSets() {
  const d = S.roulette || { items: [] };
  const names = [];
  d.items.forEach(i => { if (names.indexOf(i.setName) < 0) names.push(i.setName); });
  return names;
}
function roulItems(setName) {
  if (setName === '__wish') {
    const w = S.wish || cacheGet('wish');
    let todo = w ? w.items.filter(i => !i.done) : [];
    if (S.roulBudgetOnly && S.summary) {
      const rem = Number(S.summary.remaining) || 0;
      todo = todo.filter(i => !i.est || i.est <= rem); // 目安が残りを超える店だけ外す
    }
    return todo.map(i => ({ id: '', name: i.name, weight: 1, est: i.est || 0 }));
  }
  const d = S.roulette || { items: [] };
  return d.items.filter(i => i.setName === setName);
}
let roulSpinning = false;
function drawRoulette() {
  const sets = roulSets();
  if (!S.roulSet || (S.roulSet !== '__wish' && sets.indexOf(S.roulSet) < 0)) S.roulSet = sets[0] || '__wish';
  const cur = S.roulSet, items = roulItems(cur);
  const chip = (key, label) => '<button class="chip ' + (cur === key ? 'on' : '') + '" data-roulset="' + esc(key) + '" style="height:38px;padding:0 14px;border-radius:19px;flex-shrink:0">' + esc(label) + '</button>';
  const res = S.roulResult && S.roulResult.setName === (cur === '__wish' ? '行きたい店' : cur) ? S.roulResult : null;
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">2人で共有・項目は自由に変えられます</span><h1 style="margin:0;font-size:20px">ルーレット</h1></div>' +
    '<div class="row" style="gap:8px;overflow-x:auto;padding-bottom:2px">' + sets.map(n => chip(n, n)).join('') + chip('__wish', '行きたい店') +
    '<button class="chip add" data-roul="newSet" style="height:38px;padding:0 14px;border-radius:19px;flex-shrink:0">＋ セットを作る</button></div>' +
    (cur === '__wish' ? '<div class="between card pad" style="padding-top:10px;padding-bottom:10px"><span class="s13">今月の残り' + (S.summary ? ' ' + yen(S.summary.remaining) : '') + ' に合う店だけ</span>' +
      '<button class="switch ' + (S.roulBudgetOnly ? 'on' : '') + '" data-roul="budget" aria-label="予算に合う店だけ"><span></span></button></div>' : '') +
    '<div class="card pad col" id="roulStage" style="gap:10px;align-items:center;text-align:center;padding:22px 16px">' +
    (res ? '<span class="s12 sub">' + esc(res.setName) + 'の結果</span><span style="font-size:30px;font-weight:700;line-height:1.3">' + esc(res.result) + '</span>' +
      '<div class="row" style="gap:8px;width:100%"><button class="btn sm primary" data-roul="decide" style="flex:1">これにする</button>' +
      '<button class="btn sm ghost" data-roul="spin" style="flex:1">もう一回回す</button></div>'
      : '<span class="s13 sub">' + (items.length >= 2 ? '回すと、どれか1つに止まります' : '項目を2つ以上入れると回せます') + '</span>' +
      '<button class="btn primary" data-roul="spin" ' + (items.length < 2 ? 'disabled' : '') + ' style="height:56px;font-size:17px">回す</button>') +
    '</div>' +
    '<div class="between"><h2 class="h2" style="font-size:14px">項目 ' + items.length + '件</h2>' +
    (cur !== '__wish' ? '<button data-roul="delSet" style="border:none;background:none;color:var(--red);font-size:12px">このセットを消す</button>' : '') + '</div>' +
    (items.length ? '<div class="card list" id="roulList">' + items.map((i, ix) =>
      '<button class="li" data-roulitem="' + ix + '" style="transition:background .08s,transform .08s">' +
      '<span style="flex:1;font-size:15px;font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(i.name) + '</span>' +
      (i.est ? '<span class="s11 sub">目安 ' + yen(i.est) + '</span>' : '') +
      (i.weight > 1 ? '<span class="pill">出やすさ ×' + i.weight + '</span>' : '') +
      (cur !== '__wish' ? '<span class="sub" style="font-size:12px">直す ›</span>' : '') + '</button>').join('') + '</div>'
      : '<div class="card pad sub s13" style="text-align:center">' + (cur === '__wish' ? '行きたい店がまだありません（予算で絞っている場合は外してみてください）' : '項目がまだありません') + '</div>') +
    (cur !== '__wish' ? '<div class="row" style="gap:8px"><input id="roulNew" maxlength="60" placeholder="項目を入れる（例：焼き鳥）" style="flex:1;height:46px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px;background:var(--card);min-width:0">' +
      '<button class="btn sm primary" data-roul="add" style="width:72px;height:46px">追加</button></div>' +
      '<span class="s11 sub" style="padding:0 4px">項目を押すと、名前と出やすさ（×1〜×5）を直せます</span>'
      : '<span class="s11 sub" style="padding:0 4px">行きたい店リストから取り込んでいます。店の追加・目安金額は「行きたい店」で</span>') +
    roulHistory() +
    '</div>' + tabs('roulette') + '</div>';
  const inp = $app.querySelector('#roulNew');
  if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); roulAdd(); } });
}
function roulHistory() {
  const h = (S.roulette && S.roulette.history) || [];
  if (!h.length) return '';
  return '<h2 class="h2" style="font-size:14px">決めた記録</h2><div class="card list">' + h.slice(0, 10).map(x =>
    '<div class="li"><span style="flex:1;font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.setName) + ' → <b>' + esc(x.result) + '</b></span>' +
    '<span class="s11 sub">' + esc(nm(x.by)) + '・' + esc(String(x.createdAt).slice(5, 10).replace('-', '/')) + '</span></div>').join('') + '</div>';
}
function roulSend(name, payload, label) {
  api(name, payload).then(d => { S.roulette = d; cacheSet('roulette', d); if (S.screen === 'roulette' && !roulSpinning) drawRoulette(); })
    .catch(e => {
      const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub">' + esc(label) + '<br>' + esc(errMsg(e)) + '</div><button class="btn sm primary" id="retry">もう一度送る</button><button class="btn sm ghost" id="closeD">やめる</button>');
      dd.querySelector('#retry').onclick = () => { closeDialog(); roulSend(name, payload, label); };
      dd.querySelector('#closeD').onclick = () => { closeDialog(); renderRoulette(); };
    });
}
function roulAdd() {
  const inp = $app.querySelector('#roulNew'); const name = inp.value.trim(); if (!name) return;
  roulSend('rouletteSave', { item: { setName: S.roulSet, name: name, weight: 1 } }, '「' + name + '」の追加');
}
function roulEdit(ix) {
  const it = roulItems(S.roulSet)[ix]; if (!it || !it.id) return;
  let weight = it.weight || 1;
  const d = dialog('<div class="b s15">項目を直す</div>' +
    '<input id="rname" maxlength="60" value="' + esc(it.name) + '" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<div class="col" style="gap:6px"><span class="s12 sub">出やすさ</span><div class="seg" id="rweight" style="grid-template-columns:repeat(5,minmax(0,1fr))">' +
    [1, 2, 3, 4, 5].map(w => '<button data-w="' + w + '" class="' + (weight === w ? 'on' : '') + '">×' + w + '</button>').join('') + '</div></div>' +
    '<button class="btn sm primary" id="ok">保存</button><button class="btn sm danger" id="rm">項目を消す</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelectorAll('#rweight button').forEach(b => b.onclick = () => { weight = Number(b.dataset.w); d.querySelectorAll('#rweight button').forEach(x => x.className = Number(x.dataset.w) === weight ? 'on' : ''); });
  d.querySelector('#ok').onclick = () => {
    const name = d.querySelector('#rname').value.trim(); if (!name) return; closeDialog();
    roulSend('rouletteSave', { item: { id: it.id, setName: S.roulSet, name: name, weight: weight } }, '「' + name + '」の修正');
  };
  d.querySelector('#rm').onclick = () => { closeDialog(); roulSend('rouletteDelete', { id: it.id }, '「' + it.name + '」の削除'); };
}
function roulNewSet() {
  const d = dialog('<div class="b s15">セットを作る</div>' +
    '<input id="sname" maxlength="30" placeholder="セット名（例：今日の晩ごはん）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<textarea id="sitems" rows="4" placeholder="項目を1行に1つ（例）&#10;焼き鳥&#10;ラーメン&#10;家で作る" style="border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:15px;font-family:inherit"></textarea>' +
    '<button class="btn sm primary" id="ok">作る</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = async () => {
    const setName = d.querySelector('#sname').value.trim();
    const names = d.querySelector('#sitems').value.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 30);
    if (!setName || !names.length) { toast('セット名と項目を入れてください'); return; }
    closeDialog(); loading('作っています');
    try {
      for (const name of names) S.roulette = await api('rouletteSave', { item: { setName: setName, name: name, weight: 1 } });
      cacheSet('roulette', S.roulette); S.roulSet = setName; S.roulResult = null;
      closeDialog(); toast('セットを作りました'); drawRoulette();
    } catch (e) { closeDialog(); toast(errMsg(e)); renderRoulette(); }
  };
}
/** 回す演出：重みで当たりを先に決め、ハイライトがだんだん遅くなって止まる */
function roulSpin() {
  const items = roulItems(S.roulSet);
  if (items.length < 2 || roulSpinning) return;
  const total = items.reduce((a, i) => a + (i.weight || 1), 0);
  let r = Math.random() * total, target = 0;
  for (let i = 0; i < items.length; i++) { r -= items[i].weight || 1; if (r < 0) { target = i; break; } }
  roulSpinning = true; S.roulResult = null; drawRoulette();
  const rows = $app.querySelectorAll('#roulList [data-roulitem]');
  const stage = $app.querySelector('#roulStage');
  if (stage) stage.innerHTML = '<span class="s12 sub">回しています…</span><span id="roulNow" style="font-size:30px;font-weight:700;line-height:1.3">…</span>';
  const now = $app.querySelector('#roulNow');
  const steps = items.length * 3 + target + Math.floor(Math.random() * items.length);
  let step = 0, delay = 55;
  const tick = () => {
    if (S.screen !== 'roulette') { roulSpinning = false; return; }
    const ix = step % items.length;
    rows.forEach((el, i) => {
      const on = i === ix;
      el.style.background = on ? 'var(--k)' : '';
      el.style.color = on ? '#fff' : '';
      el.style.transform = on ? 'scale(1.02)' : '';
    });
    if (now) now.textContent = items[ix].name;
    if (navigator.vibrate) navigator.vibrate(8);
    step++;
    if (step > steps) {
      roulSpinning = false;
      S.roulResult = { setName: S.roulSet === '__wish' ? '行きたい店' : S.roulSet, result: items[target].name };
      if (navigator.vibrate) navigator.vibrate([40, 60, 80]);
      drawRoulette();
      return;
    }
    delay = 55 + Math.pow(step / steps, 2.2) * 320; // 最後に向けて遅くする
    setTimeout(tick, delay);
  };
  tick();
}
function rouletteClick(ds) {
  if (roulSpinning) return;
  if (ds.roulset) { S.roulSet = ds.roulset; S.roulResult = null; return drawRoulette(); }
  if (ds.roulitem != null && S.roulSet !== '__wish') return roulEdit(Number(ds.roulitem));
  switch (ds.roul) {
    case 'spin': return roulSpin();
    case 'add': return roulAdd();
    case 'newSet': return roulNewSet();
    case 'budget': S.roulBudgetOnly = !S.roulBudgetOnly; S.roulResult = null; return drawRoulette();
    case 'decide': {
      const res = S.roulResult; if (!res) return;
      S.roulResult = null;
      toast('「' + res.result + '」に決めました');
      return roulSend('rouletteResult', { setName: res.setName, result: res.result }, '結果の記録');
    }
    case 'delSet': {
      const name = S.roulSet;
      const d = dialog('<div class="b s15">「' + esc(name) + '」を消しますか？</div><div class="s12 sub">項目は2人とも見えなくなります。決めた記録は残ります。</div>' +
        '<button class="btn sm" style="background:var(--red);color:#fff" id="yes">消す</button><button class="btn sm ghost" id="no">やめる</button>');
      d.querySelector('#no').onclick = closeDialog;
      d.querySelector('#yes').onclick = () => { closeDialog(); S.roulSet = ''; S.roulResult = null; roulSend('rouletteSetDelete', { setName: name }, 'セットの削除'); };
      return;
    }
  }
}

/* ==========================================================
   貯金の目標
   ========================================================== */
async function renderGoals() {
  S.screen = 'goals'; enterSub(); lsSet('fb_space', 'goal');
  if (!S.goals) S.goals = cacheGet('goals');
  if (S.goals) drawGoals(); else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('goals') + '</div>';
  try { S.goals = await api('goals'); cacheSet('goals', S.goals); if (S.screen === 'goals') drawGoals(); }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function goalModeText(g) {
  if (g.mode === 'surplus') return '生活費の余りを入れる';
  return '毎月 ' + yen(g.monthly) + '（' + (g.source === 'in' ? '30万円の中から' : '30万円とは別に') + '）';
}
function drawGoals() {
  const gs = S.goals.goals, total = gs.reduce((s, g) => s + g.saved, 0);
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">記録だけ（お金は動かしません）</span><h1 style="margin:0;font-size:20px">貯金の目標</h1></div>' +
    '<div class="hero"><span class="s12 sub">貯まった額の合計</span><span style="font-size:32px;font-weight:700">' + yen(total) + '</span></div>' +
    '<div class="between"><h2 class="h2">目標</h2><button data-goal="add" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:var(--card);color:var(--k);font-size:12px">＋ 目標を作る</button></div>' +
    (gs.length ? gs.map(g => '<button class="card pad col" data-goalid="' + esc(g.id) + '" style="gap:6px;border:none;text-align:left;width:100%;color:var(--ink)">' +
      '<div class="between"><span class="b s15">' + esc(g.name) + '</span>' + (g.done ? '<span class="s12" style="color:var(--k);font-weight:700">達成</span>' : '<span class="s12 sub">' + (g.target ? Math.floor(g.saved / g.target * 100) + '%' : '') + '</span>') + '</div>' +
      '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:22px;font-weight:700">' + yen(g.saved) + '</span>' + (g.target ? '<span class="s12 sub">/ ' + yen(g.target) + '</span>' : '') + '</div>' +
      (g.target ? '<div class="pbar"><div style="width:' + pct(g.saved, g.target) + '%;background:var(--k)"></div></div>' : '') +
      '<span class="s11 sub">' + goalModeText(g) + (g.due ? '・' + monthLabel(g.due) + 'まで' : '') + '</span></button>').join('')
      : '<div class="card pad sub s13" style="text-align:center;line-height:1.7">目標はまだありません。<br>旅行・家電など、目標ごとに作れます</div>') +
    '</div>' + tabs('goals') + '</div>';
}
function renderGoalDetail() {
  S.screen = 'goalDetail'; enterSub();
  const g = S.goals.goals.filter(x => x.id === S.goalId)[0]; if (!g) return go('goals');
  const kind = { monthly: '毎月の積立', surplus: '余り', manual: '足した', withdraw: '取り崩し' };
  $app.innerHTML = '<div class="screen">' + bar(g.name, 'goals') + '<div class="body">' +
    '<div class="card pad col" style="gap:6px"><div class="row" style="align-items:baseline;gap:6px"><span style="font-size:26px;font-weight:700">' + yen(g.saved) + '</span>' + (g.target ? '<span class="s13 sub">/ ' + yen(g.target) + '</span>' : '') + '</div>' +
    (g.target ? '<div class="pbar"><div style="width:' + pct(g.saved, g.target) + '%;background:var(--k)"></div></div>' : '') +
    '<span class="s12 sub">' + goalModeText(g) + (g.due ? '・' + monthLabel(g.due) + 'まで' : '') + '</span>' +
    '<button data-goal="edit" style="align-self:flex-start;height:30px;padding:0 12px;border:1px solid var(--border);border-radius:15px;background:var(--card);font-size:12px">目標を直す</button></div>' +
    '<div class="grid2"><button class="btn sm primary" data-goal="plus">足す</button><button class="btn sm ghost" data-goal="minus">取り崩す</button></div>' +
    '<h2 class="h2">記録</h2>' + (g.moves.length ? '<div class="card">' + g.moves.map(m => '<div class="field"><span class="col" style="gap:1px"><span>' + kind[m.kind] + (m.memo && m.kind !== 'monthly' ? '・' + esc(m.memo) : '') + '</span><span class="s11 sub">' + esc(m.createdAt.slice(0, 10)) + (m.by !== 'auto' ? '・' + esc(nm(m.by)) : '') + '</span></span>' +
      '<span class="row" style="gap:8px"><b class="' + (m.amount < 0 ? 'tred' : '') + '">' + (m.amount > 0 ? '+' : '') + yen(m.amount) + '</b><button class="x" aria-label="この記録を消す" data-goalmv="' + esc(m.id) + '">' + ICON.x + '</button></span></div>').join('') + '</div>'
      : '<div class="card pad sub s13" style="text-align:center">まだ記録はありません</div>') +
    '</div>' + tabs('goals') + '</div>';
}
function openGoalEdit(g) {
  S.goalForm = g ? { id: g.id, name: g.name, target: g.target || '', due: g.due, mode: g.mode, monthly: g.monthly || '', source: g.source, dirty: false }
    : { id: '', name: '', target: '', due: '', mode: 'monthly', monthly: '', source: 'out', dirty: false };
  go('goalEdit');
}
function renderGoalEdit() {
  S.screen = 'goalEdit'; enterSub();
  const f = S.goalForm;
  $app.innerHTML = '<div class="screen">' + bar(f.id ? '目標を直す' : '目標を作る', f.id ? 'goalDetail' : 'goals') + '<div class="body">' +
    '<div class="card"><div class="field"><label for="gname" class="s13 sub" style="flex-shrink:0">名前</label><input id="gname" maxlength="30" value="' + esc(f.name) + '" placeholder="例：旅行"></div>' +
    '<div class="field"><label for="gtarget" class="s13 sub" style="flex-shrink:0">目標額</label><input id="gtarget" inputmode="numeric" value="' + esc(f.target) + '" placeholder="空でもOK"></div>' +
    '<div class="field"><label for="gdue" class="s13 sub" style="flex-shrink:0">いつまでに</label><input id="gdue" type="month" value="' + esc(f.due) + '"></div></div>' +
    '<div class="col" style="gap:8px"><span class="s13 b">積み立て方</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
    '<button data-gmode="monthly" class="' + (f.mode === 'monthly' ? 'on' : '') + '">毎月決まった額</button><button data-gmode="surplus" class="' + (f.mode === 'surplus' ? 'on' : '') + '">生活費の余り</button></div></div>' +
    (f.mode === 'monthly' ? '<div class="card"><div class="field"><label for="gmon" class="s13 sub" style="flex-shrink:0">毎月</label><input id="gmon" inputmode="numeric" value="' + esc(f.monthly) + '" placeholder="例：20000"></div></div>' +
      '<div class="col" style="gap:8px"><span class="s13 b">どこから？</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      '<button data-gsrc="in" class="' + (f.source === 'in' ? 'on' : '') + '">30万円の中から</button><button data-gsrc="out" class="' + (f.source === 'out' ? 'on' : '') + '">30万円とは別に</button></div>' +
      '<span class="s11 sub" style="line-height:1.6">「30万円の中から」は、その分を生活費で使える額から先に引きます。毎月1回、自動で記録します。</span></div>'
      : '<span class="s11 sub" style="line-height:1.6">月が終わると、生活費の月の結果に「余りを貯金に入れる」が出ます。そこで目標ごとに振り分けます。</span>') +
    '</div><div class="foot"' + (f.id ? ' style="display:grid;grid-template-columns:1fr 2fr;gap:8px"' : '') + '>' + (f.id ? '<button class="btn sm danger" data-goal="del">削除</button>' : '') +
    '<button class="btn ' + (f.id ? 'sm ' : '') + 'primary" data-goal="save">保存する</button></div>' + tabs('goals') + '</div>';
  const bind = (id, key, num) => { const el = $app.querySelector('#' + id); if (el) el.addEventListener('input', e => { f[key] = num ? e.target.value.replace(/[^\d]/g, '') : e.target.value; f.dirty = true; }); };
  bind('gname', 'name'); bind('gtarget', 'target', true); bind('gdue', 'due'); bind('gmon', 'monthly', true);
}
function goalAmount(sign) {
  const g = S.goals.goals.filter(x => x.id === S.goalId)[0];
  const d = dialog('<div class="b s15">' + (sign > 0 ? '足す' : '取り崩す') + '</div><input id="gamt" inputmode="numeric" placeholder="金額" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<input id="gmemo" maxlength="60" placeholder="メモ（任意）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<button class="btn sm primary" id="ok">保存</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = async () => {
    const n = Number(d.querySelector('#gamt').value.replace(/[^\d]/g, '')) || 0; if (!n) return;
    const memo = d.querySelector('#gmemo').value; closeDialog(); loading('保存しています');
    try { S.goals = await api('goalMove', { goalId: g.id, amount: sign * n, memo }); cacheSet('goals', S.goals); closeDialog(); toast('保存しました'); renderGoalDetail(); } catch (e) { closeDialog(); toast(errMsg(e)); }
  };
}
async function goalClick(ds) {
  if (ds.goalid) { S.goalId = ds.goalid; return go('goalDetail'); }
  if (ds.gmode) { S.goalForm.mode = ds.gmode; S.goalForm.dirty = true; return renderGoalEdit(); }
  if (ds.gsrc) { S.goalForm.source = ds.gsrc; S.goalForm.dirty = true; return renderGoalEdit(); }
  if (ds.goalmv) {
    const d = dialog('<div class="b s15">この記録を消しますか？</div><button class="btn sm" style="background:var(--red);color:#fff" id="yes">消す</button><button class="btn sm ghost" id="no">やめる</button>');
    d.querySelector('#no').onclick = closeDialog;
    d.querySelector('#yes').onclick = async () => { closeDialog(); try { S.goals = await api('goalMoveDelete', { id: ds.goalmv }); cacheSet('goals', S.goals); renderGoalDetail(); } catch (e) { toast(errMsg(e)); } };
    return;
  }
  switch (ds.goal) {
    case 'add': return openGoalEdit(null);
    case 'edit': return openGoalEdit(S.goals.goals.filter(x => x.id === S.goalId)[0]);
    case 'plus': return goalAmount(1);
    case 'minus': return goalAmount(-1);
    case 'save': {
      const f = S.goalForm; if (!f.name.trim()) { toast('名前を入れてください'); return; }
      if (f.mode === 'monthly' && !f.monthly) { toast('毎月の額を入れてください'); return; }
      loading('保存しています');
      try { S.goals = await api('goalSave', { goal: f }); cacheSet('goals', S.goals); closeDialog(); toast('保存しました'); S.goalForm = null; go(f.id ? 'goalDetail' : 'goals'); } catch (e) { closeDialog(); toast(errMsg(e)); }
      return;
    }
    case 'del': {
      const d = dialog('<div class="b s15">この目標を削除しますか？</div><div class="s12 sub">記録も見えなくなります。</div><button class="btn sm" style="background:var(--red);color:#fff" id="yes">削除する</button><button class="btn sm ghost" id="no">やめる</button>');
      d.querySelector('#no').onclick = closeDialog;
      d.querySelector('#yes').onclick = async () => { closeDialog(); try { S.goals = await api('goalDelete', { id: S.goalForm.id }); cacheSet('goals', S.goals); S.goalForm = null; go('goals'); } catch (e) { toast(errMsg(e)); } };
      return;
    }
  }
}

/* ==========================================================
   予定表（TimeTreeの代わり。その日に予定があるかを見る用）
   入力は「予定を書いて追加」だけ。「18時」「18:30」などは時刻として読み取る。
   ========================================================== */
const CAL_WHO = { b: '2人', k: 'こうへい', m: 'まあり' };
const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
function calColor(w) { return w === 'k' ? 'var(--k)' : w === 'm' ? 'var(--m)' : 'var(--both)'; }
function calWho(w) { return w === 'b' ? '2人' : nm(w); }
function calTime(mi) { return mi == null ? '' : Math.floor(mi / 60) + ':' + pad(mi % 60); }
/** 「18時」「18時半」「18:30」「午後6時」を時刻（分）にして、書いた文字からは外す */
function calParse(text) {
  let t = String(text || '').trim(), minute = null;
  const m1 = t.match(/(午前|午後)?\s*(\d{1,2})\s*[:：]\s*(\d{2})/) || t.match(/(午前|午後)?\s*(\d{1,2})\s*時\s*(半|(\d{1,2})\s*分)?/);
  if (m1) {
    let h = Number(m1[2]), mi = 0;
    if (m1[3] === '半') mi = 30; else if (m1[4] != null) mi = Number(m1[4]); else if (m1[3] && /^\d+$/.test(m1[3])) mi = Number(m1[3]);
    if (m1[1] === '午後' && h < 12) h += 12;
    if (h < 24 && mi < 60) { minute = h * 60 + mi; t = (t.slice(0, m1.index) + ' ' + t.slice(m1.index + m1[0].length)).replace(/^[\s〜~から]+|[\s〜~]+$/g, '').replace(/\s+/g, ' ').trim(); }
  }
  return { title: t || String(text || '').trim(), minute };
}
function calOn(e, d) { return e.date <= d && (e.end || e.date) >= d; }
function dstr(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }

async function renderCal() {
  S.screen = 'cal'; enterSub(); lsSet('fb_space', 'cal');
  S.calMonth = S.calMonth || thisMonth();
  S.calDay = S.calDay || today();
  const c = cacheGet('cal_' + S.calMonth);
  if (c && (!S.cal || S.cal.month !== S.calMonth)) S.cal = c;
  if (S.cal && S.cal.month === S.calMonth) drawCal(); else $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('cal') + '</div>';
  calLoad();
}
function calLoad() {
  const mo = S.calMonth;
  return api('cal', { month: mo }).then(d => { if (calPending) return; cacheSet('cal_' + mo, d); if (S.calMonth === mo) { S.cal = d; if (S.screen === 'cal') drawCal(); } })
    .catch(e => { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); });
}
function drawCal() {
  const d = S.cal, p = S.calMonth.split('-').map(Number), y = p[0], m = p[1];
  const first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate();
  const td = today(), sel = S.calDay;
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('<div></div>');
  for (let i = 1; i <= days; i++) {
    const ds = dstr(y, m, i), wd = (first + i - 1) % 7;
    const evs = d.events.filter(e => calOn(e, ds));
    cells.push('<button data-calday="' + ds + '" class="calcell' + (ds === sel ? ' sel' : '') + '">' +
      '<span class="calnum' + (ds === td ? ' today' : '') + '" style="' + (wd === 0 ? 'color:var(--red)' : wd === 6 ? 'color:var(--k)' : '') + '">' + i + '</span>' +
      evs.slice(0, 3).map(e => '<span class="calev" style="background:' + calColor(e.who) + '">' + esc(e.title) + '</span>').join('') +
      (evs.length > 3 ? '<span class="s11 sub" style="font-size:9px">+' + (evs.length - 3) + '</span>' : '') + '</button>');
  }
  const dayEvs = d.events.filter(e => calOn(e, sel));
  const sd = new Date(sel.replace(/-/g, '/'));
  const who = lsGet('fb_calwho') || 'b';
  $app.innerHTML = '<div class="screen"><div class="body" style="gap:10px">' +
    '<div class="between" style="min-height:44px"><button class="icon-btn" data-cal="prev" aria-label="前の月">' + ICON.prev + '</button>' +
    '<h1 style="margin:0;font-size:18px">' + y + '年' + m + '月</h1>' +
    '<span class="row" style="gap:4px">' + (S.calMonth !== thisMonth() || sel !== td ? '<button data-cal="today" style="height:30px;padding:0 10px;border:1px solid var(--border);border-radius:15px;background:var(--card);color:var(--ink);font-size:12px">今日</button>' : '') +
    '<button class="icon-btn" data-cal="next" aria-label="次の月">' + ICON.next + '</button></span></div>' +
    '<div class="card" style="padding:6px 4px"><div class="calgrid">' + WEEK.map((w, i) => '<span class="s11" style="text-align:center;color:' + (i === 0 ? 'var(--red)' : i === 6 ? 'var(--k)' : 'var(--sub)') + '">' + w + '</span>').join('') + cells.join('') + '</div></div>' +
    '<div class="card pad col" style="gap:8px"><span class="b s15">' + (sd.getMonth() + 1) + '月' + sd.getDate() + '日（' + WEEK[sd.getDay()] + '）' + (sel === td ? ' <span class="s12 sub" style="font-weight:400">今日</span>' : '') + '</span>' +
    (dayEvs.length ? dayEvs.map(e => '<button data-calev="' + esc(e.id) + '" class="row" style="gap:10px;border:none;background:none;padding:6px 0;text-align:left;color:var(--ink);width:100%;' + (mvSaving(e.id) ? 'opacity:.55' : '') + '">' +
      '<span style="width:4px;align-self:stretch;border-radius:2px;background:' + calColor(e.who) + '"></span>' +
      '<span class="col" style="gap:1px;flex:1;min-width:0"><span style="font-size:15px">' + esc(e.title) + '</span>' +
      '<span class="s11 sub">' + esc([e.minute == null ? '終日' : calTime(e.minute), calWho(e.who), e.end ? e.end.slice(5).replace('-', '/') + 'まで' : '', mvSaving(e.id) ? '保存中…' : ''].filter(Boolean).join('・')) + '</span></span></button>').join('')
      : '<span class="s13 sub">予定はありません</span>') +
    '<div class="row" style="gap:6px;margin-top:2px"><input id="calNew" maxlength="60" placeholder="予定を書く（例：18時 飲み会）" style="flex:1;min-width:0;height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px;background:var(--card);color:var(--ink)">' +
    '<button class="btn sm primary" data-cal="add" style="width:64px;height:44px">追加</button></div>' +
    '<div class="seg">' + ['b', 'k', 'm'].map(w => '<button data-calwho="' + w + '" class="' + (who === w ? 'on' : '') + '">' + calWho(w) + '</button>').join('') + '</div>' +
    '</div></div>' + tabs('cal') + '</div>';
  const inp = $app.querySelector('#calNew');
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); calAdd(); } });
}
let calPending = 0;
function calSend(name, payload, label) {
  calPending++;
  mvChain = mvChain.then(() => api(name, Object.assign({ month: S.calMonth }, payload))).then(d => {
    calPending--;
    if (!calPending && d.month === S.calMonth) { S.cal = d; cacheSet('cal_' + d.month, d); if (S.screen === 'cal') drawCal(); }
  }, e => {
    calPending--;
    const dd = dialog('<div class="b s15">保存できませんでした</div><div class="s12 sub">' + esc(label) + '<br>' + esc(errMsg(e)) + '</div><button class="btn sm primary" id="retry">もう一度送る</button><button class="btn sm ghost" id="closeD">やめる</button>');
    dd.querySelector('#retry').onclick = () => { closeDialog(); calSend(name, payload, label); };
    dd.querySelector('#closeD').onclick = () => { closeDialog(); calLoad(); };
  });
}
function calAdd() {
  const inp = $app.querySelector('#calNew'); const raw = inp.value.trim(); if (!raw) return;
  const p = calParse(raw), who = lsGet('fb_calwho') || 'b';
  const ev = { title: p.title, minute: p.minute, date: S.calDay, end: '', who, memo: '' };
  S.cal.events.push(Object.assign({ id: mvTmpId(), by: S.me }, ev));
  S.cal.events.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.minute == null ? -1 : a.minute) - (b.minute == null ? -1 : b.minute));
  drawCal();
  calSend('calSave', { event: ev }, '「' + p.title + '」の追加');
}
function calEdit(id) {
  const e = S.cal.events.filter(x => x.id === id)[0]; if (!e || mvSaving(id)) return;
  let who = e.who;
  const d = dialog('<div class="b s15">予定を直す</div>' +
    '<input id="ctitle" maxlength="60" value="' + esc(e.title) + '" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<div class="seg" id="cwho">' + ['b', 'k', 'm'].map(w => '<button data-w="' + w + '" class="' + (who === w ? 'on' : '') + '">' + calWho(w) + '</button>').join('') + '</div>' +
    '<label class="between s13">日付<input id="cdate" type="date" value="' + esc(e.date) + '" style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 8px;font-size:15px"></label>' +
    '<label class="between s13">何日まで（任意）<input id="cend" type="date" value="' + esc(e.end) + '" style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 8px;font-size:15px"></label>' +
    '<label class="between s13">時刻（空なら終日）<input id="ctime" type="time" value="' + (e.minute == null ? '' : pad(Math.floor(e.minute / 60)) + ':' + pad(e.minute % 60)) + '" style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 8px;font-size:15px"></label>' +
    '<input id="cmemo" maxlength="200" value="' + esc(e.memo) + '" placeholder="メモ（任意）" style="height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">' +
    '<span class="s11 sub">入力 ' + esc(nm(e.by)) + '</span>' +
    '<button class="btn sm primary" id="ok">保存</button><button class="btn sm danger" id="rm">削除</button><button class="btn sm ghost" id="no">やめる</button>');
  d.querySelectorAll('#cwho [data-w]').forEach(b => b.onclick = () => { who = b.dataset.w; d.querySelectorAll('#cwho [data-w]').forEach(x => x.classList.toggle('on', x === b)); });
  d.querySelector('#no').onclick = closeDialog;
  d.querySelector('#ok').onclick = () => {
    const title = d.querySelector('#ctitle').value.trim(), date = d.querySelector('#cdate').value; if (!title || !date) return;
    const tv = d.querySelector('#ctime').value, end = d.querySelector('#cend').value;
    const ev = { id, title, date, end: end > date ? end : '', who, memo: d.querySelector('#cmemo').value.trim(), minute: tv ? Number(tv.slice(0, 2)) * 60 + Number(tv.slice(3, 5)) : null };
    closeDialog(); Object.assign(e, ev); drawCal();
    calSend('calSave', { event: ev }, '「' + title + '」の修正');
  };
  d.querySelector('#rm').onclick = () => { closeDialog(); S.cal.events = S.cal.events.filter(x => x.id !== id); drawCal(); calSend('calDelete', { id }, '「' + e.title + '」の削除'); };
}
function calClick(ds) {
  if (ds.calday) { S.calDay = ds.calday; return drawCal(); }
  if (ds.calev) return calEdit(ds.calev);
  if (ds.calwho) { lsSet('fb_calwho', ds.calwho); $app.querySelectorAll('[data-calwho]').forEach(b => b.classList.toggle('on', b.dataset.calwho === ds.calwho)); return; }
  switch (ds.cal) {
    case 'add': return calAdd();
    case 'prev': case 'next': {
      S.calMonth = shiftMonth(S.calMonth, ds.cal === 'prev' ? -1 : 1);
      S.calDay = S.calMonth === thisMonth() ? today() : S.calMonth + '-01';
      return renderCal();
    }
    case 'today': S.calMonth = thisMonth(); S.calDay = today(); return renderCal();
  }
}

/* ---------- 引っ越し：間取り図（見るだけ。画像は表に入れて2人で共有） ---------- */
/** 候補の大きさをスクショから読む（1回1〜2円） */
function candShot() {
  const f = S.candForm; if (!f) return;
  const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*';
  fi.onchange = async () => {
    const file = fi.files && fi.files[0]; if (!file) return;
    loading('大きさを読み取っています');
    try {
      const img = await shrink(file); const r = await api('readSize', { image: img.data, mime: img.mime });
      closeDialog(); f.size = r.w + '×' + r.d; f.dirty = true;
      const el = $app.querySelector('#cdSize'); if (el) el.value = f.size;
      toast('サイズを入れました' + (r.h ? '（高さ ' + r.h + 'cm）' : '') + '。違っていたら直してください');
    } catch (e) { closeDialog(); toast(String(e.message) === 'unreadable' ? '大きさが読み取れませんでした。手で入れてください' : errMsg(e)); }
  };
  fi.click();
}
/** リンクのある候補の大きさを、まとめて取りに行く（1件ずつ。お店によっては1件10秒ほど） */
async function sizeAll() {
  const d0 = S.move || cacheGet('move'); if (!d0) return;
  const list = [];
  d0.items.forEach(i => i.cands.forEach(c => { if (isHttp(c.url) && !c.size && !c.sizeNone && !/^tmp_/.test(c.id)) list.push({ item: i.name, c }); }));
  if (!list.length) { toast('サイズを取りに行く候補はありません（リンクのない候補は手で入れてください）'); return; }
  let stop = false, got = 0, miss = [], stopNow = null;
  const stopP = new Promise(res => { stopNow = res; });
  const slow = {};   // 返事をしなかったお店は、この回では取りに行かない
  const host = u => (String(u).match(/^https?:\/\/([^\/?#:]+)/i) || [])[1] || '';
  const d = dialog('<div class="spin"></div><div class="b s15" id="szT" style="text-align:center">サイズを取っています 0/' + list.length + '</div><div class="s12 sub" style="text-align:center">1件20秒たっても返事がないお店は飛ばします</div><button class="btn sm ghost" id="szStop">途中でやめる</button>');
  d.querySelector('#szStop').onclick = () => { stop = true; stopNow('stop'); };
  for (let k = 0; k < list.length && !stop; k++) {
    const c = list[k].c, label = list[k].item + '（' + (c.shop || 'お店未入力') + '）';
    if (slow[host(c.url)]) { miss.push(label); continue; }
    const r = await Promise.race([api('candSize', { id: c.id }).catch(() => null), new Promise(res => setTimeout(() => res('timeout'), 20000)), stopP]);
    if (r === 'stop') break;
    if (r === 'timeout') { slow[host(c.url)] = true; miss.push(label); }
    else if (r && r.items) { S.move = r; cacheSet('move', r); if (r.sized && r.sized.size) got++; else miss.push(label); }
    else miss.push(label);
    const t = document.getElementById('szT'); if (t) t.textContent = 'サイズを取っています ' + (k + 1) + '/' + list.length;
  }
  if (stop) api('move').then(r => { S.move = r; cacheSet('move', r); if (S.screen === 'move') drawMove(); }).catch(() => {});
  closeDialog();
  const dd = dialog('<div class="b s15">サイズを ' + got + '件 取りました</div>' +
    (miss.length ? '<div class="s12 sub" style="line-height:1.6">取れなかった候補（ニトリなど）は、候補の「直す」から手で入れるか、スクショで読み取ってください：<br>' + miss.slice(0, 12).map(esc).join('<br>') + (miss.length > 12 ? '<br>ほか' + (miss.length - 12) + '件' : '') + '</div>' : '') +
    '<button class="btn sm primary" id="ok">閉じる</button>');
  dd.querySelector('#ok').onclick = closeDialog;
  if (S.screen === 'move') drawMove();
}
function planMeta() { return S.settings && S.settings.move && S.settings.move.plan; }
function planBtn() {
  const p = planMeta();
  return '<button data-act="planOpen" class="card" style="border:none;display:flex;align-items:center;gap:12px;padding:12px 16px;text-align:left;color:var(--ink);width:100%">' +
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--k)" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M3.5 12h7V3.5M10.5 12v8.5M14 12h6.5M14 8.5V12"/></svg>' +
    '<span class="col" style="gap:1px;flex:1"><span class="s15 b">間取り図</span><span class="s11 sub">' + (p ? '押すと大きく見られます' : 'まだ登録していません。写真かスクショを選んで登録') + '</span></span>' +
    '<span class="sub">›</span></button>';
}
function planPick() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    loading('間取り図を保存しています');
    try {
      const img = await shrink(f, 2200);
      const r = await api('planSave', { image: img.data, mime: img.mime });
      S.settings.move.plan = r.plan; cacheSet('settings', S.settings);
      try { lsSet('fb_plan2', JSON.stringify({ ver: r.plan.ver, data: img.data, mime: img.mime })); } catch (e) {}
      closeDialog(); closePlan(); toast('間取り図を登録しました');
      if (S.screen === 'move') drawMove();
      planOpen();
    } catch (e) { closeDialog(); toast(String(e.message) === 'unreadable' ? 'この画像は読み込めませんでした' : errMsg(e)); }
  };
  inp.click();
}
function closePlan() { const v = document.getElementById('planv'); if (v) v.remove(); }
async function planOpen() {
  let p = planMeta();
  if (!p) return planPick();
  if (lsGet('fb_plan')) lsSet('fb_plan', null);   // 前の版の写し（壁の直しが入る前）は消す
  let c = null; try { c = JSON.parse(lsGet('fb_plan2') || 'null'); } catch (e) {}
  // 壁のデータだけ直したとき（geoAt が変わる）も取り直す
  if (!c || c.ver !== p.ver || String(p.geoAt || '') !== String(c.geoAt || '')) {
    loading('間取り図を読み込んでいます');
    try {
      const r = await api('plan');
      closeDialog();
      if (!r.plan) { S.settings.move.plan = null; cacheSet('settings', S.settings); toast('間取り図は消されています'); if (S.screen === 'move') drawMove(); return; }
      c = { ver: r.plan.ver, data: r.data, mime: r.plan.mime, geo: r.geo || null, geoAt: r.plan.geoAt || '' };
      if (r.plan.ver !== p.ver || String(r.plan.geoAt || '') !== String(p.geoAt || '')) { p = r.plan; S.settings.move.plan = p; cacheSet('settings', S.settings); }
      try { lsSet('fb_plan2', JSON.stringify(c)); } catch (e) {}
    } catch (e) { closeDialog(); toast(errMsg(e)); return; }
  }
  planView(c, p);
}
/* 間取り図：見る・ものさし・家具を置く
   座標はすべて画像の元の大きさ（px）で持つ。縮尺 scale は「1px が何mmか」（wmm があれば画像の横幅が何mmか） */
const FURN_PRESET = [['シングルベッド', 97, 195, 45], ['セミダブル', 120, 195, 45], ['ダブルベッド', 140, 195, 45], ['ソファ2人', 160, 85, 80], ['ソファ3人', 200, 90, 80],
  ['ダイニング', 135, 80, 70], ['チェア', 45, 50, 80], ['テレビ台', 150, 40, 45], ['テレビ50型', 112, 25, 70], ['冷蔵庫', 65, 70, 180], ['洗濯機', 60, 65, 100],
  ['デスク', 120, 60, 72], ['本棚', 90, 30, 180], ['ローテーブル', 100, 50, 40]];
const FURN_COLOR = ['#5B93F0', '#F0A060', '#5BBF8A', '#C77DDB', '#E57373', '#4DB6AC'];
function lenText(mm) { return mm >= 1000 ? '約' + (mm / 1000).toFixed(2) + 'm' : '約' + Math.round(mm / 10) + 'cm'; }
/** 「200×90」「W1800×D900×H750mm」「幅120 奥行き60」などから幅と奥行き（cm）を取り出す */
function parseSize(t) {
  t = String(t || '').normalize('NFKC').replace(/[\r\n\t]+/g, ' ');
  const mm = /mm|ミリ/i.test(t) && !/cm|センチ/i.test(t);
  const conv = (w, d, unit) => {
    w = Number(w); d = Number(d);
    if ((unit && /mm|ミリ/i.test(unit)) || (!unit && (mm || w >= 300 || d >= 300))) { w /= 10; d /= 10; }
    w = Math.round(w); d = Math.round(d);
    return w > 0 && d > 0 && w <= 2000 && d <= 2000 ? { w, d } : null;
  };
  const N = '(\\d+(?:\\.\\d+)?)', U = '\\s*(mm|cm|ミリ|センチ)?';
  // 1) 幅・奥行きと書いてある
  let m = t.match(new RegExp('(?:W|幅|横幅|横)\\s*[:：=]?\\s*約?\\s*' + N + U + '[^0-9]{0,12}?(?:D|奥行き?|奥|縦)\\s*[:：=]?\\s*約?\\s*' + N + U, 'i'));
  if (m) return conv(m[1], m[3], m[4] || m[2]);
  // 2) 「180×85×80」のように×でつないである（金額・重さは除く）
  m = t.replace(/[¥￥]\s*[\d,]+|[\d,]+\s*円|[\d.]+\s*kg/gi, ' ').match(new RegExp(N + U + '\\s*[×xX*]\\s*' + N + U));
  if (m) return conv(m[1], m[3], m[4] || m[2]);
  // 3) 数字が2つ以上あれば最初の2つ
  const ns = t.replace(/[¥￥]\s*[\d,]+|[\d,]+\s*円|[\d.]+\s*kg/gi, ' ').match(/\d+(?:\.\d+)?/g) || [];
  return ns.length >= 2 ? conv(ns[0], ns[1]) : null;
}
/* 間取り図を立体で見る：壁（図面ごとの壁のデータがあるとき）を実寸で立ち上げ、家具は高さのある箱で置く。
   座標は今までどおり画像の元の大きさ（px）。three.js は開いたときだけ読み込む */
let threeP = null;
function loadThree() {
  if (window.THREE && THREE.OrbitControls) return Promise.resolve();
  if (threeP) return threeP;
  const add = src => new Promise((ok, ng) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ng(new Error('three')); document.head.appendChild(s); });
  threeP = (window.THREE ? Promise.resolve() : add('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'))
    .then(() => add('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'))
    .catch(e => { threeP = null; throw e; });
  return threeP;
}
// 高さ（cm）：「H750mm」「高さ182cm」「200×90×80」の3つ目
function sizeH(t) {
  t = String(t || '').normalize('NFKC').replace(/[\r\n\t]+/g, ' ');
  const mmAll = /mm|ミリ/i.test(t) && !/cm|センチ/i.test(t), U = '\\s*(mm|cm|ミリ|センチ)?', N = '(\\d+(?:\\.\\d+)?)';
  let v = 0, u = null;
  const m = t.match(new RegExp('(?:H|高さ)\\s*[:：=]?\\s*約?\\s*' + N + U, 'i'));
  if (m) { v = Number(m[1]); u = m[2]; }
  else {
    const k = t.replace(/[¥￥]\s*[\d,]+|[\d,]+\s*円|[\d.]+\s*kg/gi, ' ').match(new RegExp(N + U + '\\s*[×xX*]\\s*' + N + U + '\\s*[×xX*]\\s*' + N + U));
    if (k) { v = Number(k[5]); u = k[6] || k[4] || k[2]; }
  }
  if (!v) return 0;
  if ((u && /mm|ミリ/i.test(u)) || (!u && (mmAll || v >= 400))) v /= 10;
  v = Math.round(v);
  return v > 0 && v <= 400 ? v : 0;
}
const FURN_H = [[/ローテーブル|センターテーブル|こたつ/, 40], [/ベッド|マットレス|ふとん|布団/, 45], [/ソファ/, 80], [/チェア|椅子|いす|スツール/, 80],
  [/テレビ台|tv台|テレビボード/i, 45], [/テレビ|tv/i, 70], [/冷蔵庫/, 180], [/洗濯機|ドラム/, 100], [/レンジ台|食器棚|キッチンボード|ラック|本棚|書棚|棚/, 180],
  [/チェスト|タンス|箪笥|収納/, 100], [/デスク|机/, 72], [/ダイニング|テーブル/, 70], [/電子レンジ|オーブン/, 35], [/炊飯/, 25], [/掃除機/, 110]];
function defH(name) { name = String(name || ''); for (const q of FURN_H) if (q[0].test(name)) return q[1]; return 70; }

function planView(c, p) {
  closePlan();
  const v = document.createElement('div'); v.id = 'planv';
  v.style.cssText = 'position:fixed;inset:0;z-index:25;background:var(--bg);display:flex;flex-direction:column';
  const tb = 'height:36px;padding:0 12px;border:1px solid var(--border);border-radius:18px;background:var(--card);color:var(--ink);font-size:13px;flex-shrink:0';
  const geo = c.geo && String(c.geo.ver) === String(p.ver) ? c.geo : null;
  v.innerHTML = '<div class="between" style="padding:calc(8px + env(safe-area-inset-top)) 12px 6px;gap:8px">' +
    '<button id="pvClose" style="' + tb + '">閉じる</button>' +
    '<span id="pvHint" class="s11 sub" style="flex:1;text-align:center;line-height:1.4"></span>' +
    '<button id="pvMenu" style="' + tb + '">差し替え</button></div>' +
    '<div id="pvViews" style="display:flex;gap:6px;padding:0 12px 8px;overflow-x:auto;border-bottom:1px solid var(--line)">' +
    '<button data-vw="orbit" style="' + tb + '">立体</button><button data-vw="top" style="' + tb + '">真上</button><button data-vw="walk" style="' + tb + '">中に立つ</button>' +
    (geo ? '<button id="pvLow" style="' + tb + '">壁を低く</button>' + (geo.floors ? '<button id="pvFloor" style="' + tb + '">' + esc(geo.floors[0][0]) + '</button>' : '') : '') + '</div>' +
    '<div id="pvStage" style="flex:1;position:relative;overflow:hidden;background:#cfd6dd;touch-action:none"><div id="pvLoad" class="sub" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;line-height:1.7">立体を準備しています…</div></div>' +
    '<div id="pvSel" style="display:none;padding:8px 12px;gap:8px;border-top:1px solid var(--line);background:var(--card)"></div>' +
    '<div style="display:flex;gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:var(--card)">' +
    '<button id="pvMeasure" style="' + tb + ';flex:1">ものさし</button>' +
    '<button id="pvFurn" style="' + tb + ';flex:1;background:var(--k);border-color:var(--k);color:#fff;font-weight:700">家具を置く</button>' +
    '<button id="pvList" style="' + tb + ';flex:1">一覧</button></div>';
  document.body.appendChild(v); enterSub();
  const stage = v.querySelector('#pvStage'), hint = v.querySelector('#pvHint'), selBar = v.querySelector('#pvSel');
  const st = { mode: 'view', view: 'orbit', pts: [], sel: null, L: null, low: false, floor: 0, saveT: 0, drag: null };
  const fresh = l => (l && l.ver === p.ver) ? l : { ver: p.ver, scale: 0, wmm: 0, furniture: l ? (l.furniture || []).map(f => Object.assign({}, f, { x: -1, y: -1 })) : [] };
  try { st.L = fresh(JSON.parse(lsGet('fb_layout') || 'null')); } catch (e) { st.L = fresh(null); }
  const img = new Image();
  let IW = 0, IH = 0, T = null, renderer, scene, cam, controls, ray, floorPlane, wallGroup, ceilGroup, furnGroup, rulerGroup, walk = { yaw: 0, pitch: -0.12 };
  const mmpx = () => st.L.wmm && IW ? st.L.wmm / IW : (st.L.scale || 0);
  // 縮尺がまだない図面は、横幅を仮に8mとして見せる（家具とものさしは縮尺を決めてから）
  const M = () => (mmpx() || 8000 / (IW || 1000)) / 1000;
  const setHint = () => {
    hint.textContent = st.mode === 'measure' ? '測りたい2点を順に押す（点は動かせます）' : st.mode === 'calib' ? '長さの分かっている壁の両はしを順に押す'
      : st.view === 'walk' ? '指でなぞって見回す・床を軽く押すとそこへ歩く' : st.view === 'top' ? '2本指で拡大・家具は押したまま動かす' : '1本指で回す・2本指で拡大・家具は押したまま動かす';
  };
  function save() {
    try { lsSet('fb_layout', JSON.stringify(st.L)); } catch (e) {}
    clearTimeout(st.saveT);
    st.saveT = setTimeout(() => { api('planLayoutSave', { layout: st.L }).catch(e => toast('配置を保存できませんでした（' + errMsg(e) + '）')); }, 700);
  }
  const bounds = () => geo && geo.bounds ? geo.bounds : [0, 0, IW, IH];
  const center = () => geo && geo.center ? geo.center : [IW / 2, IH / 2];
  const wallH = () => geo && geo.floors ? geo.floors[st.floor][1] : 2.4;

  function buildWalls() {
    if (!geo) return;
    if (wallGroup) scene.remove(wallGroup);
    wallGroup = new T.Group();
    const m = M(), H = st.low ? 1.0 : wallH();
    const mat = new T.MeshLambertMaterial({ color: 0xf3f1ec }), matC = new T.MeshLambertMaterial({ color: 0xd7d1c4 }), matP = new T.MeshLambertMaterial({ color: 0xd9c4a0 });
    const seg = (x1, y1, x2, y2, t, a, b, mt) => {
      if (b <= a) return;
      const len = Math.hypot(x2 - x1, y2 - y1) * m, th = t * m;
      const g = new T.Mesh(new T.BoxGeometry(len + th, b - a, th), mt);
      g.position.set((x1 + x2) / 2 * m, (a + b) / 2, (y1 + y2) / 2 * m); g.rotation.y = -Math.atan2(y2 - y1, x2 - x1);
      wallGroup.add(g);
    };
    (geo.walls || []).forEach(w => {
      const [x1, y1, x2, y2, t, k] = w;
      if (k === 'w') seg(x1, y1, x2, y2, t, 0, H, mat);
      else if (k === 'd' || k === 's') seg(x1, y1, x2, y2, t, Math.min(2.0, H), H, mat);
      else if (k === 'n') { seg(x1, y1, x2, y2, t, 0, Math.min(0.9, H), mat); seg(x1, y1, x2, y2, t, Math.min(2.0, H), H, mat); }
      else if (k === 'c') seg(x1, y1, x2, y2, t, 0, 1.0, matC);
      else if (k === 'p') seg(x1, y1, x2, y2, t, 0, Math.min(w[6] || 2.4, H), matP);   // 開けてある引き戸（端に重ねてある戸）
    });
    (geo.blocks || []).forEach(([x1, y1, x2, y2, h, col]) => {
      const hh = h < 0 ? H : Math.min(h, H);
      const g = new T.Mesh(new T.BoxGeometry((x2 - x1) * m, hh, (y2 - y1) * m), new T.MeshLambertMaterial({ color: col }));
      g.position.set((x1 + x2) / 2 * m, hh / 2, (y1 + y2) / 2 * m); wallGroup.add(g);
    });
    if (!st.low) {
      const glass = new T.MeshLambertMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.25 });
      (geo.walls || []).filter(w => w[5] === 'n' || w[5] === 's').forEach(([x1, y1, x2, y2, t, k]) => seg(x1, y1, x2, y2, 3, k === 'n' ? 0.9 : 0, 2.0, glass));
      // 窓の黒い枠（上下・両はし・真ん中）
      const frame = new T.MeshLambertMaterial({ color: 0x232427 }), fw = 0.05 / m;
      (geo.walls || []).filter(w => w[5] === 'n' || w[5] === 's').forEach(([x1, y1, x2, y2, t, k]) => {
        const a = k === 'n' ? 0.9 : 0, L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
        seg(x1, y1, x2, y2, 6, a, a + 0.05, frame); seg(x1, y1, x2, y2, 6, 1.95, 2.0, frame);
        [fw / 2, L / 2, L - fw / 2].forEach(d => { const cx = x1 + ux * d, cy = y1 + uy * d; seg(cx - ux * fw / 2, cy - uy * fw / 2, cx + ux * fw / 2, cy + uy * fw / 2, 6, a, 2.0, frame); });
      });
      // 木目の扉（開けた位置で立てる：[ちょうつがいのx,y, 戸先のx,y, 高さ]）
      const doorMat = new T.MeshLambertMaterial({ map: woodTex(true) }), metal = new T.MeshLambertMaterial({ color: 0xb8bcc2 });
      (geo.doors || []).forEach(([hx, hy, ex, ey, hh]) => {
        seg(hx, hy, ex, ey, 0.035 / m, 0, Math.min(hh || 2.0, H), doorMat);
        const L = Math.hypot(ex - hx, ey - hy);
        if (L * m < 0.4) return;
        const k = (L - 0.08 / m) / L, hd = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.14), metal);
        hd.position.set((hx + (ex - hx) * k) * m, 1.0, (hy + (ey - hy) * k) * m); hd.rotation.y = -Math.atan2(ey - hy, ex - hx); wallGroup.add(hd);
      });
      // 収納の中：上の棚とハンガーパイプ
      (geo.closets || []).forEach(([x1, y1, x2, y2]) => {
        const w = (x2 - x1) * m, d = (y2 - y1) * m, along = w >= d, cx = (x1 + x2) / 2 * m, cz = (y1 + y2) / 2 * m;
        const sh = new T.Mesh(new T.BoxGeometry(w, 0.02, d), new T.MeshLambertMaterial({ color: 0xf2f2f0 })); sh.position.set(cx, 1.85, cz); wallGroup.add(sh);
        const p = new T.Mesh(new T.CylinderGeometry(0.013, 0.013, along ? w : d, 8), metal); p.rotation[along ? 'z' : 'x'] = Math.PI / 2; p.position.set(cx, 1.72, cz); wallGroup.add(p);
      });
      // カーテンボックス・エアコンなどの箱：[x1,y1,x2,y2, 下の高さ, 上の高さ, 色]
      (geo.boxes || []).forEach(([x1, y1, x2, y2, a, b, col]) => {
        const g = new T.Mesh(new T.BoxGeometry((x2 - x1) * m, b - a, (y2 - y1) * m), new T.MeshLambertMaterial({ color: col }));
        g.position.set((x1 + x2) / 2 * m, (a + b) / 2, (y1 + y2) / 2 * m); wallGroup.add(g);
      });
    }
    scene.add(wallGroup);
    // 天井と照明（中に立つときだけ見せる）
    if (ceilGroup) scene.remove(ceilGroup);
    ceilGroup = new T.Group();
    const bd = bounds(), H0 = wallH();
    const ceil = new T.Mesh(new T.PlaneGeometry((bd[2] - bd[0]) * m, (bd[3] - bd[1]) * m), new T.MeshBasicMaterial({ color: 0xe9e8e4, side: T.DoubleSide }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set((bd[0] + bd[2]) / 2 * m, H0, (bd[1] + bd[3]) / 2 * m); ceilGroup.add(ceil);
    (geo.lights || []).forEach(([x, y]) => {
      const l = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.07, 24), new T.MeshBasicMaterial({ color: 0xfff3d6 })); l.position.set(x * m, H0 - 0.035, y * m); ceilGroup.add(l);
    });
    scene.add(ceilGroup); showCeil();
  }
  function showCeil() { if (ceilGroup) ceilGroup.visible = st.view === 'walk' && !st.low; }
  // 木目（dark=扉の濃い木目、そうでなければ床の明るい木目）
  const woodC = {};
  function woodCanvas(dark) {
    if (woodC[dark]) return woodC[dark];
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const g = cv.getContext('2d');
    g.fillStyle = dark ? '#a07c58' : '#dccfba'; g.fillRect(0, 0, 256, 512);
    let seed = dark ? 7 : 3; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 80; i++) {
      g.strokeStyle = 'rgba(' + (dark ? '70,45,25' : '150,125,95') + ',' + (0.06 + rnd() * 0.12) + ')'; g.lineWidth = 1 + rnd() * 2;
      const x = rnd() * 256; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y / 70 + i) * 4, y); g.stroke();
    }
    return (woodC[dark] = cv);
  }
  function woodTex(dark) { const t = new T.CanvasTexture(woodCanvas(dark)); return t; }
  // 床：図面の上に明るい木目のフローリングを敷き、図面の線だけ薄く残す（水まわり・玄関は図面のまま）
  function floorCanvas() {
    if (!geo || !geo.wood) return img;
    const cv = document.createElement('canvas'); cv.width = IW; cv.height = IH; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const ln = document.createElement('canvas'); ln.width = IW; ln.height = IH; const lg = ln.getContext('2d'); lg.drawImage(img, 0, 0);
    const d = lg.getImageData(0, 0, IW, IH), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const v = a[i] + a[i + 1] + a[i + 2]; if (v < 330) { a[i] = a[i + 1] = a[i + 2] = 40; a[i + 3] = 255; } else a[i + 3] = 0; }
    lg.putImageData(d, 0, 0);
    // 板：幅15cm・長さ90cm、継ぎ目をずらす
    const pw = Math.max(4, Math.round(150 / mmpx())), pl = Math.round(900 / mmpx()), pc = document.createElement('canvas');
    pc.width = pw * 8; pc.height = pl * 2; const pg = pc.getContext('2d'), wc = woodCanvas(false);
    for (let c = 0; c < 8; c++) for (let r = -1; r < 3; r++) {
      const y = r * pl + ((c * 37) % 8) / 8 * pl, x = c * pw;
      pg.drawImage(wc, (c * 29) % 200, (c * 53) % 300, 40, 160, x, y, pw, pl);
      pg.fillStyle = 'rgba(255,255,255,' + ((c * 13) % 5) * 0.025 + ')'; pg.fillRect(x, y, pw, pl);
      pg.fillStyle = 'rgba(120,100,80,.35)'; pg.fillRect(x, y, pw, 1); pg.fillRect(x, y, 1, pl);
    }
    const pat = g.createPattern(pc, 'repeat');
    g.save(); g.beginPath();
    geo.wood.rects.forEach(([x1, y1, x2, y2]) => g.rect(x1, y1, x2 - x1, y2 - y1));
    (geo.wood.except || []).forEach(([x1, y1, x2, y2]) => g.rect(x1, y1, x2 - x1, y2 - y1));
    g.clip('evenodd'); g.fillStyle = pat; g.fillRect(0, 0, IW, IH);
    g.globalAlpha = 0.4; g.drawImage(ln, 0, 0); g.restore();
    return cv;
  }
  function label(lines, bg, fg, w) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = lines.length > 1 ? 96 : 80;
    const cx = cv.getContext('2d'); cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = fg; cx.textAlign = 'center';
    if (lines.length > 1) { cx.font = 'bold 34px sans-serif'; cx.fillText(lines[0], 128, 42); cx.font = '26px sans-serif'; cx.fillText(lines[1], 128, 80); }
    else { cx.font = 'bold 44px sans-serif'; cx.fillText(lines[0], 128, 56); }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false }));
    sp.scale.set(w, w * cv.height / 256, 1); sp.renderOrder = 9; return sp;
  }
  function drawFurn() {
    if (!scene) return;
    if (furnGroup) scene.remove(furnGroup);
    furnGroup = new T.Group();
    const m = M();
    if (mmpx()) st.L.furniture.forEach(f => {
      if (f.x < 0) { const q = viewCenter(); f.x = q.x; f.y = q.y; }
      if (!f.h) f.h = defH(f.name);
      const k = 10 / mmpx() * m;   // cm → 3Dの長さ
      const w = (f.rot ? f.d : f.w) * k, d = (f.rot ? f.w : f.d) * k, h = f.h / 100, on = st.sel === f.id;
      const g = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: new T.Color(FURN_COLOR[f.c % FURN_COLOR.length]), transparent: true, opacity: on ? 0.95 : 0.82 }));
      g.position.set(f.x * m, h / 2, f.y * m); g.userData.fid = f.id;
      g.add(new T.LineSegments(new T.EdgesGeometry(g.geometry), new T.LineBasicMaterial({ color: on ? 0x111111 : 0x555555 })));
      const sp = label([f.name.slice(0, 7), f.w + '×' + f.d + '×' + f.h], on ? 'rgba(255,240,170,.95)' : 'rgba(255,255,255,.85)', '#1d1f24', 0.55);
      sp.position.set(0, h / 2 + 0.2, 0); g.add(sp);
      furnGroup.add(g);
    });
    scene.add(furnGroup);
    drawSel();
  }
  function drawRuler() {
    if (!scene) return;
    if (rulerGroup) scene.remove(rulerGroup);
    rulerGroup = new T.Group();
    const m = M(), col = st.mode === 'calib' ? 0xe57373 : 0x2f6fd6;
    st.pts.forEach((q, i) => { const s = new T.Mesh(new T.SphereGeometry(0.07), new T.MeshBasicMaterial({ color: col })); s.position.set(q.x * m, 0.04, q.y * m); s.userData.pt = i; rulerGroup.add(s); });
    if (st.pts.length === 2) {
      const [a, b] = st.pts;
      rulerGroup.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(a.x * m, 0.04, a.y * m), new T.Vector3(b.x * m, 0.04, b.y * m)]), new T.LineBasicMaterial({ color: col })));
      if (st.mode === 'measure' && mmpx()) {
        const sp = label([lenText(Math.hypot(b.x - a.x, b.y - a.y) * mmpx())], '#2f6fd6', '#fff', 0.6);
        sp.position.set((a.x + b.x) / 2 * m, 0.3, (a.y + b.y) / 2 * m); rulerGroup.add(sp);
      }
    }
    scene.add(rulerGroup);
  }
  function viewCenter() {
    const q = new T.Vector3(), b = bounds();
    ray.setFromCamera(new T.Vector2(0, 0), cam);
    if (!ray.ray.intersectPlane(floorPlane, q)) return { x: center()[0], y: center()[1] };
    return { x: Math.min(Math.max(q.x / M(), b[0] + 30), b[2] - 30), y: Math.min(Math.max(q.z / M(), b[1] + 30), b[3] - 30) };
  }
  function setView(vw) {
    st.view = vw;
    v.querySelectorAll('[data-vw]').forEach(b => { const on = b.dataset.vw === vw; b.style.borderColor = on ? 'var(--k)' : ''; b.style.fontWeight = on ? '700' : ''; });
    if (!controls) return setHint();
    const m = M(), [cx, cy] = center(), span = Math.max(IW, IH) * m;
    controls.enabled = vw !== 'walk';
    if (vw === 'orbit') { cam.position.set(cx * m - span * 0.18, span * 0.8, cy * m + span * 0.72); controls.target.set(cx * m, 0, cy * m); controls.enableRotate = true; }
    if (vw === 'top') { cam.position.set(cx * m, span * 1.05, cy * m + 0.001); controls.target.set(cx * m, 0, cy * m); controls.enableRotate = false; }
    if (vw === 'walk') {
      const b = bounds(), w0 = geo && geo.walkFrom ? geo.walkFrom : [cx, (cy + b[3]) / 2];
      cam.position.set(w0[0] * m, 1.6, w0[1] * m); walk = { yaw: 0, pitch: -0.12 }; aimWalk();
    }
    if (vw !== 'walk') controls.update();
    showCeil(); setHint();
  }
  function aimWalk() { const q = cam.position; cam.lookAt(q.x - Math.sin(walk.yaw) * Math.cos(walk.pitch), q.y + Math.sin(walk.pitch), q.z - Math.cos(walk.yaw) * Math.cos(walk.pitch)); }
  function walkTo(cx, cy) {
    const q = floorAt(cx, cy); if (!q) return;
    const b = bounds(), m = M(), tx = Math.max(b[0], Math.min(b[2], q.x)) * m, tz = Math.max(b[1], Math.min(b[3], q.y)) * m;
    const sx = cam.position.x, sz = cam.position.z, t0 = performance.now();
    (function anim(t) { const k = Math.min(1, (t - t0) / 600); cam.position.x = sx + (tx - sx) * k; cam.position.z = sz + (tz - sz) * k; aimWalk(); if (k < 1 && st.view === 'walk') requestAnimationFrame(anim); })(t0);
  }
  function hitAt(cx, cy, objs) {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1), cam);
    return objs ? ray.intersectObjects(objs, true) : null;
  }
  function floorAt(cx, cy) { hitAt(cx, cy); const q = new T.Vector3(); return ray.ray.intersectPlane(floorPlane, q) ? { x: q.x / M(), y: q.z / M() } : null; }
  const snap = (a, b) => { const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), t = Math.tan(10 * Math.PI / 180); if (dy <= dx * t) b.y = a.y; else if (dx <= dy * t) b.x = a.x; return b; };
  function init() {
    T = window.THREE;
    renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    stage.appendChild(renderer.domElement); renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
    scene = new T.Scene(); scene.background = new T.Color(0xcfd6dd);
    cam = new T.PerspectiveCamera(50, 1, 0.05, 200);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 0.85));
    const dl = new T.DirectionalLight(0xffffff, 0.55); dl.position.set(-3, 8, 4); scene.add(dl);
    const tex = new T.Texture(floorCanvas()); tex.needsUpdate = true; tex.anisotropy = 4;
    const m = M(), floor = new T.Mesh(new T.PlaneGeometry(IW * m, IH * m), new T.MeshBasicMaterial({ map: tex }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(IW * m / 2, 0, IH * m / 2); scene.add(floor);
    floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0); ray = new T.Raycaster();
    controls = new T.OrbitControls(cam, renderer.domElement);
    controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2 - 0.05; controls.minDistance = 1; controls.maxDistance = Math.max(IW, IH) * m * 2.5;
    setView(st.view); buildWalls(); drawFurn(); drawRuler();
    const ld = v.querySelector('#pvLoad'); if (ld) ld.remove();
    const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    const ro = new ResizeObserver(resize); ro.observe(stage); resize();
    bindPointer();
    (function loop() {
      if (!v.isConnected) { ro.disconnect(); renderer.dispose(); unbind(); return; }
      requestAnimationFrame(loop);
      if (st.view !== 'walk') controls.update();
      renderer.render(scene, cam);
    })();
    v.__sim = { st, get cam() { return cam; }, M, get renderer() { return renderer; } };
  }
  // 指・マウス：家具を押したまま動かす、ものさしの点を置く・動かす、中に立つときは見回す
  let unbind = () => {};
  function bindPointer() {
    const el = renderer.domElement;
    let drag = null, ptDrag = null, down = null, look = null, n = 0;
    el.addEventListener('pointerdown', e => {
      n++;
      down = { x: e.clientX, y: e.clientY, moved: false };
      if (n > 1) { if (drag || ptDrag != null) { drag = null; ptDrag = null; controls.enabled = st.view !== 'walk'; } return; }
      if (st.view === 'walk') { look = { x: e.clientX, y: e.clientY, yaw: walk.yaw, pitch: walk.pitch }; return; }
      if (st.mode !== 'view' && rulerGroup) {
        const h = hitAt(e.clientX, e.clientY, rulerGroup.children.filter(o => o.userData.pt != null));
        if (h.length) { ptDrag = h[0].object.userData.pt; controls.enabled = false; e.stopImmediatePropagation(); return; }
      }
      if (st.mode === 'view' && furnGroup) {
        const h = hitAt(e.clientX, e.clientY, furnGroup.children.filter(o => o.userData.fid));
        if (h.length) {
          let o = h[0].object; while (o && !o.userData.fid) o = o.parent;
          const f = o && st.L.furniture.filter(x => x.id === o.userData.fid)[0], q = floorAt(e.clientX, e.clientY);
          if (f && q) { drag = { f, dx: f.x - q.x, dy: f.y - q.y }; controls.enabled = false; e.stopImmediatePropagation(); }
        }
      }
    }, true);
    const move = e => {
      if (!down) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (look) { walk.yaw = look.yaw + (e.clientX - look.x) * 0.006; walk.pitch = Math.max(-1.2, Math.min(1.2, look.pitch + (e.clientY - look.y) * 0.004)); aimWalk(); return; }
      if (ptDrag != null) { let q = floorAt(e.clientX, e.clientY); if (q) { const o = st.pts[1 - ptDrag]; if (o) q = snap(o, q); st.pts[ptDrag] = q; drawRuler(); } return; }
      if (drag && down.moved) { const q = floorAt(e.clientX, e.clientY); if (q) { drag.f.x = q.x + drag.dx; drag.f.y = q.y + drag.dy; st.sel = drag.f.id; drawFurn(); } }
    };
    const up = e => {
      n = Math.max(0, n - 1);
      if (!down) return;
      const moved = down.moved; down = null;
      if (look) { look = null; if (!moved) walkTo(e.clientX, e.clientY); return; }
      if (ptDrag != null) { ptDrag = null; controls.enabled = true; return; }
      if (drag) { const f = drag.f; drag = null; controls.enabled = true; st.sel = f.id; drawFurn(); if (moved) save(); return; }
      if (moved || n) return;
      if (st.mode !== 'view') return tapAt(e.clientX, e.clientY);
      if (st.sel) { st.sel = null; drawFurn(); }
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    unbind = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }
  function tapAt(cx, cy) {
    const q = floorAt(cx, cy); if (!q) return;
    if (st.pts.length >= 2) st.pts = [];
    st.pts.push(st.pts.length === 1 ? snap(st.pts[0], q) : q); drawRuler();
    if (st.mode === 'calib' && st.pts.length === 2) {
      const px = Math.hypot(st.pts[1].x - st.pts[0].x, st.pts[1].y - st.pts[0].y);
      if (px < 5) { st.pts = []; drawRuler(); return; }
      const d = dialog('<div class="b s15">この線の実際の長さ</div><div class="s12 sub" style="line-height:1.6">図面に書いてある寸法（例：6,150）を入れてください</div>' +
        '<div class="row" style="gap:8px;align-items:center"><input id="cmm" inputmode="numeric" placeholder="例：6150" style="flex:1;height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px">mm</div>' +
        '<button class="btn sm primary" id="ok">縮尺を決める</button><button class="btn sm ghost" id="no">やめる</button>');
      d.querySelector('#no').onclick = () => { closeDialog(); st.pts = []; drawRuler(); };
      d.querySelector('#ok').onclick = () => {
        const mm = Number(d.querySelector('#cmm').value.replace(/[^\d.]/g, '')); if (!(mm > 0)) return;
        closeDialog(); st.L.wmm = mm / px * IW; st.L.scale = 0; st.L.ver = p.ver; save();
        toast('縮尺を決めました。ものさしと家具が使えます');
        planView(c, p);   // 縮尺に合わせて立体を作り直す
      };
    }
  }
  // 選んだ家具：回転・直す・複製・消す と、8方向の矢印（押すと5cm、押し続けると続けて動く）
  const cur = () => st.L.furniture.filter(x => x.id === st.sel)[0];
  function drawSel() {
    const f = cur();
    if (!f) { selBar.style.display = 'none'; selBar.dataset.selid = ''; return; }
    const nm = '<b>' + esc(f.name) + '</b><br>' + f.w + '×' + f.d + '×' + (f.h || defH(f.name)) + 'cm';
    if (selBar.dataset.selid === f.id && selBar.style.display === 'flex') { const e = selBar.querySelector('#pfName'); if (e) e.innerHTML = nm; return; }
    selBar.dataset.selid = f.id; selBar.style.display = 'flex';
    const pb = 'width:36px;height:36px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--ink);font-size:15px;padding:0;touch-action:none;user-select:none;-webkit-user-select:none';
    const dirs = [[-1, -1, '↖'], [0, -1, '↑'], [1, -1, '↗'], [-1, 0, '←'], null, [1, 0, '→'], [-1, 1, '↙'], [0, 1, '↓'], [1, 1, '↘']];
    selBar.innerHTML = '<div class="col" style="flex:1;gap:8px;min-width:0">' +
      '<span id="pfName" class="s13" style="overflow:hidden;line-height:1.4">' + nm + '</span>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap"><button data-pf="rot" style="' + tb + '">回転</button><button data-pf="edit" style="' + tb + '">直す</button><button data-pf="copy" style="' + tb + '">複製</button><button data-pf="del" style="' + tb + ';color:var(--red)">消す</button></div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,36px);gap:3px;flex-shrink:0" aria-label="少しずつ動かす">' +
      dirs.map(d => d ? '<button data-mv="' + d[0] + ',' + d[1] + '" aria-label="動かす" style="' + pb + '">' + d[2] + '</button>' : '<span class="s11 sub" style="display:flex;align-items:center;justify-content:center;font-size:9px">5cm</span>').join('') + '</div>';
  }
  selBar.addEventListener('click', e => {
    const b = e.target.closest('[data-pf]'); if (!b) return;
    const f = cur(); if (!f) return;
    if (b.dataset.pf === 'rot') { f.rot = f.rot ? 0 : 90; drawFurn(); save(); }
    if (b.dataset.pf === 'del') { st.L.furniture = st.L.furniture.filter(x => x !== f); st.sel = null; drawFurn(); save(); }
    if (b.dataset.pf === 'copy') { const k = 200 / mmpx(); const nf = Object.assign({}, f, { id: 'f' + Date.now().toString(36), x: f.x + k, y: f.y + k, c: st.L.furniture.length }); st.L.furniture.push(nf); st.sel = nf.id; drawFurn(); save(); }
    if (b.dataset.pf === 'edit') { selBar.dataset.selid = ''; furnDialog(f); }
  });
  let rep = null;
  const stepMove = (dx, dy) => {
    const f = cur(); if (!f || !mmpx()) return;
    // 「上」は画面の上（立体で回しているときも、見ている向きに合わせて動かす）
    let ax = dx, ay = dy;
    if (st.view === 'orbit' && controls) { const a = controls.getAzimuthalAngle(); ax = dx * Math.cos(a) + dy * Math.sin(a); ay = -dx * Math.sin(a) + dy * Math.cos(a); }
    const px = 50 / mmpx(); f.x += ax * px; f.y += ay * px; drawFurn();
  };
  const stopRep = () => { if (rep) { clearTimeout(rep.t); clearInterval(rep.i); rep = null; save(); } };
  selBar.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-mv]'); if (!b) return;
    e.preventDefault(); const q = b.dataset.mv.split(',').map(Number);
    stopRep(); stepMove(q[0], q[1]);
    rep = { t: setTimeout(() => { rep.i = setInterval(() => stepMove(q[0], q[1]), 70); }, 350), i: 0 };
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(nm => selBar.addEventListener(nm, stopRep));
  function addFurn(name, w, d, h) {
    const nf = { id: 'f' + Date.now().toString(36), name: String(name).slice(0, 20), w, d, h: h || defH(name), x: -1, y: -1, rot: 0, c: st.L.furniture.length };
    st.L.furniture.push(nf); st.sel = nf.id; setMode('view'); drawFurn(); save();
  }
  function furnDialog(f, pre) {
    const isNew = !f, cu = f || pre;
    const inp = 'height:44px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:15px;background:var(--card);color:var(--ink)';
    const szTxt = cu && cu.w ? cu.w + '×' + cu.d + '×' + (cu.h || defH(cu.name)) : '';
    const d = dialog('<div class="b s15">' + (isNew ? '家具・家電を置く' : '家具・家電を直す') + '</div>' +
      (isNew ? '<button class="btn sm primary" id="fitem">引っ越しの品目から選ぶ</button>' +
        '<button class="btn sm outline" id="fshot">' + ICON.photo + ' スクショから大きさを読み取る</button>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px">' + FURN_PRESET.map((q, i) => '<button data-pre="' + i + '" style="height:30px;padding:0 10px;border:1px solid var(--border);border-radius:15px;background:var(--card);color:var(--ink);font-size:12px">' + q[0] + '</button>').join('') + '</div>' : '') +
      '<input id="fnm" maxlength="20" value="' + esc(cu ? cu.name : '') + '" placeholder="名前（例：ソファ）" style="' + inp + '">' +
      '<input id="fsz" value="' + szTxt + '" placeholder="幅×奥行き×高さ（例：200×90×80）" style="' + inp + '">' +
      '<span class="s11 sub" style="line-height:1.5;margin-top:-4px">cmで入れます。商品ページの「W1800×D900×H750mm」のような文字を貼り付けてもOK。高さがなければ名前から決めます</span>' +
      '<button class="btn sm primary" id="ok">' + (isNew ? '置く' : '保存') + '</button><button class="btn sm ghost" id="no">やめる</button>');
    const fix = () => { const el = d.querySelector('#fsz'), z = parseSize(el.value); if (z) { const h = sizeH(el.value); el.value = z.w + '×' + z.d + (h ? '×' + h : ''); } };
    d.querySelector('#fsz').addEventListener('change', fix);
    d.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const q = FURN_PRESET[Number(b.dataset.pre)]; d.querySelector('#fnm').value = q[0]; d.querySelector('#fsz').value = q[1] + '×' + q[2] + '×' + (q[3] || defH(q[0])); });
    if (isNew) d.querySelector('#fitem').onclick = () => {
      const mv = S.move || cacheGet('move');
      const rows = [];
      (mv ? mv.items : []).forEach(i => i.cands.forEach(cd => { if (cd.size) rows.push({ i, c: cd }); }));
      if (!rows.length) { toast('サイズの入った候補がまだありません。引っ越しの設定の「サイズをまとめて取る」か、候補の「直す」で入れてください'); return; }
      const pk = dialog('<div class="b s15">どれを置きますか？</div><div class="col" style="gap:6px;max-height:55vh;overflow-y:auto">' +
        rows.map((r, k) => '<button data-pk="' + k + '" style="text-align:left;border:1px solid var(--border);border-radius:12px;background:var(--card);color:var(--ink);padding:8px 12px;display:flex;flex-direction:column;gap:2px">' +
          '<span class="b s13">' + esc(r.i.name) + (r.i.chosen === r.c.id ? ' <span style="font-size:10px;color:#fff;background:var(--k);border-radius:6px;padding:1px 5px">これにした</span>' : '') + '</span>' +
          '<span class="s11 sub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc((r.c.shop ? r.c.shop + '・' : '') + (r.c.name || '')) + '</span>' +
          '<span class="s12">' + r.c.size.w + '×' + r.c.size.d + 'cm</span></button>').join('') + '</div><button class="btn sm ghost" id="pkno">やめる</button>');
      pk.querySelector('#pkno').onclick = () => { closeDialog(); furnDialog(null); };
      pk.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => {
        const r = rows[Number(b.dataset.pk)]; closeDialog();
        addFurn(r.i.name, r.c.size.w, r.c.size.d, r.c.size.h || defH(r.i.name + ' ' + (r.c.name || '')));
        toast(r.i.name + 'を置きました。押したまま動かせます');
      });
    };
    if (isNew) d.querySelector('#fshot').onclick = () => {
      const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*';
      fi.onchange = async () => {
        const file = fi.files && fi.files[0]; if (!file) return;
        const keep = { name: d.querySelector('#fnm').value, sz: d.querySelector('#fsz').value };
        loading('大きさを読み取っています');
        try {
          const im = await shrink(file); const r = await api('readSize', { image: im.data, mime: im.mime });
          closeDialog(); furnDialog(null, { name: r.name, w: r.w, d: r.d, h: r.h || 0 });
          toast('読み取りました。違っていたら直してから「置く」を押してください');
        } catch (e) {
          closeDialog(); const z = keep.sz ? parseSize(keep.sz) : null;
          furnDialog(null, z ? { name: keep.name, w: z.w, d: z.d, h: sizeH(keep.sz) } : (keep.name ? { name: keep.name } : null));
          toast(String(e.message) === 'unreadable' ? '大きさが読み取れませんでした。サイズが写っているスクショを選ぶか、手で入れてください' : errMsg(e));
        }
      };
      fi.click();
    };
    d.querySelector('#no').onclick = closeDialog;
    d.querySelector('#ok').onclick = () => {
      const t = d.querySelector('#fsz').value, name = d.querySelector('#fnm').value.trim() || '家具', sz = parseSize(t);
      if (!sz) { toast('大きさを「200×90×80」のように入れてください'); return; }
      const h = sizeH(t) || defH(name);
      closeDialog();
      if (isNew) addFurn(name, sz.w, sz.d, h);
      else { Object.assign(f, { name, w: sz.w, d: sz.d, h }); drawFurn(); save(); }
    };
  }
  function listDialog() {
    const fs = st.L.furniture;
    const d = dialog('<div class="b s15">置いた家具・家電</div><div class="col" style="gap:0;max-height:55vh;overflow-y:auto">' +
      (fs.length ? fs.map(f => '<div class="row" style="gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)"><span style="width:12px;height:12px;border-radius:3px;flex-shrink:0;background:' + FURN_COLOR[f.c % FURN_COLOR.length] + '"></span>' +
        '<span class="s13" style="flex:1;line-height:1.4">' + esc(f.name) + '<br><span class="s11 sub">' + f.w + '×' + f.d + '×' + (f.h || defH(f.name)) + 'cm</span></span>' +
        '<button data-go="' + esc(f.id) + '" class="btn sm outline" style="width:auto;padding:0 14px">選ぶ</button></div>').join('') : '<span class="s13 sub">まだ何も置いていません</span>') +
      '</div><button class="btn sm ghost" id="no">閉じる</button>');
    d.querySelector('#no').onclick = closeDialog;
    d.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
      const f = st.L.furniture.filter(x => x.id === b.dataset.go)[0]; closeDialog(); if (!f) return;
      st.sel = f.id; setMode('view'); drawFurn();
      if (controls && st.view !== 'walk') { const m = M(), dx = f.x * m - controls.target.x, dz = f.y * m - controls.target.z; controls.target.x += dx; controls.target.z += dz; cam.position.x += dx; cam.position.z += dz; }
    });
  }
  function setMode(md) {
    st.mode = md; st.pts = [];
    v.querySelector('#pvMeasure').style.borderColor = md === 'measure' ? 'var(--k)' : '';
    if (md !== 'view' && st.view === 'walk') setView('top');
    setHint(); drawRuler();
  }
  const needScale = () => { if (mmpx()) return false; toast('まず「差し替え」→「縮尺をやり直す」で縮尺を決めてください'); return true; };
  v.querySelector('#pvMeasure').onclick = () => { if (needScale()) return; setMode(st.mode === 'measure' ? 'view' : 'measure'); };
  v.querySelector('#pvFurn').onclick = () => { if (needScale()) return; furnDialog(null); };
  v.querySelector('#pvList').onclick = listDialog;
  v.querySelectorAll('[data-vw]').forEach(b => b.onclick = () => { if (st.mode !== 'view' && b.dataset.vw === 'walk') setMode('view'); setView(b.dataset.vw); });
  const low = v.querySelector('#pvLow');
  if (low) low.onclick = () => { st.low = !st.low; low.style.borderColor = st.low ? 'var(--k)' : ''; low.style.fontWeight = st.low ? '700' : ''; if (scene) buildWalls(); };
  const fl = v.querySelector('#pvFloor');
  if (fl) fl.onclick = () => { st.floor = (st.floor + 1) % geo.floors.length; fl.textContent = geo.floors[st.floor][0]; if (scene) buildWalls(); };
  v.querySelector('#pvClose').onclick = () => history.back();
  v.querySelector('#pvMenu').onclick = () => {
    const d = dialog('<div class="b s15">間取り図</div><span class="s12 sub" style="line-height:1.6">差し替えると、縮尺は決め直しになります（置いた家具は残ります）。立体の壁は、今の図面だけに付いています</span><button class="btn sm primary" id="rep">別の画像に差し替える</button><button class="btn sm outline" id="cal">縮尺をやり直す</button><button class="btn sm danger" id="rm">間取り図を消す</button><button class="btn sm ghost" id="no">やめる</button>');
    d.querySelector('#no').onclick = closeDialog;
    d.querySelector('#cal').onclick = () => { closeDialog(); setMode('calib'); };
    d.querySelector('#rep').onclick = () => { closeDialog(); planPick(); };
    d.querySelector('#rm').onclick = async () => {
      loading('消しています');
      try { await api('planDelete'); S.settings.move.plan = null; cacheSet('settings', S.settings); lsSet('fb_plan2', ''); closeDialog(); closePlan(); toast('間取り図を消しました'); if (S.screen === 'move') drawMove(); }
      catch (e) { closeDialog(); toast(errMsg(e)); }
    };
  };
  setView('orbit');
  // 相手が動かした分も見えるように、開くたびに最新の配置を取り直す
  api('planLayout').then(r => { if (st.drag || !r.layout || !v.isConnected) return; st.L = fresh(r.layout); try { lsSet('fb_layout', JSON.stringify(st.L)); } catch (e) {} drawFurn(); }).catch(() => {});
  img.onload = () => {
    IW = img.naturalWidth; IH = img.naturalHeight;
    loadThree().then(() => { if (v.isConnected) init(); }).catch(() => { const ld = v.querySelector('#pvLoad'); if (ld) ld.textContent = '立体の部品を読み込めませんでした。電波の良い所で開き直してください'; });
  };
  img.src = 'data:' + c.mime + ';base64,' + c.data;
}

/* ---------- 新しい版の自動反映 ----------
   アプリを開いたとき・画面に戻ってきたときに新しい版が出ていないか確かめ、
   出ていれば（入力の途中でなければ）自動で読み込み直す。 */
const APP_VER = ((document.querySelector('script[src*="app.js"]') || {}).src || '').replace(/^.*v=/, '');
let verChecked = 0;
async function checkVersion() {
  if (!APP_VER || Date.now() - verChecked < 60000) return;
  verChecked = Date.now();
  try {
    const h = await fetch('index.html?t=' + Date.now(), { cache: 'no-store' }).then(r => r.text());
    const m = h.match(/app\.js\?v=(\d+)/);
    if (!m || m[1] === APP_VER) return;
    if (hasUnsaved() || document.getElementById('dlg') || document.getElementById('sht')) { verChecked = 0; return; }
    let tried = '';
    try { tried = sessionStorage.getItem('fb_upd') || ''; } catch (e) {}
    if (tried === m[1]) return; // 同じ版で読み込み直しを繰り返さない
    try { sessionStorage.setItem('fb_upd', m[1]); } catch (e) {}
    location.replace(location.pathname + '?u=' + m[1]);
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
setTimeout(checkVersion, 3000);

/* ---------- 起動 ---------- */
(async function start() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const q = new URLSearchParams(location.search);
  const inv = q.get('invite'), draft = q.get('draft'), action = q.get('action');
  // アドレスに余計なもの（招待コードや、以前の版が入れた登録情報）を残さない
  if (inv || draft || action || q.get('u') || q.get('space') || location.hash) history.replaceState(null, '', location.pathname);
  if (inv && /\bLine\//i.test(navigator.userAgent)) {
    // LINEの中のブラウザでは登録しない（招待リンクを使わずに残しておく）
    $app.innerHTML = '<div class="screen"><div class="center">' + appIcon(96) +
      '<div class="b" style="font-size:18px">ブラウザで開いてください</div>' +
      '<div class="sub" style="line-height:1.8">LINEの中では登録できません。<br>右下（または右上）のメニューから<br>「ブラウザで開く」（Safari・Chromeなど）を押してください。</div></div></div>';
    history.replaceState(null, '', location.pathname + '?invite=' + encodeURIComponent(inv) + '&openExternalBrowser=1');
    return;
  }
  if (inv) {
    $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div><div class="sub">登録しています</div></div></div>';
    try {
      const r = await api('redeem', { code: inv, label: 'phone' });
      S.token = r.token; S.me = r.person; S.people = r.people;
      lsSet('fb_token', r.token); lsSet('fb_me', r.person);
      toast(nm(r.person) + 'として登録しました');
    } catch (e) {
      if (!S.token) return renderNotRegistered(errMsg(e));
      toast(errMsg(e));
    }
  }
  if (!S.token) return renderNotRegistered();
  S.summary = S.summary || (function () { const c = cacheGet('summary'); return c && c.month === thisMonth() ? c : null; })();
  S.settings = S.settings || cacheGet('settings');
  if (!S.me) { try { const r = await api('me'); S.me = r.person; lsSet('fb_me', r.person); } catch (e) { return renderNotRegistered(); } }
  api('settings').then(s => { S.settings = s; cacheSet('settings', s); }).catch(() => {});
  flushPending(); // オフラインで預かった記録があれば送る
  if (draft) {
    try { const d = await api('draft', { id: draft }); S.draftId = draft; S.draft = { store: d.store, date: d.date, total: d.total, items: d.items, payer: '' }; return renderReceipt(); }
    catch (e) { toast(errMsg(e)); }
  }
  S.moveCat = lsGet('fb_mvcat') === '日用品' ? '日用品' : '家具家電';
  if (action === 'manual') { renderHome(); return openManual(); }
  if (action === 'camera') { renderHome(); return openCapture(); }
  // 前回いた機能から始める（fliphomeのウィジェットは ?space=kosai で交際費を開く）
  const sp = q.get('space') || lsGet('fb_space') || 'top';
  if (sp === 'move' && moveTabOn()) go('move');
  else if (sp === 'kosai') go('home');
  else if (sp === 'lv' && feat('lv')) go('lvHome');
  else if (sp === 'shop' && feat('shop')) go('shop');
  else if (sp === 'goal' && feat('goal')) go('goals');
  else if (sp === 'cal' && feat('cal')) go('cal');
  else if (sp === 'map' && feat('map')) go('areaMap');
  else renderTop();
  // 引っ越しの一覧を裏で先に読んでおく（タブを押したときにすぐ最新に近い表示を出すため）
  setTimeout(() => { if (moveTabOn() && !mvPending) api('move').then(d => { if (!mvPending) { S.move = d; cacheSet('move', d); } }).catch(() => {}); }, 1500);
})();

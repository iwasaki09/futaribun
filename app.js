/* ふたりぶん — 画面（GitHub Pages）。データは GAS の API（config.js の API_URL） */
'use strict';

const API_URL = window.FUTARIBUN_API_URL;
const $app = document.getElementById('app');
const S = {
  token: lsGet('fb_token'), me: lsGet('fb_me'), people: { k: 'こうへい', m: 'まあり' },
  screen: 'home', month: thisMonth(), summary: null, monthData: null, settings: null,
  draft: null, entry: null, manual: null, filter: 'all', backTo: 'home',
  move: null, moveCat: '家具家電', moveItemId: '', moveForm: null, candForm: null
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
  bad_amount: '金額が正しくありません。'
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
  try {
    S.summary = await api('summary', { month: thisMonth() }); S.people = S.summary.people; cacheSet('summary', S.summary);
    if (S.screen === 'home') drawHome(S.summary);
  }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawHome(d) {
  const budget = d.budget.k + d.budget.m;
  const rem = d.remaining;
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="col" style="gap:2px;min-height:44px;justify-content:center"><span class="s12 sub">' + monthLabel(d.month) + '</span><h1 style="margin:0;font-size:20px">ふたりの交際費</h1></div>' +
    '<div class="hero"><span class="s12 sub">今月の予算の残り（毎月1日にリセット）</span>' +
    '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:34px;font-weight:700;' + (rem < 0 ? 'color:#FF8A80' : '') + '">' + yen(rem) + '</span><span class="s13 sub">/ ' + yen(budget) + '</span></div>' +
    '<div class="meter"><div style="width:' + pct(d.k, Math.max(budget, d.total)) + '%;background:#5B93F0"></div><div style="width:' + pct(d.m, Math.max(budget, d.total)) + '%;background:#F0A060"></div></div>' +
    '<span class="s12 sub">使った額 ' + yen(d.total) + '（あと' + daysLeft() + '日）</span>' + carryLine(d) + '</div>' +
    '<div class="grid2">' + personCard('k', d.k, d.budget.k, budgetNote(d, 'k')) + personCard('m', d.m, d.budget.m, budgetNote(d, 'm')) + '</div>' +
    (isIOS() && !isStandalone() ? '<button class="btn sm ghost" data-act="shortcode" style="border-color:var(--k);color:var(--k);font-weight:700">ホーム画面のアプリで使う（6桁のコードを出す）</button>' : '') +
    '<div class="grid2"><button class="big-btn primary" data-act="capture">' + ICON.cam('#FFFFFF') + '撮影する</button>' +
    '<button class="big-btn outline" data-act="manual">' + ICON.pen('currentColor') + '手入力</button></div>' +
    '<div class="between"><h2 class="h2" style="font-size:15px">最近の明細 <span class="s11 sub" style="font-weight:400">押すと詳細・修正</span></h2><button data-go="result" style="border:none;background:none;color:var(--k);font-size:13px">すべて見る</button></div>' +
    (d.recent.length ? '<div class="card list">' + d.recent.map(entryRow).join('') + '</div>'
      : '<div class="card pad sub s13" style="text-align:center">今月の記録はまだありません</div>') +
    '</div>' + tabs('home') + '</div>';
  maybeA2HS();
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
function shrink(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const max = 1600, s = Math.min(1, max / Math.max(im.width, im.height));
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
  $app.querySelector('#store').addEventListener('change', e => { d.store = e.target.value; });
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
    await api('save', { entry });
    closeDialog(); toast('保存しました');
    S.draft = null; S.manual = null;
    go('home');
  } catch (e) {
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
    (payerOn ? payerPicker(f.payer) : '') +
    '</div><div class="foot"><button class="btn ' + (ok ? 'primary' : 'disabled') + '" data-act="saveManual" ' + (ok ? '' : 'disabled') + '>保存する</button></div>' + tabs('home') + '</div>';
  const a = $app.querySelector('#amt');
  a.addEventListener('input', () => { f.amount = a.value.replace(/[^\d]/g, ''); });
  a.addEventListener('change', renderManual);
  $app.querySelector('#mdate').addEventListener('change', e => { f.date = e.target.value; });
  $app.querySelector('#mmemo').addEventListener('change', e => { f.memo = e.target.value; });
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
    '<div class="between"><h2 class="h2">明細</h2><div class="toggle-group" role="group" aria-label="表示する人">' +
    [['all', '全部', ''], ['k', 'こうへい', 'tk'], ['m', 'まあり', 'tm']].map(f => '<button data-filter="' + f[0] + '" class="' + (S.filter === f[0] ? 'on' : f[2]) + '">' + f[1] + '</button>').join('') + '</div></div>' +
    (list.length ? '<div class="card list" style="overflow:hidden">' + days + '</div>' : '<div class="card pad sub s13" style="text-align:center">この月の記録はありません</div>') +
    '</div>' + tabs('result') + '</div>';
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
function openTopup() {
  const d = S.monthData; if (!d) return;
  const overOf = p => Math.max(0, d[p] - d.budget[p]);
  let person = overOf('k') > 0 ? 'k' : overOf('m') > 0 ? 'm' : (d.carryIn && d.carryIn.m > 0 && !(d.carryIn.k > 0) ? 'm' : S.me || 'k');
  let month = d.month;
  const suggest = () => overOf(person) || (d.carryIn ? d.carryIn[person] : 0) || '';
  const mLabel = m => Number(m.split('-')[1]) + '月';
  const draw = () => {
    const dd = dialog('<div class="b s15">交際費を追加で入れる</div>' +
      '<span class="s12 sub">誰が入れる？</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      ['k', 'm'].map(p => '<button data-tp="' + p + '" class="' + (person === p ? 'on-' + p : '') + '">' + nm(p) + '</button>').join('') + '</div>' +
      '<span class="s12 sub">金額</span><input id="tpAmt" inputmode="numeric" value="' + suggest() + '" style="height:48px;border:1px solid var(--border);border-radius:12px;padding:0 14px;font-size:20px;font-weight:700">' +
      '<span class="s12 sub">どの月の分に入れる？</span><div class="seg" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      [[d.month, mLabel(d.month) + (overOf(person) > 0 ? '（前借りしない）' : '')], [d.nextMonth, mLabel(d.nextMonth) + '（来月分）']].map(o =>
        '<button data-tm="' + o[0] + '" class="' + (month === o[0] ? 'on' : '') + '" style="font-size:12px">' + o[1] + '</button>').join('') + '</div>' +
      '<button class="btn sm primary" id="tpOk">追加する</button><button class="btn sm ghost" id="tpNo">やめる</button>');
    dd.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { person = b.dataset.tp; draw(); });
    dd.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { month = b.dataset.tm; draw(); });
    dd.querySelector('#tpNo').onclick = closeDialog;
    dd.querySelector('#tpOk').onclick = async () => {
      const amount = Number(dd.querySelector('#tpAmt').value.replace(/[^\d]/g, ''));
      if (!amount) return;
      loading('追加しています');
      try { await api('topup', { person, amount, month }); closeDialog(); toast(nm(person) + 'が' + yen(amount) + '追加しました'); renderResult(); }
      catch (e) { closeDialog(); toast(errMsg(e)); }
    };
  };
  draw();
}
async function undoTopup(id) {
  const dd = dialog('<div class="b s15">この追加を取り消しますか？</div><button class="btn sm danger" id="y">取り消す</button><button class="btn sm ghost" id="n">やめる</button>');
  dd.querySelector('#n').onclick = closeDialog;
  dd.querySelector('#y').onclick = async () => {
    loading('取り消しています');
    try { await api('topupDelete', { id }); closeDialog(); toast('取り消しました'); renderResult(); } catch (e) { closeDialog(); toast(errMsg(e)); }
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
  $app.innerHTML = '<div class="screen">' + bar('明細の詳細', S.backTo === 'result' ? 'result' : 'home') + '<div class="body">' +
    '<div class="card pad col" style="gap:8px"><div class="between"><span class="b" style="font-size:16px">' + esc(entryTitle(e)) + '</span><span class="b" style="font-size:18px">' + yen(e.total) + '</span></div>' +
    '<div class="between s12 sub"><span>' + (e.store ? 'レシートの日付 ' : '日付 ') + e.date.replace(/-/g, '/') + '</span><span>入力 ' + nm(e.inputBy) + '（' + esc(e.createdAt.slice(5, 16).replace('-', '/')) + '）</span></div>' +
    '<div class="row s13" style="gap:16px"><span class="tk b">こうへい ' + yen(e.k) + '</span><span class="tm b">まあり ' + yen(e.m) + '</span></div>' +
    (e.payer ? '<span class="s12 sub">払った人：' + (e.payer === 'w' ? '共通財布' : nm(e.payer)) + '</span>' : '') + '</div>' +
    '<div class="card">' + e.items.map(it => '<div class="row s13" style="gap:8px;padding:11px 14px;border-bottom:1px solid var(--line)"><span style="flex:1;min-width:0">' + esc(it.name) + '</span><span class="s11 sub">' + esc(it.category) + '</span><span style="width:64px;text-align:right">' + yen(it.amount) + '</span>' + tag(it.who) + '</div>').join('') + '</div>' +
    '<span class="s11 sub">「振り分けを直す」で読み取り直後と同じ画面が開き、誰の分・カテゴリ・品名・金額を直せます。</span></div>' +
    '<div class="foot" style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button class="btn sm danger" data-act="delEntry">削除</button><button class="btn sm primary" data-act="editEntry">振り分けを直す</button></div>' + tabs(S.backTo === 'result' ? 'result' : 'home') + '</div>';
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
    try { await api('delete', { id: S.entry.id }); closeDialog(); toast('削除しました'); go(S.backTo === 'result' ? 'result' : 'home'); }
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
      '<button class="switch ' + (mv.tab ? 'on' : '') + '" role="switch" aria-checked="' + mv.tab + '" aria-label="引っ越しを使う" data-act="moveTab"><span></span></button></div></div>' +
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
    '<span class="s11 sub" style="padding:0 4px">部屋を消すと、その部屋の品目は「未定」に出ます。</span>';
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
  return false;
}
/** 戻ったときの行き先。トップ ← 各機能のホーム ← その先の画面 */
function parentOf(sc) {
  switch (sc) {
    case 'home': case 'move': case 'common': return 'top';
    case 'result': case 'settings': case 'manual': return 'home';
    case 'detail': return S.backTo === 'result' ? 'result' : 'home';
    case 'receipt': return S.draft && S.draft.id ? 'detail' : 'home';
    case 'moveSettings': case 'moveItem': return 'move';
    case 'moveCand': return 'moveItem';
    case 'moveEdit': return S.moveForm && S.moveForm.id ? 'moveItem' : 'move';
    default: return '';
  }
}
function clearForms() { S.draft = null; S.manual = null; S.moveForm = null; S.candForm = null; }
let goingTop = false;
window.addEventListener('popstate', () => {
  if (document.getElementById('dlg') || document.getElementById('sht')) {
    // 開いている確認やシートを閉じるだけにする
    closeDialog(); closeSheet();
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
  window.scrollTo(0, 0);
}

/* ---------- 画面：トップ（機能を選ぶ） ---------- */
function renderTop() {
  S.screen = 'top'; lsSet('fb_space', 'top');
  drawTop();
  api('summary', { month: thisMonth() }).then(d => { S.summary = d; S.people = d.people; cacheSet('summary', d); if (S.screen === 'top') drawTop(); }).catch(e => { if (!S.token) renderNotRegistered(); });
  if (moveTabOn() && !mvPending) api('move').then(d => { if (mvPending) return; S.move = d; cacheSet('move', d); if (S.screen === 'top') drawTop(); }).catch(() => {});
}
function drawTop() {
  const d = S.summary, mv = S.move;
  const card = (go, title, body) => '<button data-go="' + go + '" class="card pad col" style="gap:8px;border:none;text-align:left;width:100%;color:var(--ink)">' +
    '<div class="between"><span class="b" style="font-size:17px">' + title + '</span><span class="sub" style="font-size:18px">›</span></div>' + body + '</button>';
  const kosai = d ? '<span class="s12 sub">' + monthLabel(d.month) + 'の残り</span>' +
    '<div class="row" style="align-items:baseline;gap:6px"><span style="font-size:28px;font-weight:700;' + (d.remaining < 0 ? 'color:var(--red)' : '') + '">' + yen(d.remaining) + '</span><span class="s13 sub">/ ' + yen(d.budget.k + d.budget.m) + '</span></div>' +
    '<span class="s12"><span class="tk">こうへい ' + yen(d.k) + '</span>　<span class="tm">まあり ' + yen(d.m) + '</span></span>'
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
    card('home', '交際費', kosai) + move +
    '</div></div>';
  maybeA2HS();
}

document.addEventListener('click', ev => {
  const t = ev.target.closest('button,[data-go],[data-mvitem]');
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
  if (ds.entry) return openDetail(ds.entry);
  if (ds.month) { S.month = shiftMonth(S.month, Number(ds.month)); S.monthData = null; return renderResult(); }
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
  if (ds.undoTopup) return undoTopup(ds.undoTopup);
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
    case 'shortcode': return showShortCode();
    case 'moveAdd': return openMoveEdit(null);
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
    head +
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
  if (!grp || grp.children.length < 2) { mvDrag = null; toast('同じ部屋の中に並べ替える物がありません'); return; }
  p.on = true; p.grp = grp; p.before = [...grp.children].map(r => r.dataset.mvitem).join(',');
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
  S.candForm = c ? { id: c.id, url: c.url, name: c.name, shop: c.shop, price: c.price == null ? '' : String(c.price), memo: c.memo, auto: {}, dirty: false, msg: '' }
    : { id: '', url: '', name: '', shop: '', price: '', memo: '', auto: {}, dirty: false, msg: '' };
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
    '<div class="field"><label for="cdMemo" class="s13 sub" style="flex-shrink:0">メモ</label><input id="cdMemo" maxlength="200" value="' + esc(f.memo) + '" placeholder="例：5年保証つき"></div></div>' +
    '<span class="s11 sub" style="line-height:1.6">金額は自動では入りません。ページを見て入れてください。</span>' +
    '</div><div class="foot"' + (f.id ? ' style="display:grid;grid-template-columns:1fr 2fr;gap:8px"' : '') + '>' +
    (f.id ? '<button class="btn sm danger" data-act="candDel">削除</button>' : '') +
    '<button class="btn ' + (f.id ? 'sm ' : '') + 'primary" data-act="candSave">保存する</button></div>' + tabs('move') + '</div>';
  const bind = (id, key, clean) => $app.querySelector('#' + id).addEventListener('input', e => { f[key] = clean ? clean(e.target.value) : e.target.value; f.dirty = true; });
  bind('cdName', 'name'); bind('cdShop', 'shop'); bind('cdMemo', 'memo'); bind('cdPrice', 'price', v => v.replace(/[^\d]/g, ''));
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
  if (r) { put('name', 'cdName', r.name); put('shop', 'cdShop', r.shop); }
  if (r && r.name) say('商品名を入れました。違っていたら直してください');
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
  const vals = { url, name: f.name.trim(), shop: f.shop.trim(), price, memo: f.memo.trim() };
  const label = '「' + (vals.name || vals.shop || i.name) + '」の候補の' + (f.id ? '修正' : '追加');
  if (f.id) {
    const c = i.cands.filter(x => x.id === f.id)[0]; if (c) Object.assign(c, vals);
    mvRecalc(S.move);
    mvSend('candSave', { cand: { id: f.id, itemId: i.id, url, name: f.name, shop: f.shop, price: f.price, memo: f.memo } }, label);
  } else {
    i.cands.push(Object.assign({ id: mvTmpId(), by: S.me }, vals));
    mvRecalc(S.move);
    mvSend('candSave', { cand: { itemId: i.id, url, name: f.name, shop: f.shop, price: f.price, memo: f.memo } }, label);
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
  if (draft) {
    try { const d = await api('draft', { id: draft }); S.draft = { store: d.store, date: d.date, total: d.total, items: d.items, payer: '' }; return renderReceipt(); }
    catch (e) { toast(errMsg(e)); }
  }
  S.moveCat = lsGet('fb_mvcat') === '日用品' ? '日用品' : '家具家電';
  if (action === 'manual') { renderHome(); return openManual(); }
  if (action === 'camera') { renderHome(); return openCapture(); }
  // 前回いた機能から始める（fliphomeのウィジェットは ?space=kosai で交際費を開く）
  const sp = q.get('space') || lsGet('fb_space') || 'top';
  if (sp === 'move' && moveTabOn()) go('move');
  else if (sp === 'kosai') go('home');
  else renderTop();
  // 引っ越しの一覧を裏で先に読んでおく（タブを押したときにすぐ最新に近い表示を出すため）
  setTimeout(() => { if (moveTabOn() && !mvPending) api('move').then(d => { if (!mvPending) { S.move = d; cacheSet('move', d); } }).catch(() => {}); }, 1500);
})();

/* ふたりぶん — 画面（GitHub Pages）。データは GAS の API（config.js の API_URL） */
'use strict';

const API_URL = window.FUTARIBUN_API_URL;
const $app = document.getElementById('app');
const S = {
  token: lsGet('fb_token'), me: lsGet('fb_me'), people: { k: 'こうへい', m: 'まあり' },
  screen: 'home', month: thisMonth(), summary: null, monthData: null, settings: null,
  draft: null, entry: null, manual: null, filter: 'all', backTo: 'home'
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
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1F2328" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1F2328" stroke-width="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1F2328" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  cam: c => '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  pen: c => '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  photo: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2F6FD6" stroke-width="1.8" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.8"/><path d="M20 15l-5-5-9 9"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A8E94" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1F2328" stroke-width="1.8" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/></svg>',
  home: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 11l8-7 8 7v9H4z"/></svg>',
  chart: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
  menu: c => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  up: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5C6066" stroke-width="2" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5C6066" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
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
  network: '通信できませんでした。電波の良い場所でもう一度お試しください。'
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
function tabs(on) {
  const b = (key, label, icon) => '<button data-go="' + key + '" class="' + (on === key ? 'on' : '') + '">' + icon(on === key ? '#1F2328' : '#5C6066') + label + '</button>';
  return '<nav class="tabs">' + b('home', 'ホーム', ICON.home) + b('result', '月の結果', ICON.chart) + b('settings', '設定', ICON.menu) + '</nav>';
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
    '<div class="pbar" style="' + (over ? 'background:#F3D2CE' : '') + '"><div style="width:' + pct(used, budget) + '%;background:' + (over ? 'var(--red)' : color) + '"></div></div>' +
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
    '<button class="big-btn outline" data-act="manual">' + ICON.pen('#1F2328') + '手入力</button></div>' +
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
    '<div class="row" style="gap:8px"><button class="btn sm" style="flex:1;height:36px;border-radius:18px;font-size:12px;background:#fff;border:1px solid var(--k);color:var(--k)" data-all="k">全部こうへい</button>' +
    '<button class="btn sm" style="flex:1;height:36px;border-radius:18px;font-size:12px;background:#fff;border:1px solid var(--mText);color:var(--mText)" data-all="m">全部まあり</button>' +
    '<button class="btn sm" style="flex:1;height:36px;border-radius:18px;font-size:12px;background:#fff;border:1px solid var(--ink);color:var(--ink)" data-all="b">全部2人</button></div>' +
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
  S.screen = 'result';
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
    '<button class="btn sm" style="background:#fff;border:1px solid var(--k);color:var(--k)" data-act="topup">交際費を追加で入れる</button></div>' : '';
  $app.innerHTML = '<div class="screen"><div class="body">' +
    '<div class="between"><button class="icon-btn" style="background:#fff" aria-label="前の月" data-month="-1">' + ICON.prev + '</button><h1 style="margin:0;font-size:18px">' + monthLabel(d.month) + '</h1>' +
    '<button class="icon-btn" style="background:#fff;' + (d.month >= thisMonth() ? 'opacity:.3' : '') + '" aria-label="次の月" data-month="1" ' + (d.month >= thisMonth() ? 'disabled' : '') + '>' + ICON.next + '</button></div>' +
    '<div class="card pad col" style="gap:10px"><div class="between s13"><span><span class="sub">合計</span>　<b>' + yen(d.total) + ' / ' + yen(budget) + '</b></span>' +
    '<button aria-label="この月の結果を共有" data-act="share" style="height:32px;padding:0 10px;border:1px solid var(--border);border-radius:16px;background:#fff;font-size:12px;display:flex;align-items:center;gap:4px">' + ICON.share + '共有</button></div>' +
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
  const tag = w => '<span style="width:56px;text-align:center;font-size:11px;font-weight:700;color:#fff;background:' + (w === 'k' ? 'var(--k)' : w === 'm' ? 'var(--m)' : 'var(--b)') + ';border-radius:10px;padding:3px 0;flex-shrink:0">' + (w === 'b' ? '2人' : nm(w)) + '</span>';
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
async function renderSettings() {
  S.screen = 'settings';
  enterSub();
  if (!S.settings) $app.innerHTML = '<div class="screen"><div class="center"><div class="spin"></div></div>' + tabs('settings') + '</div>';
  else drawSettings();
  try { S.settings = await api('settings'); S.people = S.settings.people; cacheSet('settings', S.settings); if (S.screen === 'settings') drawSettings(); }
  catch (e) { if (!S.token) return renderNotRegistered(); toast(errMsg(e)); }
}
function drawSettings() {
  const st = S.settings;
  const other = S.me === 'k' ? 'm' : 'k';
  $app.innerHTML = '<div class="screen"><div class="body" style="gap:10px">' +
    '<h1 style="margin:0 0 4px;font-size:20px">設定</h1>' +
    '<h2 class="s12 sub" style="margin:4px 0 0;font-weight:500">予算</h2><div class="card">' +
    '<div class="field"><label for="bk" class="row" style="gap:6px"><span class="dot k"></span>こうへいが出す額（月）</label><input id="bk" inputmode="numeric" value="' + st.budget.k + '"></div>' +
    '<div class="field"><label for="bm" class="row" style="gap:6px"><span class="dot m"></span>まありが出す額（月）</label><input id="bm" inputmode="numeric" value="' + st.budget.m + '"></div>' +
    '<div class="field"><span class="sub">合計の予算</span><b>' + yen(st.budget.k + st.budget.m) + '</b></div></div>' +
    '<span class="s11 sub" style="padding:0 4px">変更は今月から反映され、過去の月はそのまま残ります。余った分は繰り越さず、毎月1日にリセットします。</span>' +
    '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">記録</h2><div class="card"><div class="field">' +
    '<div class="col" style="gap:2px"><span>払った人も記録する</span><span class="s11 sub">共通財布をやめたとき用。オンで精算額を表示</span></div>' +
    '<button class="switch ' + (st.payerTracking ? 'on' : '') + '" role="switch" aria-checked="' + st.payerTracking + '" aria-label="払った人も記録する" data-act="payer"><span></span></button></div></div>' +
    '<div class="between" style="margin-top:8px"><h2 class="s12 sub" style="margin:0;font-weight:500">カテゴリ</h2><button data-act="addCat" style="height:32px;padding:0 12px;border:1px solid var(--k);border-radius:16px;background:#fff;color:var(--k);font-size:12px">＋ 追加</button></div>' +
    '<div class="card">' + st.categories.map((c, i) => '<div class="field" style="padding:6px 8px 6px 16px"><span style="flex:1">' + esc(c) + '</span>' +
      '<button class="icon-btn" style="width:36px;height:36px" aria-label="上へ" data-cup="' + i + '">' + ICON.up + '</button>' +
      '<button class="icon-btn" style="width:36px;height:36px" aria-label="下へ" data-cdown="' + i + '">' + ICON.down + '</button>' +
      '<button style="border:none;background:none;color:var(--sub);font-size:12px;height:36px" data-cedit="' + i + '">編集</button></div>').join('') + '</div>' +
    '<h2 class="s12 sub" style="margin:8px 0 0;font-weight:500">端末</h2><div class="card">' +
    // 相手が登録済みなら「登録し直す」（スマホを替えた・ホーム画面のアプリで消えたとき用）、まだなら「招待する」
    '<button class="field" style="width:100%;background:none;border-left:none;border-right:none;border-top:none;text-align:left" data-invite="' + other + '"><span>' +
    (st.registered && st.registered[other] ? nm(other) + 'のスマホを登録し直す' : nm(other) + 'を招待する') + '</span><span class="s12 sub">コードを出す ›</span></button>' +
    '<button class="field" style="width:100%;background:none;border:none;text-align:left" data-invite="' + S.me + '"><span>自分の新しいスマホを追加（機種変更）</span><span class="s12 sub">›</span></button>' +
    (isAndroid() && S.me === 'k' ? '<button class="field" style="width:100%;background:none;border-left:none;border-right:none;border-bottom:none;text-align:left" data-act="fliphome"><span>fliphomeのウィジェットと連携</span><span class="s12 sub">›</span></button>' : '') +
    '</div><span class="s11 sub" style="padding:0 4px">この端末：' + nm(S.me) + '</span>' +
    '</div>' + tabs('settings') + '</div>';
  const saveB = async () => {
    const k = Number($app.querySelector('#bk').value.replace(/[^\d]/g, '')), m = Number($app.querySelector('#bm').value.replace(/[^\d]/g, ''));
    try { st.budget = await api('budget', { k, m }); toast('予算を変更しました（今月から）'); drawSettings(); } catch (e) { toast(errMsg(e)); }
  };
  $app.querySelector('#bk').addEventListener('change', saveB);
  $app.querySelector('#bm').addEventListener('change', saveB);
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
  return false;
}
window.addEventListener('popstate', () => {
  if (document.getElementById('dlg') || document.getElementById('sht')) {
    // 開いている確認やシートを閉じるだけにする
    closeDialog(); closeSheet();
    if (S.screen !== 'home') enterSub();
    return;
  }
  if (hasUnsaved()) {
    enterSub();
    const d = dialog('<div class="b s15">保存せずに戻りますか？</div><div class="s12 sub">入力した内容は消えます。</div>' +
      '<button class="btn sm danger" id="leave">保存せずに戻る</button><button class="btn sm ghost" id="stay">入力を続ける</button>');
    d.querySelector('#stay').onclick = closeDialog;
    d.querySelector('#leave').onclick = () => { closeDialog(); S.draft = null; S.manual = null; go('home'); };
    return;
  }
  S.draft = null; S.manual = null;
  closeSheet(); renderHome(); window.scrollTo(0, 0);
});

/* ---------- 画面の切り替え ---------- */
function go(screen) {
  closeSheet();
  if (screen === 'home') { if (inSub()) { history.back(); return; } renderHome(); window.scrollTo(0, 0); return; }
  enterSub();
  if (screen === 'home') renderHome();
  else if (screen === 'result') renderResult();
  else if (screen === 'settings') renderSettings();
  else if (screen === 'detail') renderDetail();
  window.scrollTo(0, 0);
}

document.addEventListener('click', ev => {
  const t = ev.target.closest('button,[data-go]');
  if (!t) return;
  const ds = t.dataset;
  if (ds.go) {
    if (hasUnsaved()) {
      const dl = dialog('<div class="b s15">保存せずに移動しますか？</div><div class="s12 sub">入力した内容は消えます。</div>' +
        '<button class="btn sm danger" id="leave">保存せずに移動する</button><button class="btn sm ghost" id="stay">入力を続ける</button>');
      dl.querySelector('#stay').onclick = closeDialog;
      dl.querySelector('#leave').onclick = () => { closeDialog(); S.draft = null; S.manual = null; go(ds.go); };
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
  }
});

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
  if (inv || draft || action || q.get('u') || location.hash) history.replaceState(null, '', location.pathname);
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
  if (action === 'manual') return openManual();
  if (action === 'camera') { renderHome(); return openCapture(); }
  renderHome();
})();

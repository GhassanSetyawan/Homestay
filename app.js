import { t, getLang, setLang, locale } from './i18n.js';
import { createStore } from './store.js';

/* ---------- Icons (24px grid, 2px stroke) ---------- */
const ICON_PATHS = {
  home: '<path d="M5 12H3l9-9 9 9h-2"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M16 3v4M8 3v4M4 11h16"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  logout: '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2"/><path d="M9 12h12l-3-3M18 15l3-3"/>',
  bell: '<path d="M10 5a2 2 0 1 1 4 0 7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/>',
  whatsapp: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.24 3.96 2.47 17.5a2 2 0 0 0 1.73 3h15.6a2 2 0 0 0 1.73-3L13.76 3.96a2 2 0 0 0-3.52 0z"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  calPlus: '<path d="M12.5 21H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5"/><path d="M16 3v4M8 3v4M4 11h16M16 19h6M19 16v6"/>',
  edit: '<path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4"/><path d="m13.5 6.5 4 4"/>',
  users: '<path d="M9 7a4 4 0 1 0 0 .01"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  note: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2zM9 13h6M9 17h4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[n]}</svg>`;

/* ---------- Helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); };
const nights = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
const today = () => ymd(new Date());
const fmt = (s, opts) => new Intl.DateTimeFormat(locale(), opts).format(parseDay(s));
const fmtShort = (s) => fmt(s, { day: 'numeric', month: 'short' });
const fmtDay = (s) => fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
const fmtLong = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long' });
const range = (b) => `${fmtShort(b.checkIn)} – ${fmtShort(b.checkOut)}`;
const nightsText = (n) => t(n === 1 ? 'night' : 'nights', { n });
const mondayOf = (s) => { const d = parseDay(s); return addDays(s, -((d.getDay() + 6) % 7)); };

// Indonesian numbers: 0812… or 812… → 62812… for wa.me links.
function waNumber(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d;
}
const waLink = (b) => `https://wa.me/${waNumber(b.phone)}`;

// The whole house is one unit, so any overlapping night is a clash.
// Check-out day = next guest's check-in day is allowed.
function findClash(b, list) {
  return list.find((x) => x.id !== b.id && b.checkIn < x.checkOut && b.checkOut > x.checkIn);
}

function gcalLink(b) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: t('calEventTitle', { name: b.name }),
    dates: `${b.checkIn.replace(/-/g, '')}/${b.checkOut.replace(/-/g, '')}`,
    details: t('calEventDetails', {
      name: b.name, phone: b.phone || '-', guests: b.guests, out: fmtDay(b.checkOut), notes: b.notes || '-',
    }),
  });
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

/* ---------- State ---------- */
const state = {
  store: null,
  user: null,
  bookings: [],
  pending: false,
  loaded: false,
  calMonth: today().slice(0, 7),
  calSel: today(),
  drawMonth: true,
  showPast: false,
  lastView: 'home',
  hops: 0,
};

/* ---------- Toast + sync status ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.hidden = true;
  el.textContent = msg;
  void el.offsetWidth; // restart the entrance animation
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}

function syncText() {
  if (state.store?.mode === 'demo') return t('demoBadge');
  if (!navigator.onLine) return t('offline');
  if (state.pending) return t('syncing');
  return '';
}
// The status line under the header title: today's date on the main screens, plus Demo / Offline / Saving.
function renderSync() {
  const el = $('#sync');
  if (!el) return;
  const s = syncText();
  const parts = [el.dataset.date, s].filter(Boolean);
  el.textContent = parts.join(' · ');
  el.classList.toggle('warn', Boolean(s));
  el.hidden = !parts.length;
}

/* ---------- Chrome (top bar, nav) ---------- */
const langSwitch = () => `<div class="lang" role="group" aria-label="Language">
  <button type="button" data-lang="id" class="${getLang() === 'id' ? 'on' : ''}" aria-pressed="${getLang() === 'id'}">ID</button>
  <button type="button" data-lang="en" class="${getLang() === 'en' ? 'on' : ''}" aria-pressed="${getLang() === 'en'}">EN</button>
</div>`;

function renderChrome(route, sub) {
  const loggedIn = Boolean(state.user);
  const bar = $('#topbar');
  bar.hidden = !loggedIn;
  $('#nav').hidden = !loggedIn || Boolean(sub);
  $('#view').classList.toggle('no-nav', Boolean(sub));
  if (!loggedIn) return;
  if (sub) {
    bar.className = 'topbar sub';
    bar.innerHTML = `<button type="button" class="icon-btn" data-back aria-label="${esc(t('back'))}">${icon('left')}</button>
      <div class="title stack"><b>${esc(sub)}</b><span class="sync" id="sync" hidden></span></div>`;
  } else {
    bar.className = 'topbar';
    bar.innerHTML = `<div class="title stack"><b>Shabira Homestay</b><span class="sync" id="sync" data-date="${esc(fmtDay(today()))}" hidden></span></div>
      ${langSwitch()}
      <button type="button" class="icon-btn" id="logout" aria-label="${esc(t('logout'))}">${icon('logout')}</button>`;
  }
  const labels = { home: ['home', 'navHome'], calendar: ['calendar', 'navCalendar'], list: ['list', 'navList'], add: ['plus', 'navAdd'] };
  document.querySelectorAll('[data-nav]').forEach((b) => {
    const [ic, key] = labels[b.dataset.nav];
    b.innerHTML = `<span class="ic">${icon(ic)}</span><span>${t(key)}</span>`;
    const on = b.dataset.nav === route;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  renderSync();
}

/* ---------- Day grid: booked nights drawn as continuous dyed bands ---------- */
function nightBooked(ds) { return state.bookings.some((b) => b.checkIn <= ds && b.checkOut > ds); }

function dayGrid(days, { month, draw } = {}) {
  const td = today();
  const dow = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale(), { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)));
  const cells = days.map((ds, i) => {
    if (!ds) return '<span class="day blank"></span>';
    const l = nightBooked(addDays(ds, -1));
    const r = nightBooked(ds);
    const outs = state.bookings.some((b) => b.checkOut === ds);
    const ins = state.bookings.some((b) => b.checkIn === ds);
    const cls = ['day',
      l && 'l', r && 'r',
      l !== r && 'edge',
      l && r && outs && ins && 'turn',
      ds === td && 'today',
      ds === state.calSel && 'sel',
      i % 7 === 6 && 'sun',
      i % 7 === 0 && 'c0',
      i % 7 === 6 && 'c6',
      (i === days.length - 1 || !days[i + 1]) && 'tail',
      month && ds.slice(0, 7) !== month && 'out-month',
    ].filter(Boolean).join(' ');
    const label = fmtDay(ds) + (r ? ', ' + t('booked') : '');
    return `<button type="button" class="${cls}" data-day="${ds}" style="--i:${i % 7}" aria-label="${esc(label)}"${ds === state.calSel ? ' aria-pressed="true"' : ''}>${l || r ? '<span class="band"></span>' : ''}<span class="num">${parseDay(ds).getDate()}</span></button>`;
  }).join('');
  return `<div class="days${draw ? ' draw' : ''}">
    <div class="dows" aria-hidden="true">${dow.map((d) => `<span>${d}</span>`).join('')}</div>
    <div class="grid">${cells}</div>
  </div>`;
}

const legend = () => `<div class="legend">
  <span><i class="k-booked"></i>${t('booked')}</span>
  <span><i class="k-edge"></i>${t('changeover')}</span>
  <span><i class="k-today"></i>${t('today')}</span>
</div>`;

/* ---------- Guest rows ---------- */
function guestRow(b, kind) {
  const chips = { in: ['in', t('checkIn')], out: ['out', t('checkOut')], stay: ['stay', t('staying')] };
  const meta = [];
  if (kind) meta.push(`<span class="chip ${chips[kind][0]}">${chips[kind][1]}</span>`);
  if (kind === 'in' && b.arrival) meta.push(`<span>~${esc(b.arrival)}</span>`);
  meta.push(`<span>${esc(t('guests', { n: b.guests }))}</span>`);
  if (kind === 'in' || kind === 'stay') meta.push(`<span>${esc(nightsText(nights(b.checkIn, b.checkOut)))}</span>`);
  if (kind === 'stay') meta.push(`<span>${esc(t('checkOut'))} ${esc(fmtShort(b.checkOut))}</span>`);
  const wa = b.phone ? `<a class="wa-btn" href="${waLink(b)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(b.name)}">${icon('whatsapp')}</a>` : '';
  return `<div class="guest" role="link" tabindex="0" data-open="${esc(b.id)}">
    <div class="main">
      <h3>${esc(b.name)}</h3>
      <div class="meta">${meta.join('')}</div>
      ${b.notes ? `<p class="note">${esc(b.notes)}</p>` : ''}
    </div>${wa}
  </div>`;
}

function listRow(b, past) {
  const d = parseDay(b.checkIn);
  const mon = new Intl.DateTimeFormat(locale(), { month: 'short' }).format(d);
  const n = nights(b.checkIn, b.checkOut);
  const wa = b.phone && !past ? `<a class="wa-btn" href="${waLink(b)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(b.name)}">${icon('whatsapp')}</a>` : '';
  return `<div class="guest${past ? ' past' : ''}" role="link" tabindex="0" data-open="${esc(b.id)}">
    <div class="dt"><b>${d.getDate()}</b><span>${esc(mon.replace('.', ''))}</span></div>
    <div class="main">
      <h3>${esc(b.name)}</h3>
      <div class="meta"><span>→ ${esc(fmtShort(b.checkOut))}</span><span>${esc(nightsText(n))}</span><span>${esc(t('guests', { n: b.guests }))}</span></div>
    </div>${wa}
  </div>`;
}

function dayRows(day) {
  const list = state.bookings;
  const outs = list.filter((b) => b.checkOut === day);
  const ins = list.filter((b) => b.checkIn === day);
  const stays = list.filter((b) => b.checkIn < day && b.checkOut > day);
  const html = [...outs.map((b) => guestRow(b, 'out')), ...ins.map((b) => guestRow(b, 'in')), ...stays.map((b) => guestRow(b, 'stay'))].join('');
  return { html: html ? `<div class="rows">${html}</div>` : '', hasMoves: outs.length + ins.length > 0 };
}

/* ---------- Views ---------- */
function viewLogin() {
  const demo = state.store.mode === 'demo';
  return `<div class="login-page">
    <div class="login-top">
      <img src="icons/icon-192.png" alt="">
      <h1>Shabira Homestay</h1>
      <p>${t('appSub')}</p>
      <div class="login-mini" aria-hidden="true"><i></i><i></i><i class="free"></i><i></i></div>
    </div>
    <div class="login-card">
      ${langSwitch()}
      ${demo ? `
        <p class="notice">${t('notConfigured')}</p>
        <button type="button" class="btn primary block" id="demo-login">${t('openDemo')}</button>
      ` : `
        <form id="login-form" novalidate>
          <div class="field"><label for="email">${t('email')}</label>
            <input id="email" type="email" autocomplete="username" inputmode="email" required></div>
          <div class="field"><label for="password">${t('password')}</label>
            <input id="password" type="password" autocomplete="current-password" required></div>
          <p class="login-err" id="login-err" role="alert" hidden></p>
          <button type="submit" class="btn primary block" id="login-btn">${t('login')}</button>
          <p class="muted">${t('stayLoggedIn')}</p>
        </form>
      `}
    </div>
  </div>`;
}

function viewHome() {
  const td = today();
  const tm = addDays(td, 1);
  const banners = state.bookings.filter((b) => b.checkIn === tm).map((b) => `<div class="banner">
      ${icon('bell')}
      <div class="txt"><b>${esc(t('tomorrowTitle', { name: b.name }))}</b>
        <span><i aria-hidden="true"></i>${esc(t('tomorrowSub', { n: b.guests, when: b.arrival ? '~' + b.arrival : t('anyTime') }))}</span></div>
      <a class="btn small primary" href="${esc(gcalLink(b))}" target="_blank" rel="noopener">${t('remindMe')}</a>
    </div>`).join('');
  const start = mondayOf(td);
  const days = Array.from({ length: 14 }, (_, i) => addDays(start, i));
  const a = dayRows(td);
  const b = dayRows(tm);
  let next = '';
  if (!a.hasMoves && !b.hasMoves) {
    const n = state.bookings.filter((x) => x.checkIn > tm).sort((x, y) => x.checkIn.localeCompare(y.checkIn))[0];
    next = n
      ? `<button type="button" class="next-line" data-open="${esc(n.id)}">${icon('calendar')}<span>${esc(t('nextLabel'))}: <b>${esc(n.name)}</b>, ${esc(fmtDay(n.checkIn))}</span></button>`
      : `<p class="next-line">${t('noUpcoming')}</p>`;
  }
  const keepSel = state.calSel;
  state.calSel = null; // the strip shows no selection
  const strip = dayGrid(days, { draw: state.drawMonth });
  state.calSel = keepSel;
  state.drawMonth = false;
  return `${banners}
    <div class="section-head"><h2>${t('twoWeeks')}</h2><span>${esc(fmtLong(td))}</span></div>
    ${strip}
    <div class="section-head"><h2>${t('today')}</h2><span>${esc(fmtDay(td))}</span></div>
    ${a.html || `<p class="empty">${t('nothingDay')}</p>`}
    <div class="section-head"><h2>${t('tomorrow')}</h2><span>${esc(fmtDay(tm))}</span></div>
    ${b.html || `<p class="empty">${t('nothingDay')}</p>`}
    ${next}`;
}

function viewCalendar() {
  const [y, m] = state.calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // Monday first
  const days = Array(offset).fill(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(`${y}-${pad(m)}-${pad(d)}`);
  while (days.length % 7) days.push(null);
  const sel = state.calSel;
  const staying = state.bookings.filter((b) => b.checkIn <= sel && b.checkOut > sel);
  const leaving = state.bookings.filter((b) => b.checkOut === sel);
  let detail = leaving.map((b) => guestRow(b, 'out')).join('') + staying.map((b) => guestRow(b, b.checkIn === sel ? 'in' : 'stay')).join('');
  detail = detail ? `<div class="rows">${detail}</div>` : '';
  if (!staying.length) {
    detail += `<p class="empty" style="margin-top:${detail ? 8 : 0}px">${t('free')}</p>
      <button type="button" class="btn block" style="margin-top:10px" data-add-date="${sel}">${icon('plus')}${t('addForDate')}</button>`;
  }
  const monthName = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(first);
  const grid = dayGrid(days, { month: state.calMonth, draw: state.drawMonth });
  state.drawMonth = false;
  const showToday = state.calMonth !== today().slice(0, 7) || sel !== today();
  return `<div class="cal-head">
      <h1>${esc(monthName)}</h1>
      ${showToday ? `<button type="button" class="today-btn" id="go-today">${t('today')}</button>` : ''}
      <button type="button" class="icon-btn" data-month="-1" aria-label="${esc(t('prevMonth'))}">${icon('left')}</button>
      <button type="button" class="icon-btn" data-month="1" aria-label="${esc(t('nextMonth'))}">${icon('right')}</button>
    </div>
    ${grid}
    ${legend()}
    <div class="section-head"><h2>${esc(fmtLong(sel))}</h2></div>
    ${detail}`;
}

function viewList() {
  const td = today();
  const upcoming = state.bookings.filter((b) => b.checkOut >= td).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const past = state.bookings.filter((b) => b.checkOut < td).sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  const groups = (list, isPast) => {
    let out = '';
    let cur = '';
    list.forEach((b) => {
      const mk = b.checkIn.slice(0, 7);
      if (mk !== cur) {
        if (cur) out += '</div>';
        cur = mk;
        const name = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(parseDay(mk + '-01'));
        const count = list.filter((x) => x.checkIn.slice(0, 7) === mk).length;
        out += `<div class="section-head"><h2 style="text-transform:capitalize">${esc(name)}</h2><span>${esc(t('staysTotal', { n: count }))}</span></div><div class="rows">`;
      }
      out += listRow(b, isPast);
    });
    return out + (cur ? '</div>' : '');
  };
  return `${upcoming.length ? groups(upcoming, false) : `<div class="section-head"><h2>${t('upcoming')}</h2></div><p class="empty">${t('noUpcoming')}</p>`}
    ${past.length ? `<button type="button" class="btn block ghost" id="toggle-past" style="margin-top:24px">${state.showPast ? t('hidePast') : t('showPast')} (${past.length})</button>` : ''}
    ${state.showPast && past.length ? `<div class="section-head"><h2>${t('past')}</h2></div>${groups(past, true)}` : ''}`;
}

function viewDetail(b) {
  const td = today();
  const n = nights(b.checkIn, b.checkOut);
  let kind = null;
  if (b.checkIn === td) kind = ['in', t('checkIn') + ' · ' + t('today')];
  else if (b.checkOut === td) kind = ['out', t('checkOut') + ' · ' + t('today')];
  else if (b.checkIn < td && b.checkOut > td) kind = ['stay', t('staying')];
  const fact = (ic, k, v) => `<div class="fact">${icon(ic)}<div><div class="k">${k}</div><div class="v">${v}</div></div></div>`;
  const facts = [
    fact('users', t('guestsLabel'), esc(t('guests', { n: b.guests }))),
    fact('clock', t('arrivalLabel'), b.arrival ? esc('~' + b.arrival) : `<span class="muted">${t('noArrival')}</span>`),
    b.phone ? fact('whatsapp', t('phoneLabel'), esc(b.phone)) : '',
    b.notes ? fact('note', t('notesLabel'), esc(b.notes)) : '',
  ].join('');
  const actions = [
    b.phone ? `<a class="btn wa" href="${waLink(b)}" target="_blank" rel="noopener">${icon('whatsapp')}WhatsApp</a>` : '',
    b.checkIn >= td ? `<a class="btn" href="${esc(gcalLink(b))}" target="_blank" rel="noopener">${icon('calPlus')}${t('remindMe')}</a>` : '',
    `<button type="button" class="btn ghost wide" data-edit="${esc(b.id)}">${icon('edit')}${t('edit')}</button>`,
  ].filter(Boolean);
  if (actions.length === 2) actions[1] = actions[1].replace(' wide', '');
  return `<div class="detail-head">
      <h1>${esc(b.name)}</h1>
      ${kind ? `<span class="chip ${kind[0]}">${esc(kind[1])}</span>` : ''}
    </div>
    <div class="stay-strip">
      <div class="end"><small>${t('checkIn')}</small><b>${esc(fmtShort(b.checkIn))}</b><span>${esc(fmt(b.checkIn, { weekday: 'long' }))}</span></div>
      <div class="mid">${esc(nightsText(n))}</div>
      <div class="end"><small>${t('checkOut')}</small><b>${esc(fmtShort(b.checkOut))}</b><span>${esc(fmt(b.checkOut, { weekday: 'long' }))}</span></div>
    </div>
    <div class="facts">${facts}</div>
    <div class="actions">${actions.join('')}</div>`;
}

function viewForm(b) {
  const isEdit = Boolean(b.id);
  const f = (id, label, input) => `<div class="field" data-field="${id}"><label for="f-${id}">${label}</label>${input}<div class="err" hidden></div></div>`;
  const opt = (s) => `${s} <span>(${t('optional')})</span>`;
  return `<form id="booking-form" novalidate>
      <div class="form-card">
        ${f('name', t('guestName'), `<input id="f-name" name="name" autocomplete="off" autocapitalize="words" value="${esc(b.name)}">`)}
        ${f('phone', opt(t('phone')), `<input id="f-phone" name="phone" type="tel" inputmode="tel" placeholder="0812 3456 7890" value="${esc(b.phone)}">`)}
      </div>
      <div class="form-card">
        <div class="row2">
          ${f('checkIn', t('checkIn'), `<input id="f-checkIn" name="checkIn" type="date" value="${esc(b.checkIn)}">`)}
          ${f('checkOut', t('checkOut'), `<input id="f-checkOut" name="checkOut" type="date" value="${esc(b.checkOut)}">`)}
        </div>
        <div class="nights-sum" id="nights-sum" aria-live="polite"></div>
        <div class="clash" id="clash" role="alert" hidden></div>
      </div>
      <div class="form-card">
        <div class="row2">
          ${f('guests', t('guestCount'), `<div class="stepper">
            <button type="button" data-step="-1" aria-label="${esc(t('fewerGuests'))}">${icon('minus')}</button>
            <input id="f-guests" name="guests" type="number" inputmode="numeric" min="1" value="${esc(b.guests)}">
            <button type="button" data-step="1" aria-label="${esc(t('moreGuests'))}">${icon('plus')}</button></div>`)}
          ${f('arrival', opt(t('arrivalTime')), `<input id="f-arrival" name="arrival" type="time" value="${esc(b.arrival)}">`)}
        </div>
        ${f('notes', opt(t('notes')), `<textarea id="f-notes" name="notes" placeholder="${esc(t('notesPh'))}">${esc(b.notes)}</textarea>`)}
      </div>
      ${isEdit ? `<div class="delete-row"><button type="button" class="btn danger" id="delete">${icon('trash')}${t('delete')}</button></div>` : ''}
      <div class="save-bar"><button type="submit" class="btn primary block">${t('save')}</button></div>
    </form>`;
}

/* ---------- Form logic ---------- */
let draftId = null;

function readForm() {
  const fd = new FormData($('#booking-form'));
  return {
    id: draftId || undefined,
    name: String(fd.get('name') || '').trim(),
    phone: String(fd.get('phone') || '').trim(),
    checkIn: String(fd.get('checkIn') || ''),
    checkOut: String(fd.get('checkOut') || ''),
    guests: Number(fd.get('guests')),
    arrival: String(fd.get('arrival') || ''),
    notes: String(fd.get('notes') || '').trim(),
  };
}

function updateClash() {
  const b = readForm();
  const ok = b.checkIn && b.checkOut && b.checkOut > b.checkIn;
  const sum = $('#nights-sum');
  sum.textContent = ok ? nightsText(nights(b.checkIn, b.checkOut)) : '';
  sum.classList.toggle('none', !ok);
  const el = $('#clash');
  const c = ok ? findClash(b, state.bookings) : null;
  el.hidden = !c;
  sum.classList.toggle('bad', Boolean(c));
  if (c) el.innerHTML = `${icon('alert')}<span>${esc(t('clash', { name: c.name, range: range(c) }))}</span>`;
  const g = $('#f-guests');
  const minus = $('[data-step="-1"]');
  if (g && minus) minus.disabled = !(Number(g.value) > 1);
  return c;
}

function setErr(field, msg) {
  const wrap = $(`[data-field="${field}"]`);
  const e = $('.err', wrap);
  wrap.classList.toggle('bad', Boolean(msg));
  e.hidden = !msg;
  e.textContent = msg || '';
}

function validate(b) {
  const errs = {};
  if (!b.name) errs.name = t('errName');
  const digits = b.phone.replace(/\D/g, '');
  if (b.phone && (digits.length < 8 || digits.length > 15)) errs.phone = t('errPhone');
  if (!b.checkIn) errs.checkIn = t('errCheckIn');
  if (!b.checkOut) errs.checkOut = t('errCheckOut');
  else if (b.checkIn && b.checkOut <= b.checkIn) errs.checkOut = t('errOrder');
  if (!Number.isInteger(b.guests) || b.guests < 1) errs.guests = t('errGuests');
  if (!errs.checkIn && !errs.checkOut && findClash(b, state.bookings)) errs.checkIn = t('errClash');
  ['name', 'phone', 'checkIn', 'checkOut', 'guests'].forEach((k) => setErr(k, errs[k]));
  return Object.keys(errs);
}

/* ---------- Router ---------- */
function currentRoute() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: name || 'home', arg };
}

function go(hash, replace = false) {
  if (replace) location.replace('#' + hash);
  else location.hash = hash;
}

// The in-app back arrow: step back in history when we came from inside the app.
function goBack() {
  const { name, arg } = currentRoute();
  const target = name === 'edit' ? 'booking/' + arg : state.lastView;
  if (state.hops > 0) history.back();
  else go(target, true);
}

function render() {
  const view = $('#view');
  if (!state.store) return;
  if (!state.user) {
    renderChrome(null);
    view.className = '';
    view.innerHTML = viewLogin();
    return;
  }
  view.className = 'view';
  const { name, arg } = currentRoute();

  if (name === 'booking') {
    const b = state.bookings.find((x) => x.id === arg);
    if (!b) { if (state.loaded) go(state.lastView, true); return; }
    renderChrome(null, t('bookingTitle'));
    view.innerHTML = viewDetail(b);
    view.dataset.route = location.hash;
    return;
  }

  if (name === 'add' || name === 'edit') {
    let b;
    if (name === 'edit') {
      b = state.bookings.find((x) => x.id === arg);
      if (!b) {
        if (state.loaded) go(state.lastView, true);
        else view.innerHTML = '';
        return;
      }
    } else {
      const start = /^\d{4}-\d{2}-\d{2}$/.test(arg || '') ? arg : today();
      b = { name: '', phone: '', checkIn: start, checkOut: addDays(start, 1), guests: 2, arrival: '', notes: '' };
    }
    renderChrome(name === 'add' ? 'add' : null, name === 'edit' ? t('editTitle') : t('addTitle'));
    // Don't wipe a form the owner is typing in when data refreshes in the background.
    if ($('#booking-form') && draftId === (b.id || null) && view.dataset.route === location.hash) { updateClash(); return; }
    draftId = b.id || null;
    view.innerHTML = viewForm(b);
    view.dataset.route = location.hash;
    updateClash();
    if (name === 'add') $('#f-name')?.focus({ preventScroll: true });
    return;
  }

  renderChrome(name);
  if (view.dataset.route !== location.hash) window.scrollTo(0, 0);
  view.dataset.route = location.hash;
  state.lastView = ['home', 'calendar', 'list'].includes(name) ? name : 'home';
  if (name === 'calendar') view.innerHTML = viewCalendar();
  else if (name === 'list') view.innerHTML = viewList();
  else view.innerHTML = viewHome();
}

/* ---------- Events ---------- */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button, a, [data-open]');
  if (!el) return;

  if (el.dataset.lang) { setLang(el.dataset.lang); render(); return; }
  if (el.dataset.nav) { if (el.dataset.nav === 'calendar') state.drawMonth = true; go(el.dataset.nav); return; }
  if ('back' in el.dataset) { goBack(); return; }
  if (el.id === 'logout') { if (confirm(t('logoutConfirm'))) { await state.store.logout(); go('home', true); } return; }
  if (el.id === 'demo-login') { state.store.login(); return; }
  if (el.tagName === 'A') return; // WhatsApp / Google Calendar links open normally
  if (el.dataset.edit) { go('edit/' + el.dataset.edit); return; }
  if (el.dataset.open) { go('booking/' + el.dataset.open); return; }
  if (el.dataset.step) {
    const g = $('#f-guests');
    g.value = Math.max(1, (Number(g.value) || 0) + Number(el.dataset.step));
    setErr('guests', '');
    updateClash();
    return;
  }
  if (el.dataset.day) {
    const ds = el.dataset.day;
    const fromStrip = currentRoute().name === 'home';
    state.calSel = ds;
    if (state.calMonth !== ds.slice(0, 7)) { state.calMonth = ds.slice(0, 7); state.drawMonth = true; }
    if (fromStrip) { state.drawMonth = true; go('calendar'); } else render();
    return;
  }
  if (el.dataset.month) {
    const [y, m] = state.calMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + Number(el.dataset.month), 1);
    state.calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    state.calSel = state.calMonth === today().slice(0, 7) ? today() : `${state.calMonth}-01`;
    state.drawMonth = true;
    render();
    return;
  }
  if (el.id === 'go-today') {
    if (state.calMonth !== today().slice(0, 7)) state.drawMonth = true;
    state.calMonth = today().slice(0, 7);
    state.calSel = today();
    render();
    return;
  }
  if (el.dataset.addDate) { go('add/' + el.dataset.addDate); return; }
  if (el.id === 'toggle-past') { state.showPast = !state.showPast; render(); return; }
  if (el.id === 'delete') {
    const b = state.bookings.find((x) => x.id === draftId);
    if (b && confirm(t('deleteConfirm', { name: b.name }))) {
      state.store.remove(b.id);
      toast(t('deleted'));
      go(state.lastView, true);
    }
  }
});

// Guest rows are focusable: Enter opens them like a link.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const row = e.target.closest?.('[data-open]');
  if (row && e.target === row) { e.preventDefault(); go('booking/' + row.dataset.open); }
});

document.addEventListener('input', (e) => {
  if (!e.target.closest('#booking-form')) return;
  const field = e.target.closest('[data-field]');
  if (field) setErr(field.dataset.field, '');
  if (e.target.name === 'checkIn') {
    // Keep check-out after check-in when the owner moves the check-in date.
    const out = $('#f-checkOut');
    if (e.target.value && (!out.value || out.value <= e.target.value)) out.value = addDays(e.target.value, 1);
  }
  updateClash();
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (e.target.id === 'booking-form') {
    const b = readForm();
    if (validate(b).length) { $('.field.bad input, .field.bad textarea')?.focus(); return; }
    const clean = { ...b };
    if (!clean.id) delete clean.id;
    const id = state.store.save(clean);
    toast(t('saved'));
    if (state.lastView === 'calendar') { state.calMonth = b.checkIn.slice(0, 7); state.calSel = b.checkIn; state.drawMonth = true; }
    if (b.id && state.hops > 0) history.back();
    else go(id ? 'booking/' + id : state.lastView, true);
  }
  if (e.target.id === 'login-form') {
    const btn = $('#login-btn');
    const err = $('#login-err');
    err.hidden = true;
    btn.disabled = true;
    btn.textContent = t('loggingIn');
    try {
      await state.store.login($('#email').value.trim(), $('#password').value);
    } catch (ex) {
      err.textContent = ex?.code === 'auth/network-request-failed' ? t('loginOffline') : t('loginFailed');
      err.hidden = false;
      btn.disabled = false;
      btn.textContent = t('login');
    }
  }
});

window.addEventListener('hashchange', () => { state.hops++; render(); });
window.addEventListener('online', renderSync);
window.addEventListener('offline', renderSync);
// If the app stays open past midnight, "today" changes: re-render when it comes back to the front.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('#booking-form')) render(); });

/* ---------- Start ---------- */
async function boot() {
  setLang(getLang());
  const view = $('#view');
  try {
    state.store = await createStore();
  } catch (err) {
    console.error(err);
    view.innerHTML = `<p class="notice">${t('loadFailed')}</p>
      <button type="button" class="btn primary block" onclick="location.reload()">${t('retry')}</button>`;
    return;
  }
  state.store.onError = (err) => { console.error(err); toast(t('saveError')); };
  state.store.onAuth((user) => {
    state.user = user;
    state.bookings = [];
    state.loaded = false;
    state.drawMonth = true;
    if (user) {
      state.store.subscribe((list, pending) => {
        state.bookings = list.filter((b) => b.checkIn && b.checkOut);
        state.pending = pending;
        state.loaded = true;
        render();
      });
    }
    render();
  });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(console.error));
}

boot();

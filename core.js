'use strict';
/* Core: helpers, storage, profiles, PIN lock, modal, tooltip, router */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const dayIdx = d => (d.getDay() + 6) % 7;
const weekStart = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - dayIdx(x)); return x; };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const fmtDate = d => d.getDate() + ' ' + MON[d.getMonth()];
const fmtDur = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad(s % 60); };
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };

const IC = {
  today: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  plan: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  lib: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg>',
  yoga: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><path d="M12 8v5M12 13l-5 5M12 13l5 5M5 11l7 2 7-2"/></svg>',
  prog: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
  gym: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 7v10M18 7v10M2.5 10v4M21.5 10v4M6 12h12"/></svg>',
  yg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="5" r="1.6"/><path d="M12 9v5M12 14l-5 5M12 14l5 5M5 11l7 3 7-3"/></svg>',
  ck: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ckb: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  play: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
  prev: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
  next: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5l11 7L4 19z"/></svg>',
};

/* ---------- storage (IndexedDB, falling back to localStorage) ---------- */
const kv = {
  db: null,
  open() {
    return new Promise(res => {
      try {
        const r = indexedDB.open('ironmat', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => { this.db = r.result; res(); };
        r.onerror = () => res();
      } catch (e) { res(); }
    });
  },
  get(k) {
    return new Promise(res => {
      if (!this.db) { try { res(JSON.parse(localStorage.getItem('ironmat.' + k))); } catch (e) { res(null); } return; }
      const q = this.db.transaction('kv').objectStore('kv').get(k);
      q.onsuccess = () => res(q.result ?? null);
      q.onerror = () => res(null);
    });
  },
  set(k, v) {
    return new Promise(res => {
      if (!this.db) { try { localStorage.setItem('ironmat.' + k, JSON.stringify(v)); } catch (e) {} res(); return; }
      const t = this.db.transaction('kv', 'readwrite');
      t.objectStore('kv').put(v, k);
      t.oncomplete = () => res();
      t.onerror = () => res();
    });
  },
};
let DB = { v: 1, profiles: [], prefs: { sound: true, voice: false } };
const save = () => kv.set('db', DB);
let _st; const saveSoon = () => { clearTimeout(_st); _st = setTimeout(save, 350); };

/* ---------- global state ---------- */
let cur = null;           // unlocked profile
let EX = [], EXMAP = {};  // exercise dataset
const ui = { tab: 'today', selDay: null, lib: { q: '', m: '', e: 'my', lv: '', c: 'strength', n: 30 }, yseg: 'flows', pick: { q: '', e: 'my', m: '' } };
const A = {};  // click actions   (data-act)
const I = {};  // input handlers  (data-inp)

/* ---------- toast / modal / overlay / tooltip ---------- */
let _tt;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(_tt); _tt = setTimeout(() => t.hidden = true, 2600);
}
function modal(html, full = false) {
  const m = $('#modal');
  m.innerHTML = `<div class="scrim" data-act="close"></div><div class="sheet ${full ? 'full' : ''}" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  m.hidden = false; document.body.classList.add('nolock');
}
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; if ($('#overlay').hidden) document.body.classList.remove('nolock'); }
function openOverlay(html) { const o = $('#overlay'); o.innerHTML = html; o.hidden = false; document.body.classList.add('nolock'); }
function closeOverlay() { const o = $('#overlay'); o.hidden = true; o.innerHTML = ''; if ($('#modal').hidden) document.body.classList.remove('nolock'); }
A.close = () => closeModal();

function showTip(el) {
  const t = $('#tip'); t.textContent = el.dataset.tip; t.hidden = false;
  const r = el.getBoundingClientRect(), tr = t.getBoundingClientRect();
  let x = r.left + r.width / 2 - tr.width / 2; x = Math.max(8, Math.min(innerWidth - tr.width - 8, x));
  let y = r.top - tr.height - 8; if (y < 8) y = r.bottom + 8;
  t.style.left = x + 'px'; t.style.top = y + 'px';
}
const hideTip = () => { $('#tip').hidden = true; };
document.addEventListener('pointerover', e => { const el = e.target.closest?.('[data-tip]'); if (el && e.pointerType === 'mouse') showTip(el); });
document.addEventListener('pointerout', e => { if (e.target.closest?.('[data-tip]') && e.pointerType === 'mouse') hideTip(); });
document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-tip]'); if (el) showTip(el); });
document.addEventListener('focusout', hideTip);
document.addEventListener('pointerdown', e => { const el = e.target.closest?.('[data-tip]'); if (el && e.pointerType !== 'mouse') { showTip(el); setTimeout(hideTip, 2200); } else hideTip(); });
addEventListener('scroll', hideTip, true);
/* demo images: fall back to a second CDN, then hide */
document.addEventListener('error', e => {
  const im = e.target; if (!(im instanceof HTMLImageElement) || !im.closest('.demo')) return;
  if (!im.dataset.alt && im.src.startsWith(IMG)) { im.dataset.alt = '1'; im.src = IMG2 + im.src.slice(IMG.length); }
  else im.style.visibility = 'hidden';
}, true);

/* click + input + enter dispatch */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = A[el.dataset.act];
  if (f) { f(el, e); }
});
document.addEventListener('input', e => { const el = e.target; const f = el.dataset && el.dataset.inp && I[el.dataset.inp]; if (f) f(el, e); });
document.addEventListener('change', e => { const el = e.target; const f = el.dataset && el.dataset.chg && I[el.dataset.chg]; if (f) f(el, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset && e.target.dataset.enter) { e.preventDefault(); $(`[data-act="${e.target.dataset.enter}"]`)?.click(); }
  if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
});

/* ---------- misc helpers ---------- */
function md(text) {
  const lines = esc(text).split(/\r?\n/); let out = '', ul = false;
  const inl = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
  for (const l of lines) {
    const m = l.match(/^\s*[-*•]\s+(.*)/) || l.match(/^\s*\d+[.)]\s+(.*)/);
    if (m) { if (!ul) { out += '<ul>'; ul = true; } out += `<li>${inl(m[1])}</li>`; }
    else { if (ul) { out += '</ul>'; ul = false; } if (l.trim()) out += `<p>${inl(l.replace(/^#+\s*/, ''))}</p>`; }
  }
  return out + (ul ? '</ul>' : '');
}
let actx = null;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }
function beep(f = 880, ms = 140, vol = .25) {
  if (!DB.prefs.sound || !actx) return;
  try { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.value = vol; o.connect(g); g.connect(actx.destination); o.start(); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + ms / 1000); o.stop(actx.currentTime + ms / 1000 + .02); } catch (e) {}
}
function speak(t) {
  if (!DB.prefs.voice || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = .95; speechSynthesis.speak(u); } catch (e) {}
}

/* ---------- PIN hashing + lock ---------- */
async function hashPin(pin, salt) {
  try {
    if (crypto?.subtle) {
      const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
      const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256);
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  let h = 2166136261; for (const c of salt + ':' + pin) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return 'f' + (h >>> 0).toString(16);
}
const tries = {};
function pinModal(p) {
  modal(`<h2>Hi ${esc(p.name)}</h2><p class="mute">Enter your PIN to open this profile.</p>
    <input id="pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="PIN" aria-label="PIN" data-enter="unlock">
    <div class="err" id="pinerr" role="alert"></div>
    <div class="row" style="margin-top:16px"><button class="btn pri grow" data-act="unlock" data-id="${p.id}">Unlock</button><button class="btn" data-act="close">Cancel</button></div>`);
  setTimeout(() => $('#pin')?.focus(), 60);
}
A.pickProfile = el => { const p = DB.profiles.find(x => x.id === el.dataset.id); if (p) pinModal(p); };
A.unlock = async el => {
  const p = DB.profiles.find(x => x.id === el.dataset.id), err = $('#pinerr'); if (!p) return;
  const t = tries[p.id] || (tries[p.id] = { n: 0, until: 0 });
  if (Date.now() < t.until) { err.textContent = `Too many tries. Wait ${Math.ceil((t.until - Date.now()) / 1000)} seconds.`; return; }
  const pin = $('#pin').value.trim();
  if (await hashPin(pin, p.salt) === p.pin) {
    t.n = 0; closeModal(); cur = p; sessionStorage.setItem('im.unlocked', p.id); DB.last = p.id; save();
    ui.tab = 'today'; ui.selDay = null; renderApp(); resumeCheck();
  } else {
    t.n++; if (t.n >= 5) { t.until = Date.now() + 30000; t.n = 0; err.textContent = 'Too many tries. Try again in 30 seconds.'; }
    else err.textContent = 'That PIN is not right.';
    $('#pin').value = ''; $('#pin').focus();
  }
};
function lockNow() {
  cur = null; sessionStorage.removeItem('im.unlocked'); closeModal(); closeOverlay(); stopTimers?.(); renderApp();
}
A.lock = () => lockNow();
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenAt = Date.now();
  else if (cur && hiddenAt && Date.now() - hiddenAt > 5 * 60e3 && $('#overlay').hidden) lockNow();
});

/* ---------- rendering shell ---------- */
function renderTop() {
  $('#top').innerHTML = cur
    ? `<button class="who" data-act="menu" aria-label="Profile menu for ${esc(cur.name)}"><span class="avatar">${esc(cur.name[0].toUpperCase())}</span><span class="grow"><b>${esc(cur.name)}</b></span></button><span class="grow"></span><span class="brand">Iron &amp; Mat</span>`
    : `<span class="brand">Iron &amp; Mat</span>`;
}
const NAV = [['today', 'Today', IC.today], ['plan', 'Plan', IC.plan], ['library', 'Exercises', IC.lib], ['yoga', 'Yoga', IC.yoga], ['progress', 'Progress', IC.prog]];
function renderNav() {
  $('#nav .in').innerHTML = NAV.map(([id, l, ic]) => `<button data-act="tab" data-t="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}><span class="ic">${ic}</span>${l}</button>`).join('');
}
function renderApp() {
  renderTop();
  if (!cur) { $('#nav').hidden = true; renderPicker(); return; }
  $('#nav').hidden = false; renderNav(); renderTab();
}
function renderTab() {
  const v = { today: viewToday, plan: viewPlan, library: viewLibrary, yoga: viewYoga, progress: viewProgress }[ui.tab];
  $('#main').innerHTML = v();
  if (ui.tab === 'library') renderLibList();
}
A.tab = el => { ui.tab = el.dataset.t; renderApp(); window.scrollTo(0, 0); };

function renderPicker() {
  const ps = DB.profiles;
  $('#main').innerHTML = `<div class="picker">
    <h1>${ps.length ? "Who's training?" : 'Iron &amp; Mat'}</h1>
    <p class="mute">${ps.length ? 'Pick a profile and enter its PIN.' : 'Gym and yoga plans made for one person at a time. Each profile has its own PIN, plan and progress. Everything stays on this device.'}</p>
    <div>${ps.map(p => `<button class="tile" data-act="pickProfile" data-id="${p.id}"><span class="avatar lg">${esc(p.name[0].toUpperCase())}</span><span class="grow"><b style="font-size:1.15rem">${esc(p.name)}</b><br><span class="mute sm">${p.sessions.length} sessions logged</span></span></button>`).join('')}</div>
    <button class="btn ${ps.length ? '' : 'pri'} full" data-act="newProfile">${ps.length ? 'Add a profile' : 'Create the first profile'}</button>
    ${ps.length ? '<button class="link" data-act="importBackup">Restore a backup file</button>' : ''}
  </div>`;
}

/* ---------- profile form ---------- */
const chipGroup = (g, list, sel) => `<div class="chips" data-group="${g}">${list.map(([v, l]) => `<button type="button" class="chip" data-act="chip" data-v="${v}" aria-pressed="${sel.includes(v)}">${esc(l)}</button>`).join('')}</div>`;
A.chip = el => { el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'); };
const opts = (list, v) => list.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('');
function profileForm(p) {
  const n = !p; p = p || { name: '', age: '', level: 'beginner', goal: 'general', focus: [], limits: [], equipment: ['mat'], days: 3, mins: 45, yoga: 1 };
  modal(`<h2>${n ? 'New profile' : 'Edit profile'}</h2>
  <form id="pf" onsubmit="return false" autocomplete="off">
  <div class="two"><label class="f">Name<input type="text" id="pf-name" value="${esc(p.name)}" maxlength="24"></label>
  <label class="f">Age<input type="number" id="pf-age" inputmode="numeric" min="10" max="90" value="${esc(p.age)}"></label></div>
  <label class="f">PIN (4 to 8 digits)<span class="hint">${n ? 'Keeps this profile private on this device.' : 'Leave empty to keep the current PIN.'}</span><input type="password" id="pf-pin" inputmode="numeric" maxlength="8" autocomplete="new-password"></label>
  <div class="two"><label class="f">Experience<select id="pf-level">${opts([['beginner', 'Beginner'], ['intermediate', 'Some experience'], ['advanced', 'Advanced']], p.level)}</select></label>
  <label class="f">Main goal<select id="pf-goal">${opts(GOALS, p.goal)}</select></label></div>
  <label class="f">Areas to focus on<span class="hint">Pick any. They get extra work each week.</span></label>${chipGroup('focus', FOCUS.map(f => [f.id, f.label]), p.focus)}
  <div class="two"><label class="f">Gym days per week<select id="pf-days">${opts([2, 3, 4, 5, 6].map(x => [x, x]), p.days)}</select></label>
  <label class="f">Yoga days per week<select id="pf-yoga">${opts([0, 1, 2, 3, 4].map(x => [x, x]), p.yoga)}</select></label></div>
  <label class="f">Minutes per gym session<select id="pf-mins">${opts([20, 30, 45, 60, 75].map(x => [x, x + ' min']), p.mins)}</select></label>
  <label class="f">What do you have?<span class="hint">Plans only use equipment you tick. Bodyweight moves are always included.</span></label>
  ${chipGroup('equipment', EQUIP.map(q => [q.id, q.label]), p.equipment)}
  <div class="row" style="margin-top:8px"><button type="button" class="link" data-act="eqAll">Full gym</button><button type="button" class="link" data-act="eqNone">Bodyweight only</button></div>
  <label class="f">Anything to go easy on?<span class="hint">Exercises that load these areas are left out.</span></label>${chipGroup('limits', LIMITS.map(l => [l.id, l.label]), p.limits)}
  <p class="mute sm" style="margin-top:12px">This app gives general fitness suggestions, not medical advice. If you have an injury or health condition, check with a doctor first.</p>
  <div class="err" id="pf-err" role="alert"></div>
  <div class="row" style="margin-top:14px"><button class="btn pri grow" data-act="saveProfile" data-id="${n ? '' : p.id}">${n ? 'Create profile' : 'Save changes'}</button><button class="btn" data-act="close">Cancel</button></div>
  </form>`, true);
}
A.newProfile = () => profileForm(null);
A.editProfile = () => profileForm(cur);
A.eqAll = () => $$('[data-group=equipment] .chip').forEach(c => c.setAttribute('aria-pressed', 'true'));
A.eqNone = () => $$('[data-group=equipment] .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.v === 'mat' ? 'true' : 'false'));
const grp = g => $$(`[data-group=${g}] .chip[aria-pressed=true]`).map(c => c.dataset.v);
A.saveProfile = async el => {
  const err = $('#pf-err'), id = el.dataset.id, name = $('#pf-name').value.trim(), age = parseInt($('#pf-age').value, 10), pin = $('#pf-pin').value.trim();
  if (!name) return err.textContent = 'Add a name.';
  if (!(age >= 10 && age <= 90)) return err.textContent = 'Enter an age between 10 and 90.';
  if ((!id || pin) && !/^\d{4,8}$/.test(pin)) return err.textContent = 'The PIN must be 4 to 8 digits.';
  const f = {
    name, age, level: $('#pf-level').value, goal: $('#pf-goal').value, focus: grp('focus'), limits: grp('limits'), equipment: grp('equipment'),
    days: +$('#pf-days').value, yoga: +$('#pf-yoga').value, mins: +$('#pf-mins').value,
  };
  if (!id) {
    const salt = uid();
    const p = { id: uid(), salt, pin: await hashPin(pin, salt), ...f, weights: [], sessions: [], plan: null, active: null, key: '', model: 'gemini-2.5-flash', created: Date.now() };
    p.plan = buildPlan(p); DB.profiles.push(p); cur = p; DB.last = p.id; sessionStorage.setItem('im.unlocked', p.id);
    await save(); closeModal(); ui.tab = 'today'; renderApp(); toast('Profile ready. Your first plan is built.');
  } else {
    const keys = ['level', 'goal', 'days', 'yoga', 'mins', 'age'], changed = keys.some(k => cur[k] !== f[k]) || JSON.stringify(cur.focus) !== JSON.stringify(f.focus) || JSON.stringify(cur.equipment) !== JSON.stringify(f.equipment) || JSON.stringify(cur.limits) !== JSON.stringify(f.limits);
    Object.assign(cur, f); if (pin) cur.pin = await hashPin(pin, cur.salt);
    await save(); closeModal(); renderApp();
    if (changed) modal(`<h2>Rebuild your plan?</h2><p class="mute">Your details changed. Build a fresh weekly plan to match them.</p><div class="row" style="margin-top:14px"><button class="btn pri grow" data-act="rebuildNow">Rebuild plan</button><button class="btn" data-act="close">Keep current</button></div>`);
  }
};
A.rebuildNow = () => { cur.plan = buildPlan(cur); save(); closeModal(); ui.tab = 'plan'; renderApp(); toast('New plan built.'); };

/* ---------- profile menu, settings, backup ---------- */
A.menu = () => modal(`<h2>${esc(cur.name)}</h2>
  <ul class="list">
  <li><button class="pick" data-act="editProfile"><span class="grow"><span class="t">Edit profile and equipment</span><br><span class="s">Age, goals, focus areas, what you own</span></span></button></li>
  <li><button class="pick" data-act="settings"><span class="grow"><span class="t">Gemini key and sound</span><br><span class="s">${cur.key ? 'Key saved on this device' : 'Add your key for AI plans and coaching'}</span></span></button></li>
  <li><button class="pick" data-act="exportBackup"><span class="grow"><span class="t">Download backup</span><br><span class="s">Move this profile to another device</span></span></button></li>
  <li><button class="pick" data-act="importBackup"><span class="grow"><span class="t">Restore from backup</span></span></button></li>
  <li><button class="pick" data-act="lock"><span class="grow"><span class="t">Lock and switch profile</span></span></button></li>
  <li><button class="pick" data-act="deleteProfile"><span class="grow"><span class="t" style="color:var(--bad)">Delete this profile</span></span></button></li>
  </ul>`);
A.settings = () => modal(`<h2>Gemini and sound</h2>
  <label class="f">Your Gemini API key<span class="hint">Get a free key at aistudio.google.com. It is saved only on this device, only for this profile.</span><input type="password" id="st-key" value="${esc(cur.key)}" autocomplete="off" placeholder="AIza..."></label>
  <label class="f">Model<span class="hint">Use the model ID, like gemini-2.5-flash, not the display name. Tap the link below to list the IDs your key can use.</span><input type="text" id="st-model" value="${esc(cur.model || 'gemini-2.5-flash')}" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
  <button type="button" class="link" data-act="listModels">Find models available to my key</button>
  <div class="chips" id="st-models" style="margin-top:6px"></div>
  <label class="f"><span class="row"><input type="checkbox" id="st-sound" ${DB.prefs.sound ? 'checked' : ''} style="width:22px;height:22px"> Beeps in timers and yoga flows</span></label>
  <label class="f"><span class="row"><input type="checkbox" id="st-voice" ${DB.prefs.voice ? 'checked' : ''} style="width:22px;height:22px"> Spoken pose names in yoga flows</span></label>
  <div class="err" id="st-err"></div>
  <div class="row" style="margin-top:16px"><button class="btn pri grow" data-act="saveSettings">Save</button><button class="btn" data-act="testKey">Test key</button></div>`);
A.saveSettings = () => {
  cur.key = $('#st-key').value.trim(); cur.model = $('#st-model').value.trim() || 'gemini-2.5-flash';
  DB.prefs.sound = $('#st-sound').checked; DB.prefs.voice = $('#st-voice').checked; save(); closeModal(); toast('Saved'); renderTab();
};
A.testKey = async el => {
  const err = $('#st-err'); cur.key = $('#st-key').value.trim(); cur.model = $('#st-model').value.trim() || 'gemini-2.5-flash';
  err.style.color = 'var(--mute)'; err.textContent = 'Testing...';
  try { await gemini(cur, { prompt: 'Reply with the single word: ready' }); err.style.color = 'var(--ok)'; err.textContent = 'Key works.'; }
  catch (e) { err.style.color = 'var(--bad)'; err.textContent = e.message; }
};
A.listModels = async () => {
  const err = $('#st-err'), box = $('#st-models'), key = $('#st-key').value.trim();
  if (!key) { err.style.color = 'var(--bad)'; err.textContent = 'Paste your key first.'; return; }
  err.style.color = 'var(--mute)'; err.textContent = 'Looking up models...'; box.innerHTML = '';
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j?.error?.message || 'Google did not accept the key.');
    const ms = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && !/embed|image|tts|audio|live|vision|robotics|computer|thinking-exp/i.test(m.name))
      .map(m => m.name.replace(/^models\//, '')).sort((a, b) => (/flash/.test(b) - /flash/.test(a)) || b.localeCompare(a, undefined, { numeric: true }));
    err.textContent = ms.length ? 'Tap one to use it:' : 'No Gemini models found for this key.';
    box.innerHTML = ms.slice(0, 14).map(m => `<button type="button" class="chip" aria-pressed="false" data-act="useModel" data-v="${esc(m)}">${esc(m)}</button>`).join('');
  } catch (e) { err.style.color = 'var(--bad)'; err.textContent = e.message; }
};
A.useModel = el => { $('#st-model').value = el.dataset.v; $('#st-err').textContent = ''; $$('#st-models .chip').forEach(c => c.setAttribute('aria-pressed', c === el)); };
A.exportBackup = () => {
  const data = { ironmat: 1, exported: new Date().toISOString(), profile: { ...cur, key: '' } };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `ironmat-${cur.name.toLowerCase().replace(/\W+/g, '-')}-${ymd()}.json`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000); toast('Backup downloaded. Your Gemini key is not included.');
};
A.importBackup = () => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => {
    try {
      const j = JSON.parse(await inp.files[0].text()); const p = j.profile;
      if (j.ironmat !== 1 || !p?.id || !p.name || !Array.isArray(p.sessions) || !p.pin) throw 0;
      const i = DB.profiles.findIndex(x => x.id === p.id);
      if (i >= 0) { if (!confirm(`Replace the existing "${DB.profiles[i].name}" profile with this backup?`)) return; p.key = DB.profiles[i].key || ''; DB.profiles[i] = p; if (cur?.id === p.id) cur = p; }
      else { p.key = ''; DB.profiles.push(p); }
      await save(); closeModal(); renderApp(); toast('Backup restored. Unlock it with its PIN.');
    } catch (e) { toast('That file is not an Iron & Mat backup.'); }
  };
  inp.click();
};
A.deleteProfile = () => modal(`<h2>Delete ${esc(cur.name)}?</h2><p class="mute">This removes the profile, its plan and all logged sessions from this device. Download a backup first if you may want it back.</p><div class="row" style="margin-top:14px"><button class="btn warn grow" data-act="deleteYes">Delete profile</button><button class="btn" data-act="close">Cancel</button></div>`);
A.deleteYes = async () => { DB.profiles = DB.profiles.filter(p => p.id !== cur.id); await save(); lockNow(); toast('Profile deleted'); };

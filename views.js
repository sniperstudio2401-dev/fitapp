'use strict';
/* Views: Today, Plan, Exercises, Yoga, Progress */

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
function demo(e, cls = '') {
  const im = (e && e.images) || [];
  if (!im.length) return `<div class="demo ph ${cls}"></div>`;
  return `<div class="demo ${cls} ${im.length > 1 ? 'anim' : ''}" role="img" aria-label="${esc(e.name)} demonstration">${im.slice(0, 2).map((s, i) => `<img class="${i ? 'b' : 'a'}" src="${IMG + encodeURI(s)}" alt="" loading="lazy" decoding="async">`).join('')}</div>`;
}
const exName = id => EXMAP[id]?.name || id;
const conflict = (p, e) => p.limits.map(id => LIMITS.find(l => l.id === id)).find(l => l.re.test(e.name))?.label;
function equipOk(p, e) {
  const own = ownedSet(p), eq = e.equipment;
  if (eq === 'other') return p.equipment.includes('pullup') && /pull-?up|chin-?up|muscle-?up|hanging|inverted row/i.test(e.name);
  return own.has(eq);
}
const itemLine = i => i.t === 'ex' ? `${i.sets} sets of ${i.reps}` : `${i.mins} min`;
const sessOn = ds => cur.sessions.filter(s => s.date === ds);

/* ============ TODAY ============ */
function dayPanel(i) {
  const p = cur, d = p.plan?.days[i], ds = ymd(addDays(weekStart(new Date()), i)), logged = sessOn(ds);
  let h = '';
  if (!d) h = `<h2>No plan yet</h2><p class="mute">Build a weekly plan from your age, goals and equipment.</p><button class="btn pri" data-act="genLocal">Build my plan</button>`;
  else if (d.type === 'gym') {
    h = `<h2>${esc(d.name)}</h2><p class="mute">${d.items.filter(x => x.t === 'ex').length} exercises, about ${p.mins} minutes</p>
    <p class="sm" style="margin:8px 0 0"><b>Warm up.</b> ${esc(d.warm || '')}</p>
    <ul class="list" style="margin:8px 0 14px">${d.items.map(it => it.t === 'ex' ? `<li><button class="pick" data-act="exInfo" data-id="${esc(it.id)}">${demo(EXMAP[it.id], 'xs')}<span class="grow"><span class="t">${esc(exName(it.id))}</span><br><span class="s">${itemLine(it)}, rest ${it.rest} sec</span></span></button></li>` : `<li><span class="grow"><span class="t">${esc(it.name)}</span><br><span class="s">${it.mins} minutes</span></span></li>`).join('')}</ul>
    <button class="btn pri full" data-act="startDay" data-i="${i}">Start workout</button>`;
  } else if (d.type === 'yoga') {
    const f = FMAP[d.flow];
    h = `<h2>${esc(f.n)}</h2><p class="mute">${flowMins(f)} minutes, ${f.items.length} poses. ${esc(f.d)}</p>
    <ul class="list" style="margin:8px 0 14px">${f.items.slice(0, 5).map(([id]) => `<li><span class="grow"><span class="t">${esc(YMAP[id].n)}</span><br><span class="s">${esc(YMAP[id].s)}</span></span></li>`).join('')}${f.items.length > 5 ? `<li class="mute sm">and ${f.items.length - 5} more</li>` : ''}</ul>
    <button class="btn pri full" data-act="flowStart" data-id="${f.id}">Start flow</button>`;
  } else {
    h = `<h2>Rest day</h2><p class="mute">${esc(d.note || 'Let your body recover.')}</p>
    <div class="col" style="margin-top:12px"><button class="btn full" data-act="flowStart" data-id="wind">Easy wind-down flow</button><button class="btn full" data-act="startEmpty">Log a workout anyway</button></div>`;
  }
  if (logged.length) h += `<p class="sm mute" style="margin-top:14px">Logged this day: ${logged.map(s => esc(s.name) + ' (' + (s.mins || 0) + ' min)').join(', ')}</p>`;
  return `<div class="panel">${h}</div>`;
}
function viewToday() {
  const p = cur, now = new Date(), ti = dayIdx(now), sel = ui.selDay ?? ti, ws = weekStart(now);
  const strip = DS.map((d, i) => {
    const ty = p.plan?.days[i]?.type || 'rest', done = p.sessions.some(s => s.date === ymd(addDays(ws, i)));
    return `<button class="day ${ty} ${i === ti ? 'today' : ''}" data-act="selDay" data-i="${i}" aria-pressed="${i === sel}" aria-label="${DAYS[i]}, ${ty} day${done ? ', done' : ''}">${done ? `<span class="ck">${IC.ck}</span>` : ''}<span class="dn">${d}</span><span class="gl">${ty === 'gym' ? IC.gym : ty === 'yoga' ? IC.yg : ''}</span></button>`;
  }).join('');
  return `<section class="blk"><p class="mute" style="margin:0">Hi ${esc(p.name)}, ${fmtDate(now)}</p>
    <h1 class="hero-day">${DAYS[sel]}${sel === ti ? '' : ''}</h1>
    <div class="strip" role="group" aria-label="Week">${strip}</div>
    ${p.active ? `<button class="banner" data-act="wkOpen"><span class="grow">Resume ${esc(p.active.name)}</span><span>${p.active.entries.length} exercises</span></button>` : ''}
  </section>
  <section class="blk">${dayPanel(sel)}</section>
  <section class="blk"><h2>Something else</h2><div class="col"><button class="btn full" data-act="startEmpty">Start an empty workout</button><button class="btn full" data-act="goYoga">Pick a yoga flow</button></div></section>`;
}
A.selDay = el => { ui.selDay = +el.dataset.i; renderTab(); };
A.goYoga = () => { ui.tab = 'yoga'; renderApp(); window.scrollTo(0, 0); };
function resumeCheck() {}

/* ============ PLAN ============ */
function viewPlan() {
  const p = cur, pl = p.plan, ti = dayIdx(new Date());
  const days = pl ? pl.days.map((d, i) => {
    let body;
    if (d.type === 'gym') body = `<p class="sm mute" style="margin:0 0 4px">${esc(d.warm || '')}</p><ul class="list">${d.items.map((it, k) => it.t === 'ex' ? `<li>${demo(EXMAP[it.id], 'xs')}<button class="pick" style="min-height:0" data-act="exInfo" data-id="${esc(it.id)}"><span class="grow"><span class="t">${esc(exName(it.id))}</span><br><span class="s">${itemLine(it)}, rest ${it.rest} sec</span></span></button><span><button class="link sm" data-act="swap" data-d="${i}" data-k="${k}">Swap</button><br><button class="link sm" data-act="planDel" data-d="${i}" data-k="${k}">Remove</button></span></li>` : `<li><span class="grow"><span class="t">${esc(it.name)}</span><br><span class="s">${it.mins} minutes</span></span></li>`).join('')}</ul><p class="sm mute">Finish with a ${flowMins(FMAP.cooldown)} minute cool-down flow.</p>`;
    else if (d.type === 'yoga') body = `<p class="sm">${esc(FMAP[d.flow].d)}</p><button class="btn sm" data-act="flowOpen" data-id="${d.flow}">See the poses</button> <button class="btn sm pri" data-act="flowStart" data-id="${d.flow}">Start</button>`;
    else body = `<p class="sm mute">${esc(d.note || '')}</p>`;
    const sub = d.type === 'gym' ? `${d.items.filter(x => x.t === 'ex').length} exercises` : d.type === 'yoga' ? flowMins(FMAP[d.flow]) + ' minutes' : 'Recovery';
    return `<details class="d" ${i === ti ? 'open' : ''}><summary><span class="pill ${d.type}">${DS[i]}</span><span class="grow"><span class="t">${esc(d.name)}</span><br><span class="s">${sub}</span></span></summary><div style="padding:0 0 14px">${body}</div></details>`;
  }).join('') : '<p class="empty">No plan yet.</p>';
  return `<section class="blk"><h1 style="font-size:2rem">Your week</h1>
    ${pl ? `<p>${esc(pl.summary)}</p><p class="sm mute">${pl.source === 'gemini' ? 'Built with Gemini' : 'Built by the app'} on ${fmtDate(new Date(pl.created))}</p>` : ''}
    <div class="row" style="margin-top:12px;flex-wrap:wrap"><button class="btn sm" data-act="genLocal">Rebuild plan</button><button class="btn sm pri" data-act="genAI">Build with Gemini</button><button class="btn sm quiet" data-act="editProfile">Change details</button></div></section>
  <section class="blk">${days}</section>
  ${pl?.tips?.length ? `<section class="blk"><h2>Keep in mind</h2><ul style="padding-left:20px;margin:6px 0">${pl.tips.map(t => `<li style="margin:6px 0">${esc(t)}</li>`).join('')}</ul></section>` : ''}
  <section class="blk"><h2>Ask your coach</h2>
    ${p.key ? `<div class="chips" style="margin-bottom:10px">${['How is my week going?', 'Make my plan easier', 'What should I eat after training?', 'Why am I sore?'].map(q => `<button class="chip" data-act="coachFill" data-q="${esc(q)}" aria-pressed="false">${esc(q)}</button>`).join('')}</div>
    <textarea id="coachq" placeholder="Ask about your plan, form, soreness, food, anything"></textarea>
    <button class="btn pri full" style="margin-top:10px" data-act="coachAsk" id="coachbtn">Ask</button>
    <div id="coachout" class="md" style="margin-top:14px">${ui.coachAns ? md(ui.coachAns) : ''}</div>` : `<p class="mute">Add your Gemini key to get AI plans and coaching. It stays on this device.</p><button class="btn" data-act="settings">Add Gemini key</button>`}
  </section>`;
}
A.genLocal = () => { cur.plan = buildPlan(cur); save(); ui.selDay = null; renderTab(); toast('New plan built from your details.'); };
A.genAI = () => {
  if (!cur.key) return modal(`<h2>Add your Gemini key</h2><p class="mute">Gemini builds plans from your details using your own key. It is saved only on this device.</p><div class="row" style="margin-top:14px"><button class="btn pri grow" data-act="settings">Add key</button><button class="btn" data-act="close">Not now</button></div>`);
  modal(`<h2>Build with Gemini</h2><p class="mute">Gemini picks from exercises that fit your equipment, age and limits.</p>
    <label class="f">Anything to change or add? (optional)<textarea id="aiNotes" placeholder="For example: more core work, no jumping, short sessions on weekdays"></textarea></label>
    <div class="err" id="aiErr" role="alert"></div>
    <div class="row" style="margin-top:14px"><button class="btn pri grow" data-act="genAIGo" id="aiGo">Build my plan</button><button class="btn" data-act="close">Cancel</button></div>`);
};
A.genAIGo = async el => {
  el.disabled = true; el.textContent = 'Asking Gemini...'; $('#aiErr').textContent = '';
  try { cur.plan = await aiPlan(cur, $('#aiNotes').value.trim()); save(); closeModal(); ui.selDay = null; renderTab(); toast('Plan ready.'); }
  catch (e) { $('#aiErr').textContent = e.message; el.disabled = false; el.textContent = 'Try again'; }
};
A.swap = el => {
  const d = +el.dataset.d, k = +el.dataset.k, it = cur.plan.days[d].items[k], alts = altsFor(cur, it.id, d);
  modal(`<h2>Swap ${esc(exName(it.id))}</h2><p class="mute">Same muscle, using your equipment.</p>${alts.length ? `<ul class="list">${alts.map(e => `<li><button class="pick" data-act="swapTo" data-d="${d}" data-k="${k}" data-id="${esc(e.id)}">${demo(e, 'xs')}<span class="grow"><span class="t">${esc(e.name)}</span><br><span class="s">${esc(e.equipment || 'body only')}, ${esc(e.level)}</span></span></button></li>`).join('')}</ul>` : '<p class="empty">No other options with your equipment.</p>'}`, true);
};
A.swapTo = el => { cur.plan.days[+el.dataset.d].items[+el.dataset.k].id = el.dataset.id; save(); closeModal(); renderTab(); toast('Swapped'); };
A.planDel = el => { const d = cur.plan.days[+el.dataset.d]; if (d.items.length <= 2) return toast('Keep at least two exercises.'); d.items.splice(+el.dataset.k, 1); save(); renderTab(); };
A.coachFill = el => { $('#coachq').value = el.dataset.q; $('#coachq').focus(); };
A.coachAsk = async el => {
  const q = $('#coachq').value.trim(); if (!q) return toast('Type a question first.');
  el.disabled = true; el.textContent = 'Thinking...'; const out = $('#coachout'); out.innerHTML = '<p class="mute">Asking Gemini...</p>';
  try { ui.coachAns = await askCoach(cur, q); out.innerHTML = md(ui.coachAns); }
  catch (e) { out.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  el.disabled = false; el.textContent = 'Ask';
};

/* ============ EXERCISES ============ */
const MUSCLES = ['abdominals', 'abductors', 'adductors', 'biceps', 'calves', 'chest', 'forearms', 'glutes', 'hamstrings', 'lats', 'lower back', 'middle back', 'neck', 'quadriceps', 'shoulders', 'traps', 'triceps'];
function libFilter(L, p) {
  const q = L.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return EX.filter(e => {
    if (L.c && e.category !== L.c) return false;
    if (L.m && !e.primaryMuscles.includes(L.m)) return false;
    if (L.lv && e.level !== L.lv) return false;
    if (L.e === 'my' && !equipOk(p, e)) return false;
    if (L.e && L.e !== 'my' && L.e !== 'all' && (e.equipment || 'body only') !== L.e) return false;
    const n = e.name.toLowerCase(); return q.every(t => n.includes(t));
  });
}
const exRow = (e, act, extra = '') => `<li><button class="pick" data-act="${act}" data-id="${esc(e.id)}">${demo(e, 'xs')}<span class="grow"><span class="t">${esc(e.name)}</span><br><span class="s">${esc(e.primaryMuscles[0] || '')}, ${esc(e.equipment || 'body only')}, ${esc(e.level)}</span>${conflict(cur, e) ? `<br><span class="pill" style="margin-top:3px">Go easy: ${esc(conflict(cur, e))}</span>` : ''}</span></button>${extra}</li>`;
function filterSelects(L, k) {
  const so = (key, label, list) => `<label class="f" style="margin-top:8px">${label}<select data-chg="${k}" data-k="${key}">${list.map(([v, t]) => `<option value="${esc(v)}" ${L[key] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  return `<div class="two">${so('m', 'Muscle', [['', 'Any'], ...MUSCLES.map(m => [m, cap(m)])])}${so('e', 'Equipment', [['my', 'What I have'], ['all', 'Everything'], ['body only', 'Bodyweight'], ['dumbbell', 'Dumbbell'], ['barbell', 'Barbell'], ['e-z curl bar', 'Curl rod'], ['kettlebells', 'Kettlebell'], ['bands', 'Bands'], ['cable', 'Cable'], ['machine', 'Machine'], ['exercise ball', 'Exercise ball'], ['medicine ball', 'Medicine ball'], ['foam roll', 'Foam roller']])}</div>
  <div class="two">${so('lv', 'Level', [['', 'Any'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['expert', 'Expert']])}${so('c', 'Type', [['strength', 'Strength'], ['stretching', 'Stretching'], ['cardio', 'Cardio'], ['plyometrics', 'Jumping'], ['', 'All types']])}</div>`;
}
function viewLibrary() {
  const L = ui.lib;
  return `<section class="blk"><h1 style="font-size:2rem">Exercises</h1><p class="mute">${EX.length} moves. Each demo loops between the start and end position.</p>
    <input type="search" id="libq" placeholder="Search by name" value="${esc(L.q)}" data-inp="libq" aria-label="Search exercises" style="margin-bottom:2px">
    ${filterSelects(L, 'libf')}</section><section class="blk" id="libres"></section>`;
}
function renderLibList() {
  const L = ui.lib, r = libFilter(L, cur), box = $('#libres'); if (!box) return;
  box.innerHTML = r.length ? `<p class="sm mute">${r.length} match${r.length === 1 ? '' : 'es'}</p><ul class="list">${r.slice(0, L.n).map(e => exRow(e, 'exInfo')).join('')}</ul>${r.length > L.n ? '<button class="btn full" data-act="libMore">Show more</button>' : ''}` : '<p class="empty">Nothing matches. Try "Everything" under equipment or clear the search.</p>';
}
I.libq = el => { ui.lib.q = el.value; ui.lib.n = 30; renderLibList(); };
I.libf = el => { ui.lib[el.dataset.k] = el.value; ui.lib.n = 30; renderLibList(); };
A.libMore = () => { ui.lib.n += 30; renderLibList(); };
A.exInfo = el => {
  const e = EXMAP[el.dataset.id]; if (!e) return;
  modal(`${demo(e, 'lg')}<h2 style="margin-top:14px">${esc(e.name)}</h2>
  <p class="mute sm">${esc(e.primaryMuscles.join(', '))}${e.secondaryMuscles.length ? ', also ' + esc(e.secondaryMuscles.join(', ')) : ''}. ${esc(e.equipment || 'Body only')}, ${esc(e.level)}.</p>
  ${conflict(cur, e) ? `<p class="sm" style="color:var(--bad)">You marked ${esc(conflict(cur, e))} as something to go easy on. Skip this or use a light version.</p>` : ''}
  <ol style="padding-left:20px">${e.instructions.map(s => `<li style="margin:6px 0">${esc(s)}</li>`).join('')}</ol>
  <div class="row" style="margin-top:14px;flex-wrap:wrap"><button class="btn pri grow" data-act="exAdd" data-id="${esc(e.id)}">Add to workout</button><a class="btn" href="${yt(e.name + ' exercise form')}" target="_blank" rel="noopener">Watch a video</a></div>`, true);
};

/* ============ YOGA ============ */
function flowRelevance(f) { const want = new Set(cur.focus); return f.tags.reduce((a, t) => a + (want.has(t) ? 2 : 0), 0) - (f.lv > 1 && cur.level === 'beginner' ? 3 : 0); }
function viewYoga() {
  const seg = ui.yseg;
  let body;
  if (seg === 'flows') {
    const fl = FLOWS.slice().sort((a, b) => flowRelevance(b) - flowRelevance(a));
    body = `<ul class="list">${fl.map(f => `<li><button class="pick" data-act="flowOpen" data-id="${f.id}"><span class="grow"><span class="t">${esc(f.n)}</span><br><span class="s">${flowMins(f)} min, ${f.items.length} poses${f.lv > 1 ? ', a bit harder' : ''}. ${esc(f.d)}</span></span></button></li>`).join('')}</ul>
    <button class="btn full" style="margin-top:14px" data-act="yogaLog">Log yoga you did elsewhere</button>`;
  } else {
    body = YOGA.map(y => `<details class="d"><summary><span class="grow"><span class="t">${esc(y.n)}</span><br><span class="s">${esc(y.s)}${y.side ? ', both sides' : ''}</span></span></summary><div style="padding:0 0 14px"><ol style="padding-left:20px;margin:4px 0">${y.steps.map(s => `<li style="margin:5px 0">${esc(s)}</li>`).join('')}</ol>${(y.av || []).some(a => cur.limits.includes(a)) ? '<p class="sm" style="color:var(--bad)">Go gently here given what you marked to go easy on.</p>' : ''}<a class="btn sm" href="${yt(y.n + ' ' + y.s + ' yoga pose how to')}" target="_blank" rel="noopener">Watch a demo</a></div></details>`).join('');
  }
  return `<section class="blk"><h1 style="font-size:2rem">Yoga</h1><p class="mute">Guided flows with timers, beeps and optional spoken cues.</p>
    <div class="seg" role="tablist"><button role="tab" aria-selected="${seg === 'flows'}" data-act="ySeg" data-s="flows">Flows</button><button role="tab" aria-selected="${seg === 'poses'}" data-act="ySeg" data-s="poses">Poses</button></div>${body}</section>`;
}
A.ySeg = el => { ui.yseg = el.dataset.s; renderTab(); };
A.flowOpen = el => {
  const f = FMAP[el.dataset.id];
  modal(`<h2>${esc(f.n)}</h2><p class="mute">${flowMins(f)} minutes. ${esc(f.d)}</p>
  <ul class="list" style="margin:8px 0">${f.items.map(([id, s]) => `<li><span class="grow"><span class="t">${esc(YMAP[id].n)}</span><br><span class="s">${esc(YMAP[id].s)}</span></span><span class="sm mute">${s}s${YMAP[id].side ? ' x 2' : ''}</span></li>`).join('')}</ul>
  <button class="btn pri full" data-act="flowStart" data-id="${f.id}">Start flow</button>`, true);
};
A.yogaLog = () => modal(`<h2>Log yoga</h2><label class="f">What did you do?<input type="text" id="yl-name" value="Yoga class" maxlength="40"></label><label class="f">Minutes<input type="number" id="yl-min" inputmode="numeric" value="30" min="1" max="240"></label><div class="row" style="margin-top:16px"><button class="btn pri grow" data-act="yogaLogSave">Save</button><button class="btn" data-act="close">Cancel</button></div>`);
A.yogaLogSave = () => {
  const mins = Math.max(1, Math.min(240, parseInt($('#yl-min').value, 10) || 0)); const name = $('#yl-name').value.trim() || 'Yoga';
  cur.sessions.push({ id: uid(), date: ymd(), ts: Date.now(), type: 'yoga', name, mins, entries: [], vol: 0, sets: 0 }); save(); closeModal(); renderTab(); toast('Logged');
};

/* ============ PROGRESS ============ */
const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const kfmt = v => v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : String(Math.round(v));
const topRound = (x, y, w, h, r) => { r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
function barChart(data, h = 170) {
  const W = 340, H = h, L = 40, B = 24, T = 10, R = 6, iw = W - L - R, ih = H - T - B, slot = iw / data.length, bw = Math.min(22, slot * .55);
  const max = niceMax(Math.max(...data.map(d => d.v), 1)); let g = '';
  [0, .5, 1].forEach(f => { const y = T + ih - ih * f; g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${kfmt(max * f)}</text>`; });
  data.forEach((d, i) => {
    const x = L + slot * i + slot / 2, bh = d.v / max * ih, y = T + ih - bh;
    g += `<g class="bar" tabindex="0" data-tip="${esc(d.tip)}" role="img" aria-label="${esc(d.tip)}"><rect x="${x - slot / 2}" y="${T}" width="${slot}" height="${ih}" fill="transparent"/>${d.v > 0 ? `<path d="${topRound(x - bw / 2, y, bw, bh, 4)}" fill="var(--gym)"/>` : ''}${(data.length - 1 - i) % 2 === 0 ? `<text x="${x}" y="${H - 7}" text-anchor="middle">${esc(d.l)}</text>` : ''}</g>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
function lineChart(pts) {
  const W = 340, H = 170, L = 40, R = 14, T = 16, B = 24, iw = W - L - R, ih = H - T - B;
  const xs = pts.map(p => parseYmd(p.d).getTime()), x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 864e5), ys = pts.map(p => p.kg);
  const lo = Math.floor(Math.min(...ys) - 1), hi = Math.ceil(Math.max(...ys) + 1), X = t => L + (t - x0) / (x1 - x0) * iw, Y = v => T + ih - (v - lo) / (hi - lo) * ih;
  let g = [lo, (lo + hi) / 2, hi].map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v * 10) / 10}</text>`).join('');
  g += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + X(xs[i]).toFixed(1) + ',' + Y(p.kg).toFixed(1)).join('')}" fill="none" stroke="var(--gym)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach((p, i) => { g += `<g tabindex="0" data-tip="${fmtDate(parseYmd(p.d))}: ${p.kg} kg" role="img" aria-label="${fmtDate(parseYmd(p.d))}: ${p.kg} kg"><circle cx="${X(xs[i])}" cy="${Y(p.kg)}" r="14" fill="transparent"/><circle cx="${X(xs[i])}" cy="${Y(p.kg)}" r="4.5" fill="var(--gym)" stroke="var(--sheet)" stroke-width="2"/></g>`; });
  const last = pts[pts.length - 1]; g += `<text x="${Math.min(X(xs[xs.length - 1]), W - 24)}" y="${Y(last.kg) - 10}" text-anchor="middle" style="fill:var(--ink);font-weight:700">${last.kg}</text>`;
  g += `<text x="${L}" y="${H - 7}">${fmtDate(parseYmd(pts[0].d))}</text><text x="${W - R}" y="${H - 7}" text-anchor="end">${fmtDate(parseYmd(last.d))}</text>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}
function activityGrid() {
  const now = new Date(), ws = weekStart(now), start = addDays(ws, -11 * 7), cs = 18, gap = 4, L = 18, W = L + 12 * (cs + gap), H = 7 * (cs + gap) + 2;
  const cnt = {}; cur.sessions.forEach(s => { (cnt[s.date] = cnt[s.date] || []).push(s); });
  let g = ['M', 'W', 'F'].map((l, i) => `<text x="0" y="${[0, 2, 4][i] * (cs + gap) + cs - 4}">${l}</text>`).join('');
  for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) {
    const dt = addDays(start, w * 7 + d); if (dt > now) continue; const ds = ymd(dt), ss = cnt[ds] || [], n = ss.length;
    const tip = `${DS[d]} ${fmtDate(dt)}: ${n ? ss.map(s => s.name).join(', ') : 'no session'}`;
    g += `<rect tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}" x="${L + w * (cs + gap)}" y="${d * (cs + gap)}" width="${cs}" height="${cs}" rx="5" fill="${n ? 'var(--gym)' : 'var(--line2)'}" fill-opacity="${n ? [0, .45, .75, 1][Math.min(n, 3)] : 1}" ${ds === ymd(now) ? 'stroke="var(--ink)" stroke-width="2"' : ''}/>`;
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" style="max-width:340px">${g}</svg>`;
}
const BAL = [['Chest', ['chest'], 'chest'], ['Back', ['lats', 'middle back', 'traps'], 'back'], ['Shoulders', ['shoulders'], 'shoulders'], ['Arms', ['biceps', 'triceps', 'forearms'], 'arms'], ['Core', ['abdominals', 'lower back'], 'core'], ['Quads and calves', ['quadriceps', 'calves', 'adductors', 'abductors'], 'legs'], ['Glutes and hamstrings', ['glutes', 'hamstrings'], 'glutes']];
const e1rm = (w, r) => w * (1 + r / 30);
function viewProgress() {
  const p = cur, now = new Date(), ws = weekStart(now), S = p.sessions;
  const inWeek = (s, w0) => { const d = parseYmd(s.date); return d >= w0 && d < addDays(w0, 7); };
  const wk = S.filter(s => inWeek(s, ws)), wkVol = wk.reduce((a, s) => a + (s.vol || 0), 0), yMin = wk.filter(s => s.type === 'yoga').reduce((a, s) => a + (s.mins || 0), 0);
  const target = Math.max(2, p.days), cnts = {}; S.forEach(s => { const k = ymd(weekStart(parseYmd(s.date))); cnts[k] = (cnts[k] || 0) + 1; });
  let streak = 0, w = ws; if ((cnts[ymd(w)] || 0) >= target) streak++; w = addDays(w, -7); while ((cnts[ymd(w)] || 0) >= target) { streak++; w = addDays(w, -7); }
  const vols = Array.from({ length: 8 }, (_, i) => { const w0 = addDays(ws, -7 * (7 - i)), v = S.filter(s => s.type === 'gym' && inWeek(s, w0)).reduce((a, s) => a + (s.vol || 0), 0); return { v, l: fmtDate(w0), tip: `Week of ${fmtDate(w0)}: ${Math.round(v).toLocaleString('en-IN')} kg lifted` }; });
  // balance over last 30 days
  const since = addDays(now, -30), bal = BAL.map(b => [b[0], 0, b[2]]);
  S.filter(s => s.type === 'gym' && parseYmd(s.date) >= since).forEach(s => s.entries.forEach(en => { const ex = EXMAP[en.id]; if (!ex) return; const m = ex.primaryMuscles[0]; BAL.forEach((b, i) => { if (b[1].includes(m)) bal[i][1] += en.sets.length; }); }));
  const bmax = Math.max(1, ...bal.map(b => b[1]));
  // records
  const best = {}; S.filter(s => s.type === 'gym').forEach(s => s.entries.forEach(en => { if (en.k === 'cardio') return; en.sets.forEach(st => { const sc = st.w > 0 ? e1rm(st.w, st.r) : st.r; if (!best[en.id] || sc > best[en.id].sc) best[en.id] = { sc, w: st.w, r: st.r, d: s.date, name: en.name }; }); }));
  const prs = Object.values(best).sort((a, b) => b.d.localeCompare(a.d) || b.sc - a.sc).slice(0, 8);
  const bw = (p.weights || []).slice().sort((a, b) => a.d.localeCompare(b.d)).slice(-30);
  const hist = S.slice().sort((a, b) => b.ts - a.ts).slice(0, 12);
  return `<section class="blk"><h1 style="font-size:2rem">Progress</h1>
    <div class="stats" style="margin-top:14px">
      <div><div class="big">${wk.length}<span class="mute" style="font-size:1.1rem"> of ${p.days + p.yoga}</span></div><div class="lb">Sessions this week</div></div>
      <div><div class="big">${streak}</div><div class="lb">Weeks in a row with ${target}+ sessions</div></div>
      <div><div class="big">${Math.round(wkVol).toLocaleString('en-IN')}<span class="mute" style="font-size:1.1rem"> kg</span></div><div class="lb">Lifted this week</div></div>
      <div><div class="big">${yMin}<span class="mute" style="font-size:1.1rem"> min</span></div><div class="lb">Yoga this week</div></div>
    </div></section>
  <section class="blk"><h2>Last 12 weeks</h2><p class="sm mute">Darker squares are days with more sessions.</p>${activityGrid()}</section>
  <section class="blk"><h2>Weight lifted per week</h2><p class="sm mute">Sets times reps times kg, gym sessions only.</p>${barChart(vols)}
    <details class="d"><summary class="sm"><b>Show as a table</b></summary><table style="width:100%;border-collapse:collapse" class="sm">${vols.map(v => `<tr><td style="padding:4px 0">${esc(v.l)}</td><td style="text-align:right">${Math.round(v.v).toLocaleString('en-IN')} kg</td></tr>`).join('')}</table></details></section>
  <section class="blk"><h2>Sets by area, last 30 days</h2><p class="sm mute">${p.focus.length ? 'Areas you chose to focus on are marked.' : 'Pick focus areas in your profile to see them marked here.'}</p>
    ${bal.map(b => `<div class="hbar"><span>${b[0]}${p.focus.includes(b[2]) ? ' (focus)' : ''}</span><span class="tr"><span class="fl" style="display:block;width:${b[1] / bmax * 100}%"></span></span><b>${b[1]}</b></div>`).join('')}</section>
  <section class="blk"><h2>Body weight</h2>
    ${bw.length >= 2 ? lineChart(bw) : '<p class="mute sm">Log your weight a few times to see a trend.</p>'}
    <div class="row" style="margin-top:10px"><input type="number" id="bwv" inputmode="decimal" step="0.1" placeholder="kg today" style="margin:0" aria-label="Body weight in kg"><button class="btn" data-act="logWeight">Log</button></div></section>
  <section class="blk"><h2>Best lifts</h2>${prs.length ? `<ul class="list">${prs.map(r => `<li><span class="grow"><span class="t">${esc(r.name)}</span><br><span class="s">${fmtDate(parseYmd(r.d))}</span></span><b>${r.w > 0 ? r.w + ' kg x ' + r.r : r.r + ' reps'}</b></li>`).join('')}</ul>` : '<p class="empty">Finish a workout to see your best lifts.</p>'}</section>
  <section class="blk"><h2>History</h2>${hist.length ? hist.map(s => `<details class="d"><summary><span class="pill ${s.type}">${s.type === 'gym' ? 'Gym' : 'Yoga'}</span><span class="grow"><span class="t">${esc(s.name)}</span><br><span class="s">${fmtDate(parseYmd(s.date))}, ${s.mins || 0} min${s.type === 'gym' ? ', ' + Math.round(s.vol || 0).toLocaleString('en-IN') + ' kg' : ''}</span></span></summary><div style="padding:0 0 14px">${s.entries.length ? s.entries.map(en => `<p class="sm" style="margin:4px 0"><b>${esc(en.name)}</b>: ${en.k === 'cardio' ? en.mins + ' min' : en.sets.map(st => (st.w ? st.w + 'x' : '') + st.r).join(', ')}</p>`).join('') : '<p class="sm mute">Logged without details.</p>'}<button class="link sm" style="color:var(--bad)" data-act="delSession" data-id="${s.id}">Delete this session</button></div></details>`).join('') : '<p class="empty">Nothing logged yet. Start from the Today tab.</p>'}</section>`;
}
A.logWeight = () => { const v = num($('#bwv').value); if (v < 20 || v > 300) return toast('Enter your weight in kg.'); cur.weights = (cur.weights || []).filter(x => x.d !== ymd()); cur.weights.push({ d: ymd(), kg: Math.round(v * 10) / 10 }); save(); renderTab(); toast('Weight logged'); };
A.delSession = el => { if (!confirm('Delete this session from your history?')) return; cur.sessions = cur.sessions.filter(s => s.id !== el.dataset.id); save(); renderTab(); };

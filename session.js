'use strict';
/* Workout logger, rest timer, yoga flow player */

let restT = null, rest = null, clockT = null, ytimer = null, player = null, wake = null;
function stopTimers() { clearInterval(restT); clearInterval(clockT); clearInterval(ytimer); rest = null; player = null; releaseWake(); }
const firstNum = t => parseInt(String(t), 10) || '';
async function requestWake() { try { wake = await navigator.wakeLock?.request('screen'); } catch (e) {} }
function releaseWake() { try { wake?.release(); } catch (e) {} wake = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && player) requestWake(); });

/* ---------- logger ---------- */
function lastFor(id) {
  for (let i = cur.sessions.length - 1; i >= 0; i--) {
    const en = cur.sessions[i].entries?.find(e => e.id === id);
    if (en && en.sets?.length) return en;
  }
  return null;
}
function newEntry(id, it) {
  const e = EXMAP[id], last = lastFor(id), n = it?.sets || 3;
  return { k: 'ex', id, name: e?.name || id, target: it?.reps || '8-12', rest: it?.rest || 60,
    sets: Array.from({ length: n }, (_, i) => ({ w: last ? (last.sets[i]?.w ?? last.sets[last.sets.length - 1].w) || '' : '', r: '', d: false })) };
}
function startActive(name, entries, finish) {
  unlockAudio(); cur.active = { id: uid(), name, start: Date.now(), entries, finish: finish || null }; save();
}
A.startDay = el => {
  const d = cur.plan.days[+el.dataset.i];
  if (cur.active && !confirm('You have a workout in progress. Replace it with this one?')) return openWorkout();
  startActive(d.name, d.items.map(it => it.t === 'ex' ? newEntry(it.id, it) : { k: 'cardio', name: it.name, target: it.mins, mins: '', d: false }), d.finish);
  openWorkout();
};
A.startEmpty = () => {
  if (cur.active) return openWorkout();
  startActive('Custom workout', []); openWorkout(); setTimeout(() => A.wkAdd(), 150);
};
A.wkOpen = () => openWorkout();
function openWorkout() {
  closeModal();
  openOverlay(`<div class="head"><button class="btn sm quiet" data-act="wkMin">Minimise</button><div class="grow"><b id="wkName"></b><div class="sm mute" id="wkClock">0:00</div></div><button class="btn sm pri" data-act="wkFinish">Finish</button></div>
  <div class="body"><div id="wkList"></div><button class="btn full" data-act="wkAdd" style="margin-top:16px">Add exercise</button></div>
  <div class="rtimer" id="restbar" hidden><span class="bar" id="rbar" style="width:0"></span><span>Rest</span><span class="time" id="rt">0:00</span><button data-act="restAdd">+15 s</button><button data-act="restSkip">Skip</button></div>`);
  $('#wkName').textContent = cur.active.name; renderWorkout();
  clearInterval(clockT); const tick = () => { const el = $('#wkClock'); if (el && cur?.active) el.textContent = fmtDur((Date.now() - cur.active.start) / 1000); }; tick(); clockT = setInterval(tick, 1000);
}
function entryHTML(en, i) {
  if (en.k === 'cardio') return `<section class="ex"><div class="top"><div class="grow"><h3>${esc(en.name)}</h3><p class="sm mute" style="margin:2px 0">Target ${en.target} minutes</p></div><button class="link sm" data-act="wkDel" data-i="${i}">Remove</button></div>
    <div class="srow" style="grid-template-columns:minmax(0,1fr) 52px"><input inputmode="numeric" data-inp="wcard" data-i="${i}" value="${esc(en.mins)}" placeholder="minutes" aria-label="Minutes done"><button class="tick" aria-pressed="${en.d}" data-act="wkTick" data-i="${i}" data-s="-1" aria-label="Mark done">${IC.ckb}</button></div></section>`;
  const last = lastFor(en.id), lastTxt = last ? last.sets.map(s => (s.w ? s.w + ' kg x ' : '') + s.r).join(', ') : '';
  return `<section class="ex"><div class="top">${demo(EXMAP[en.id], 'xs')}<div class="grow"><h3>${esc(en.name)}</h3>
    <p class="sm mute" style="margin:2px 0">Target ${en.sets.length} sets of ${esc(en.target)}${last ? `<br>Last time: ${esc(lastTxt)}` : ''}</p>
    <div class="acts"><button class="link sm" data-act="exInfo" data-id="${esc(en.id)}">How to</button><button class="link sm" data-act="wkSwap" data-i="${i}">Swap</button><button class="link sm" data-act="wkDel" data-i="${i}">Remove</button></div></div></div>
    <div class="sets"><div class="srow h"><span>Set</span><span>kg</span><span>Reps</span><span></span></div>
    ${en.sets.map((s, j) => `<div class="srow ${s.d ? 'done' : ''}"><span class="n">${j + 1}</span><input inputmode="decimal" data-inp="wset" data-i="${i}" data-s="${j}" data-f="w" value="${esc(s.w)}" placeholder="0" aria-label="Set ${j + 1} weight in kg"><input inputmode="numeric" data-inp="wset" data-i="${i}" data-s="${j}" data-f="r" value="${esc(s.r)}" placeholder="${firstNum(en.target)}" aria-label="Set ${j + 1} reps"><button class="tick" aria-pressed="${s.d}" data-act="wkTick" data-i="${i}" data-s="${j}" aria-label="Mark set ${j + 1} done">${IC.ckb}</button></div>`).join('')}</div>
    <button class="btn sm quiet" style="margin-top:10px" data-act="wkAddSet" data-i="${i}">Add set</button></section>`;
}
function renderWorkout() {
  const o = $('#overlay'), st = o.scrollTop, l = $('#wkList'); if (!l || !cur.active) return;
  const es = cur.active.entries;
  l.innerHTML = es.length ? es.map(entryHTML).join('') : '<p class="empty">No exercises yet. Add the first one below.</p>';
  o.scrollTop = st;
}
I.wset = el => { const s = cur.active.entries[+el.dataset.i].sets[+el.dataset.s]; s[el.dataset.f] = el.value; saveSoon(); };
I.wcard = el => { cur.active.entries[+el.dataset.i].mins = el.value; saveSoon(); };
A.wkTick = el => {
  const en = cur.active.entries[+el.dataset.i], s = +el.dataset.s;
  if (s < 0) { en.d = !en.d; if (en.d && !String(en.mins).trim()) en.mins = en.target; }
  else {
    const st = en.sets[s]; st.d = !st.d;
    if (st.d) {
      if (!String(st.r).trim()) st.r = firstNum(en.target);
      startRest(en.rest);
    }
  }
  save(); renderWorkout();
};
A.wkAddSet = el => { const en = cur.active.entries[+el.dataset.i], l = en.sets[en.sets.length - 1]; en.sets.push({ w: l ? l.w : '', r: '', d: false }); save(); renderWorkout(); };
A.wkDel = el => { cur.active.entries.splice(+el.dataset.i, 1); save(); renderWorkout(); };
A.wkMin = () => { clearInterval(clockT); clearInterval(restT); rest = null; closeOverlay(); renderTab(); };

/* rest timer */
function startRest(sec) {
  unlockAudio(); rest = { end: Date.now() + sec * 1000, total: sec, b: 99 }; const bar = $('#restbar'); if (!bar) return; bar.hidden = false;
  clearInterval(restT); tickRest(); restT = setInterval(tickRest, 250);
}
function tickRest() {
  const bar = $('#restbar'); if (!rest || !bar) { clearInterval(restT); return; }
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) { beep(988, 350); try { navigator.vibrate?.([200, 100, 200]); } catch (e) {} rest = null; clearInterval(restT); bar.hidden = true; toast('Rest is over. Next set.'); return; }
  if (left <= 3 && rest.b !== left) { rest.b = left; beep(660, 90); }
  $('#rt').textContent = fmtDur(left); $('#rbar').style.width = ((rest.total - left) / rest.total * 100) + '%';
}
A.restAdd = () => { if (rest) { rest.end += 15000; rest.total += 15; tickRest(); } };
A.restSkip = () => { rest = null; clearInterval(restT); const b = $('#restbar'); if (b) b.hidden = true; };

/* add / swap */
function pickerHTML() {
  const P = ui.pick;
  return `<h2>Add exercise</h2><input type="search" id="pickq" placeholder="Search by name" value="${esc(P.q)}" data-inp="pickq" aria-label="Search exercises">
  <div class="two"><label class="f" style="margin-top:8px">Muscle<select data-chg="pickf" data-k="m"><option value="">Any</option>${MUSCLES.map(m => `<option value="${m}" ${P.m === m ? 'selected' : ''}>${cap(m)}</option>`).join('')}</select></label>
  <label class="f" style="margin-top:8px">Equipment<select data-chg="pickf" data-k="e"><option value="my" ${P.e === 'my' ? 'selected' : ''}>What I have</option><option value="all" ${P.e === 'all' ? 'selected' : ''}>Everything</option></select></label></div>
  <div id="pickres" style="margin-top:8px"></div>`;
}
function renderPick() {
  const r = libFilter({ ...ui.pick, c: '', lv: '', n: 40 }, cur).filter(e => e.category !== 'stretching' || ui.pick.q), box = $('#pickres'); if (!box) return;
  box.innerHTML = r.length ? `<ul class="list">${r.slice(0, 40).map(e => exRow(e, 'wkPick')).join('')}</ul>${r.length > 40 ? '<p class="sm mute">Refine the search to see more.</p>' : ''}` : '<p class="empty">Nothing matches.</p>';
}
A.wkAdd = () => { modal(pickerHTML(), true); renderPick(); };
I.pickq = el => { ui.pick.q = el.value; renderPick(); };
I.pickf = el => { ui.pick[el.dataset.k] = el.value; renderPick(); };
A.wkPick = el => { cur.active.entries.push(newEntry(el.dataset.id)); save(); closeModal(); renderWorkout(); setTimeout(() => { $('#overlay').scrollTo({ top: 1e6, behavior: 'smooth' }); }, 50); };
A.exAdd = el => {
  if (!cur.active) startActive('Custom workout', []);
  cur.active.entries.push(newEntry(el.dataset.id)); save(); closeModal();
  if ($('#overlay').hidden) openWorkout(); else renderWorkout();
  toast('Added to your workout');
};
A.wkSwap = el => {
  const i = +el.dataset.i, en = cur.active.entries[i], inW = new Set(cur.active.entries.map(x => x.id));
  const alts = altsFor(cur, en.id, -1).filter(e => !inW.has(e.id));
  modal(`<h2>Swap ${esc(en.name)}</h2><p class="mute">Same muscle, using your equipment. Your sets stay.</p>${alts.length ? `<ul class="list">${alts.map(e => `<li><button class="pick" data-act="wkSwapTo" data-i="${i}" data-id="${esc(e.id)}">${demo(e, 'xs')}<span class="grow"><span class="t">${esc(e.name)}</span><br><span class="s">${esc(e.equipment || 'body only')}, ${esc(e.level)}</span></span></button></li>`).join('')}</ul>` : '<p class="empty">No other options with your equipment.</p>'}`, true);
};
A.wkSwapTo = el => { const en = cur.active.entries[+el.dataset.i], e = EXMAP[el.dataset.id]; en.id = e.id; en.name = e.name; save(); closeModal(); renderWorkout(); };

/* finish */
function bestScore(sessions, id) {
  let b = 0; sessions.forEach(s => s.entries?.forEach(en => { if (en.id === id) en.sets.forEach(st => { b = Math.max(b, st.w > 0 ? e1rm(st.w, st.r) : st.r); }); })); return b;
}
A.wkFinish = () => {
  const a = cur.active, any = a.entries.some(en => en.k === 'cardio' ? en.d : en.sets.some(s => s.d));
  if (!any) return modal(`<h2>Nothing logged yet</h2><p class="mute">Tick a set when you finish it. Finish anyway to discard this workout.</p><div class="row" style="margin-top:14px"><button class="btn pri grow" data-act="close">Keep going</button><button class="btn warn" data-act="wkDiscard">Discard</button></div>`);
  const entries = a.entries.map(en => {
    if (en.k === 'cardio') return en.d ? { k: 'cardio', name: en.name, mins: num(en.mins) || en.target, sets: [] } : null;
    const ss = en.sets.filter(s => s.d && num(s.r) > 0).map(s => ({ w: num(s.w), r: num(s.r) }));
    return ss.length ? { k: 'ex', id: en.id, name: en.name, sets: ss } : null;
  }).filter(Boolean);
  const prs = [];
  entries.forEach(en => { if (en.k !== 'ex') return; const prev = bestScore(cur.sessions, en.id), now = Math.max(...en.sets.map(st => st.w > 0 ? e1rm(st.w, st.r) : st.r)); if (prev > 0 && now > prev + .01) { const b = en.sets.reduce((x, y) => (y.w > 0 ? e1rm(y.w, y.r) : y.r) > (x.w > 0 ? e1rm(x.w, x.r) : x.r) ? y : x); prs.push({ name: en.name, w: b.w, r: b.r }); } });
  const vol = entries.reduce((t, en) => t + en.sets.reduce((x, s) => x + s.w * s.r, 0), 0), sets = entries.reduce((t, en) => t + en.sets.length, 0);
  const mins = Math.max(1, Math.min(180, Math.round((Date.now() - a.start) / 60000)));
  cur.sessions.push({ id: uid(), date: ymd(), ts: Date.now(), type: 'gym', name: a.name, mins, entries, vol, sets });
  const fin = a.finish; cur.active = null; save(); stopTimers(); closeOverlay(); renderTab();
  modal(`<h2>Workout saved</h2><div class="stats" style="margin:12px 0"><div><div class="big">${mins}<span class="mute" style="font-size:1rem"> min</span></div><div class="lb">Time</div></div><div><div class="big">${sets}</div><div class="lb">Sets</div></div><div><div class="big">${Math.round(vol).toLocaleString('en-IN')}<span class="mute" style="font-size:1rem"> kg</span></div><div class="lb">Total lifted</div></div></div>
  ${prs.length ? `<h3>New personal bests</h3><ul class="list">${prs.map(r => `<li><span class="grow t">${esc(r.name)}</span><b>${r.w > 0 ? r.w + ' kg x ' + r.r : r.r + ' reps'}</b></li>`).join('')}</ul>` : ''}
  <div class="col" style="margin-top:16px">${fin ? `<button class="btn pri full" data-act="flowStart" data-id="${fin}">Cool down (${flowMins(FMAP[fin])} min)</button>` : ''}<button class="btn full" data-act="close">Done</button></div>`);
};
A.wkDiscard = () => { cur.active = null; save(); stopTimers(); closeModal(); closeOverlay(); renderTab(); };

/* ---------- yoga player ---------- */
const RING = 2 * Math.PI * 44;
function buildSteps(f) {
  const st = [{ prep: true, pose: YMAP[f.items[0][0]], secs: 5 }];
  f.items.forEach(([id, s]) => { const y = YMAP[id]; if (y.side) { st.push({ pose: y, secs: s, side: 'Right side' }); st.push({ pose: y, secs: s, side: 'Left side' }); } else st.push({ pose: y, secs: s }); });
  return st;
}
A.flowStart = el => {
  closeModal(); unlockAudio(); const f = FMAP[el.dataset.id]; if (!f) return;
  if (cur.active) { cur.active = cur.active; }
  player = { f, steps: buildSteps(f), i: 0, paused: false, elapsed: 0, last: Date.now() };
  openOverlay(`<div class="head"><button class="btn sm quiet" data-act="plClose">End</button><div class="grow"><b>${esc(f.n)}</b><div class="sm mute" id="plProg"></div></div><button class="btn sm quiet" data-act="plSound" id="plSnd"></button></div><div class="body"><div class="player" id="plBody"></div></div>`);
  sndLabel(); beginStep(); requestWake();
  clearInterval(ytimer); ytimer = setInterval(playerTick, 200);
};
const sndLabel = () => { const b = $('#plSnd'); if (b) b.textContent = DB.prefs.sound ? 'Sound on' : 'Sound off'; };
A.plSound = () => { DB.prefs.sound = !DB.prefs.sound; save(); sndLabel(); };
function beginStep(announce = true) {
  const P = player, s = P.steps[P.i], total = P.steps.length - 1;
  P.end = Date.now() + s.secs * 1000; P.rem = null;
  const next = P.steps[P.i + 1];
  $('#plProg').textContent = s.prep ? 'Get ready' : `Pose ${P.i} of ${total}`;
  $('#plBody').innerHTML = `${s.prep ? '<p class="mute" style="margin:0">Get ready. First pose:</p>' : ''}
    <h2 style="font-size:1.9rem">${esc(s.pose.n)}</h2><p class="mute" style="margin:0">${esc(s.pose.s)}</p>${s.side ? `<span class="sidepill">${s.side}</span>` : ''}
    <div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--line)" stroke-width="6"/><circle id="plRing" cx="50" cy="50" r="44" fill="none" stroke="var(--mat)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${RING}" stroke-dashoffset="0"/></svg><div class="tm" id="plT">${s.secs}</div></div>
    <div class="ctrl"><button data-act="plPrev" aria-label="Previous pose">${IC.prev}</button><button class="go" data-act="plPause" id="plPP" aria-label="Pause">${IC.pause}</button><button data-act="plNext" aria-label="Next pose">${IC.next}</button></div>
    <ol class="cues">${s.pose.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <p class="sm mute">${s.prep ? '' : next ? 'Next: ' + esc(next.pose.n) + (next.side ? ', ' + next.side.toLowerCase() : '') : 'Last pose'}</p>
    <a class="link sm" href="${yt(s.pose.n + ' ' + s.pose.s + ' yoga pose how to')}" target="_blank" rel="noopener">Watch a demo</a>`;
  if (announce) { beep(s.prep ? 520 : 660, 200); speak(s.prep ? 'Get ready. ' + s.pose.n : s.pose.n + (s.side ? ', ' + s.side : '')); }
}
function playerTick() {
  const P = player; if (!P) return; const now = Date.now(), dt = (now - P.last) / 1000; P.last = now;
  if (P.paused) return; P.elapsed += dt;
  const s = P.steps[P.i], remMs = P.end - now, left = Math.ceil(remMs / 1000), t = $('#plT'), r = $('#plRing');
  if (remMs <= 0) { P.i++; if (P.i >= P.steps.length) return finishPlayer(); return beginStep(); }
  if (t) t.textContent = left; if (r) r.setAttribute('stroke-dashoffset', (RING * (1 - remMs / (s.secs * 1000))).toFixed(1));
  if (left <= 3 && P.b !== P.i + ':' + left && !s.prep) { P.b = P.i + ':' + left; beep(540, 80, .15); }
}
A.plPause = () => {
  const P = player; P.paused = !P.paused;
  if (P.paused) P.rem = P.end - Date.now(); else P.end = Date.now() + P.rem;
  const b = $('#plPP'); if (b) { b.innerHTML = P.paused ? IC.play : IC.pause; b.setAttribute('aria-label', P.paused ? 'Resume' : 'Pause'); }
};
A.plNext = () => { player.i++; player.paused = false; if (player.i >= player.steps.length) return finishPlayer(); beginStep(); };
A.plPrev = () => { player.i = Math.max(0, player.i - 1); player.paused = false; beginStep(); };
function saveYoga(f, secs) {
  const mins = Math.max(1, Math.round(secs / 60));
  cur.sessions.push({ id: uid(), date: ymd(), ts: Date.now(), type: 'yoga', name: f.n, flow: f.id, mins, entries: [], vol: 0, sets: 0 }); save(); return mins;
}
function finishPlayer() {
  const P = player, mins = saveYoga(P.f, P.elapsed); clearInterval(ytimer); releaseWake(); player = null; closeOverlay(); renderTab();
  beep(784, 400); speak('Well done. Flow complete.');
  modal(`<h2>Flow complete</h2><p class="big" style="margin:10px 0">${mins}<span class="mute" style="font-size:1rem"> min</span></p><p class="mute">${esc(P.f.n)} is saved to your progress.</p><button class="btn pri full" data-act="close" style="margin-top:12px">Done</button>`);
}
A.plClose = () => {
  if (!player) return;
  if (player.elapsed < 45) { clearInterval(ytimer); releaseWake(); player = null; closeOverlay(); return; }
  modal(`<h2>End this flow?</h2><p class="mute">You have done about ${Math.max(1, Math.round(player.elapsed / 60))} minutes.</p><div class="col" style="margin-top:12px"><button class="btn pri full" data-act="plSave">Save and finish</button><button class="btn full" data-act="close">Keep going</button><button class="btn warn full" data-act="plDiscard">Discard</button></div>`);
};
A.plSave = () => { const P = player; closeModal(); clearInterval(ytimer); releaseWake(); const mins = saveYoga(P.f, P.elapsed); player = null; closeOverlay(); renderTab(); toast(`Saved ${mins} min of yoga`); };
A.plDiscard = () => { closeModal(); clearInterval(ytimer); releaseWake(); player = null; closeOverlay(); };

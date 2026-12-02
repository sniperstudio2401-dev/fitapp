'use strict';
/* Plan engine: eligibility by equipment/age/limits, local weekly plan, Gemini plan + coach */

const IMG = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const IMG2 = 'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/';
const LVN = { beginner: 0, intermediate: 1, expert: 2 };
const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = seed => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };

function ownedSet(p) {
  const s = new Set(['body only', null, undefined]);
  EQUIP.forEach(q => { if (p.equipment.includes(q.id)) q.ds.forEach(d => s.add(d)); });
  return s;
}
/* Can this person do this exercise? (equipment, bench/bar, age, level, limits) */
function eligible(p, e, own = ownedSet(p)) {
  const eq = e.equipment, age = +p.age || 30, nm = e.name;
  if (/\bmanual\b|partner|\bsled\b|tire|yoke|atlas|log lift|car drag|stone|axle|rope climb|battling|farmer|conan|keg/i.test(nm)) return false;
  if ((age >= 50 || p.level === 'beginner') && /sprint|burpee|jump|\bhop|bound|air bike|mountain climber|box /i.test(nm)) return false;
  const barRe = /pull-?up|chin-?up|muscle-?up|hanging|inverted row/i;
  if (eq === 'other') { if (!(p.equipment.includes('pullup') && barRe.test(nm))) return false; }
  else if (!own.has(eq)) return false;
  if (!p.equipment.includes('pullup') && barRe.test(nm)) return false;
  if (!p.equipment.includes('bench') && /bench|incline|decline|preacher|skull ?crusher/i.test(nm)) return false;
  const maxLv = (p.level === 'beginner' || age >= 60 || age < 16) ? 0 : (p.level === 'intermediate' || age >= 50) ? 1 : 2;
  if (LVN[e.level] > maxLv) return false;
  if (['strongman', 'olympic weightlifting', 'powerlifting'].includes(e.category) && (p.level !== 'advanced' || age >= 55 || age < 18)) return false;
  if (e.category === 'plyometrics' && (age >= 50 || p.level === 'beginner' || age < 14)) return false;
  if (age < 16 && eq === 'barbell') return false;
  if (p.limits.some(id => LIMITS.find(l => l.id === id)?.re.test(nm))) return false;
  return true;
}
const strengthOk = e => e.category === 'strength' || e.category === 'plyometrics';

function scheme(p, i, e) {
  const age = +p.age || 30, comp = e.mechanic === 'compound', g = p.goal;
  let s, r, rest;
  if (g === 'strength' && p.level !== 'beginner' && comp && i < 3) { s = 4; r = '5-6'; rest = 120; }
  else if (g === 'strength') { s = 3; r = '8-10'; rest = 90; }
  else if (g === 'muscle') { s = comp && i < 3 ? 4 : 3; r = comp ? '8-12' : '10-15'; rest = comp ? 75 : 60; }
  else if (g === 'fatloss') { s = 3; r = '12-15'; rest = 40; }
  else if (g === 'mobility') { s = 2; r = '10-12'; rest = 45; }
  else { s = 3; r = '10-12'; rest = 60; }
  if (p.level === 'beginner') s = Math.min(s, 3);
  if (age >= 50) { s = Math.min(s, 3); r = '10-15'; rest += 15; }
  if (age < 16) { s = Math.min(s, 3); r = '10-15'; }
  return { sets: s, reps: r, rest };
}

/* ---------- local plan ---------- */
function pickFlow(p, used, rnd) {
  const age = +p.age || 30, maxLv = (p.level === 'beginner' || age >= 60) ? 1 : 2;
  const want = new Set([...p.focus, ...(p.focus.includes('mobility') ? ['mobility'] : [])]);
  const score = f => f.tags.reduce((a, t) => a + (want.has(t) ? 3 : 0), 0) + (f.tags.includes('full') ? 1 : 0) - (used.has(f.id) ? 6 : 0) + rnd() * 1.5;
  const ok = FLOWS.filter(f => f.lv <= maxLv && !['cooldown'].includes(f.id));
  return ok.sort((a, b) => score(b) - score(a))[0];
}
function buildGymDay(p, key, rnd, usedWeek, dayNo) {
  const t = TPL[key], own = ownedSet(p);
  const n = Math.max(3, Math.min(8, Math.round((+p.mins || 45) / 9)));
  let slots = t.slots.slice(0, n);
  // make sure chosen focus areas appear on days that can train them
  let swaps = 0;
  for (const fid of p.focus) {
    const f = FOCUS.find(x => x.id === fid); if (!f || !f.m.length || swaps >= 2) continue;
    if (slots.some(m => f.m.includes(m))) continue;
    const avail = t.slots.find(m => f.m.includes(m)); if (!avail) continue;
    slots[slots.length - 1 - swaps] = avail; swaps++;
  }
  const items = [], chosen = new Set();
  const queue = [...slots, ...t.slots.slice(n)];
  for (const m of queue) {
    if (items.length >= n) break;
    const i = items.length;
    const pool = EX.filter(e => strengthOk(e) && e.primaryMuscles[0] === m && !chosen.has(e.id) && eligible(p, e, own));
    if (!pool.length) continue;
    const hasKit = [...own].some(x => x && x !== 'body only');
    const sc = e => (e.mechanic === 'compound' ? (i < 3 ? 3 : .5) : (i < 3 ? 0 : 1.5)) + (e.equipment && e.equipment !== 'body only' && hasKit ? 1.5 : 0)
      + (e.category === 'plyometrics' ? (p.goal === 'fatloss' ? 1 : -2) : 0) - (usedWeek.has(e.id) ? 4 : 0) + rnd() * 2.2;
    const e = pool.sort((a, b) => sc(b) - sc(a))[0];
    chosen.add(e.id); usedWeek.add(e.id);
    items.push({ t: 'ex', id: e.id, ...scheme(p, i, e) });
  }
  if (p.goal === 'fatloss' || p.focus.includes('cardio')) items.push({ t: 'cardio', name: 'Brisk walk, easy jog or skipping', mins: 10 });
  return { type: 'gym', name: t.name, items, finish: 'cooldown', warm: '5 minutes: arm and hip circles, bodyweight squats, then a light first set of your first exercise.' };
}
function buildPlan(p) {
  const rnd = rng(hashStr(p.id) ^ (Date.now() & 0xffffffff));
  const days = Array.from({ length: 7 }, () => ({ type: 'rest', name: 'Rest', note: 'Rest day. A 20 to 30 minute walk helps you recover.' }));
  const gDays = p.goal === 'mobility' ? Math.min(p.days, 3) : p.days, yCount = p.goal === 'mobility' ? Math.max(p.yoga, 3) : p.yoga;
  const idxs = GYM_DAYS[gDays] || GYM_DAYS[3], split = SPLITS[gDays] || SPLITS[3], usedWeek = new Set();
  idxs.forEach((d, k) => { days[d] = buildGymDay(p, split[k], rnd, usedWeek, k); });
  const usedFlows = new Set(); let placed = 0;
  for (const d of YOGA_DAY_ORDER) {
    if (placed >= yCount) break;
    if (days[d].type !== 'rest') continue;
    const f = pickFlow(p, usedFlows, rnd); usedFlows.add(f.id);
    days[d] = { type: 'yoga', name: f.n, flow: f.id }; placed++;
  }
  const age = +p.age || 30;
  const tips = [];
  if (age >= 50) tips.push('Take longer rests and stop each set with a couple of reps left in the tank.');
  if (age < 18) tips.push('Focus on clean form and bodyweight control before adding heavy weight.');
  if (p.level === 'beginner') tips.push('Start light. If the last rep of a set looks sloppy, the weight is too heavy.');
  tips.push('Add a little weight or one rep when you can finish every set with good form.');
  return { v: 1, created: Date.now(), source: 'local', summary: `${gDays} gym day${gDays > 1 ? 's' : ''} and ${placed} yoga session${placed === 1 ? '' : 's'} a week, built for age ${p.age}, ${GOALS.find(g => g[0] === p.goal)[1].toLowerCase()}, using your equipment.`, tips, days };
}

/* ---------- alternatives for swap ---------- */
function altsFor(p, id, dayIdxN) {
  const e0 = EXMAP[id]; if (!e0) return [];
  const own = ownedSet(p), inDay = new Set((p.plan?.days[dayIdxN]?.items || []).map(i => i.id));
  const m = e0.primaryMuscles[0];
  return EX.filter(e => strengthOk(e) && e.id !== id && !inDay.has(e.id) && e.primaryMuscles[0] === m && eligible(p, e, own))
    .sort((a, b) => (b.equipment === e0.equipment) - (a.equipment === e0.equipment) || (b.mechanic === e0.mechanic) - (a.mechanic === e0.mechanic) || a.name.localeCompare(b.name)).slice(0, 14);
}

/* ---------- Gemini ---------- */
async function gemini(p, { system, prompt, json = false }) {
  if (!p.key) throw new Error('Add your Gemini key first (profile menu, then Gemini key).');
  const mid = String(p.model || 'gemini-2.5-flash').trim().replace(/^models\//i, '').toLowerCase().replace(/\s+/g, '-');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mid)}:generateContent`;
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: .7, ...(json ? { responseMimeType: 'application/json' } : {}) } };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  let r, j;
  try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': p.key }, body: JSON.stringify(body) }); j = await r.json().catch(() => ({})); }
  catch (e) { throw new Error('Could not reach Gemini. Check your internet connection.'); }
  if (!r.ok) {
    const m = j?.error?.message || '';
    if (r.status === 400 && /api key/i.test(m)) throw new Error('Gemini did not accept this key. Check it in settings.');
    if (r.status === 403) throw new Error('This key is not allowed to use Gemini. Check the key in Google AI Studio.');
    if (r.status === 404 || /model name|not found/i.test(m)) throw new Error('Google does not recognise that model ID. In settings, tap "Find models available to my key" and pick one.');
    if (r.status === 429) throw new Error('Gemini is rate limited right now. Wait a minute and try again.');
    throw new Error(m || 'Gemini returned an error (' + r.status + ').');
  }
  const t = (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
  if (!t.trim()) throw new Error('Gemini sent back an empty answer. Try again.');
  return t;
}
const profileBrief = p => `Age ${p.age}. Experience: ${p.level}. Goal: ${GOALS.find(g => g[0] === p.goal)[1]}. Focus areas: ${p.focus.map(f => FOCUS.find(x => x.id === f).label).join(', ') || 'none picked'}. Equipment: ${['bodyweight', ...p.equipment.map(q => EQUIP.find(x => x.id === q).label)].join(', ')}. Go easy on: ${p.limits.map(l => LIMITS.find(x => x.id === l).label).join(', ') || 'nothing'}. Gym days per week: ${p.days}. Yoga days per week: ${p.yoga}. Minutes per gym session: ${p.mins}.`;

async function aiPlan(p, notes) {
  const rnd = rng(hashStr(p.id) ^ Date.now()), own = ownedSet(p), cand = [];
  const muscles = ['chest', 'lats', 'middle back', 'traps', 'shoulders', 'biceps', 'triceps', 'forearms', 'abdominals', 'lower back', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors'];
  const okIds = new Set();
  for (const m of muscles) {
    const pool = EX.filter(e => strengthOk(e) && e.primaryMuscles[0] === m && eligible(p, e, own)).map(e => ({ e, k: (e.mechanic === 'compound' ? 2 : 0) + rnd() * 3 })).sort((a, b) => b.k - a.k).slice(0, 12);
    pool.forEach(({ e }) => { cand.push(`${e.id} | ${e.name} | ${e.equipment || 'body only'} | ${m} | ${e.mechanic || ''}`); okIds.add(e.id); });
  }
  const flows = FLOWS.map(f => `${f.id} | ${f.n} | ${flowMins(f)} min | ${f.tags.join(',')}`).join('\n');
  const prompt = `Create a 7-day training plan (Monday = day 0 to Sunday = day 6) for this person.
PERSON: ${profileBrief(p)}
${notes ? 'EXTRA REQUEST: ' + notes + '\n' : ''}RULES:
- Use exactly ${p.days} gym days and ${p.yoga} yoga days. All other days are rest.
- Gym items must use ONLY exercise ids from the EXERCISES list. Yoga days must use ONLY a flow id from the FLOWS list.
- About ${Math.max(3, Math.round(p.mins / 9))} exercises per gym day (fits ${p.mins} minutes). Order compound lifts first. Do not train the same big muscle group on back-to-back days.
- Respect the focus areas with extra volume, and keep age ${p.age} and the "go easy on" list in mind.
- reps is a string like "8-12". rest is seconds.
OUTPUT strict JSON only:
{"summary":"2 short sentences","tips":["3 short tips"],"days":[{"day":0,"type":"gym|yoga|rest","name":"short title","flow":"flow id (yoga days only)","items":[{"id":"exercise id","sets":3,"reps":"8-12","rest":60}]}]}
EXERCISES (id | name | equipment | muscle | type):
${cand.join('\n')}
FLOWS (id | name | length | tags):
${flows}`;
  const txt = await gemini(p, { system: 'You are an experienced, careful strength and yoga coach. Answer with JSON only.', prompt, json: true });
  let j; try { j = JSON.parse(txt.replace(/^```json\s*|```$/g, '').trim()); } catch (e) { throw new Error('Gemini sent a plan in a format the app could not read. Try again.'); }
  const local = buildPlan(p), days = [];
  for (let d = 0; d < 7; d++) {
    const g = (j.days || []).find(x => +x.day === d); let out = null;
    if (g?.type === 'gym') {
      const items = (g.items || []).filter(i => okIds.has(i.id)).map(i => ({ t: 'ex', id: i.id, sets: Math.max(1, Math.min(6, +i.sets || 3)), reps: String(i.reps || '8-12'), rest: Math.max(20, Math.min(240, +i.rest || 60)) }));
      if (items.length >= 2) out = { type: 'gym', name: String(g.name || 'Gym day').slice(0, 40), items, finish: 'cooldown', warm: '5 minutes: arm and hip circles, bodyweight squats, then a light first set of your first exercise.' };
    } else if (g?.type === 'yoga' && FMAP[g.flow]) out = { type: 'yoga', name: FMAP[g.flow].n, flow: g.flow };
    else if (g?.type === 'rest') out = { type: 'rest', name: 'Rest', note: 'Rest day. A 20 to 30 minute walk helps you recover.' };
    days.push(out || local.days[d]);
  }
  if (!days.some(d => d.type === 'gym')) throw new Error('Gemini did not return usable gym days. Try again.');
  return { v: 1, created: Date.now(), source: 'gemini', summary: String(j.summary || '').slice(0, 300), tips: (j.tips || []).slice(0, 4).map(String), days };
}

async function askCoach(p, q) {
  const recent = p.sessions.slice(-8).map(s => `${s.date} ${s.type} "${s.name}" ${s.mins || 0} min` + (s.type === 'gym' ? `, ${s.sets || 0} sets, volume ${Math.round(s.vol || 0)} kg` : '')).join('\n') || 'No sessions logged yet.';
  const plan = p.plan ? p.plan.days.map((d, i) => `${DS[i]}: ${d.type === 'gym' ? d.name + ' (' + d.items.map(x => x.t === 'ex' ? (EXMAP[x.id]?.name || x.id) : x.name).join('; ') + ')' : d.name}`).join('\n') : 'No plan yet.';
  const prompt = `PERSON: ${profileBrief(p)}\nCURRENT PLAN:\n${plan}\nRECENT SESSIONS:\n${recent}\n\nQUESTION: ${q}`;
  return gemini(p, { system: 'You are a friendly, practical gym and yoga coach. Be concise: short paragraphs or a few bullet points, plain language, kilograms. Give specific suggestions. You are not a doctor: for pain, injury or medical conditions, advise seeing a professional.', prompt });
}

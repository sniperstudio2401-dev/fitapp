'use strict';
/* Boot: open storage, load exercise data, restore unlocked profile, register service worker */
(async function boot() {
  $('#main').innerHTML = '<div class="picker"><h1>Iron &amp; Mat</h1><p class="mute">Loading...</p></div>';
  await kv.open();
  const saved = await kv.get('db');
  if (saved && Array.isArray(saved.profiles)) { DB = saved; DB.prefs = DB.prefs || { sound: true, voice: false }; }
  try { navigator.storage?.persist?.(); } catch (e) {}
  const loadEx = async url => { const r = await fetch(url); if (!r.ok) throw 0; return r.json(); };
  try { EX = await loadEx('exercises.json'); }
  catch (e) {
    try { EX = await loadEx('https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'); }
    catch (e2) { $('#main').innerHTML = '<div class="picker"><h1>Cannot load exercises</h1><p class="mute">Check your internet connection and reload.</p></div>'; return; }
  }
  EX.forEach(e => { e.images = e.images || []; e.primaryMuscles = e.primaryMuscles || []; e.secondaryMuscles = e.secondaryMuscles || []; e.instructions = e.instructions || []; });
  EXMAP = Object.fromEntries(EX.map(e => [e.id, e]));
  const u = sessionStorage.getItem('im.unlocked');
  cur = DB.profiles.find(p => p.id === u) || null;
  renderApp();
  if (!DB.profiles.length) A.newProfile();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();

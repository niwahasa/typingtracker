(() => {
 'use strict';

 const STORAGE_KEY = 'typing-speed-project-v1';
 const ids = ['user1', 'user2', 'user3'];
 const blank = () => ({ text: '', elapsedMs: 0, keyTimings: [] });
 const users = Object.fromEntries(ids.map(id => [id, blank()]));

 const select = document.getElementById('user');
 const area = document.getElementById('typing');
 const status = document.getElementById('status');

 let current = select.value;
 let startedAt = null;
 let previousKeyTime = null;
 let storageAvailable = true;

 // Load saved data, including data from the previous version.
 try {
 const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

 ids.forEach(id => {
 if (stored[id] && typeof stored[id].text === 'string' &&
 Number.isFinite(stored[id].elapsedMs)) {
 users[id] = {
 text: stored[id].text,
 elapsedMs: Math.max(0, stored[id].elapsedMs),
 keyTimings: Array.isArray(stored[id].keyTimings)
 ? stored[id].keyTimings.filter(item =>
 item && typeof item.key === 'string' &&
 (item.lagMs === null ||
 (Number.isFinite(item.lagMs) && item.lagMs >= 0))
 )
 : []
 };
 }
 });
 } catch (error) {
 storageAvailable = false;
 }

 function elapsed(id) {
 return users[id].elapsedMs +
 (id === current && startedAt !== null ? Date.now() - startedAt : 0);
 }

 function speed(id) {
 const minutes = elapsed(id) / 60000;
 return minutes > 0
 ? Math.round((users[id].text.length / 5) / minutes)
 : 0;
 }

 function render() {
 ids.forEach(id => {
 document.getElementById(id + '-speed').textContent = speed(id) + ' WPM';
 });
 }

 // Show the selected user's character counts and timing table.
 function renderTimings() {
 const timings = users[current].keyTimings;
 document.getElementById('key-count').textContent = timings.length;
 document.getElementById('text-count').textContent =
 Array.from(users[current].text).length;

 const rows = document.getElementById('timing-rows');
 rows.replaceChildren();

 timings.forEach((item, index) => {
 const row = document.createElement('tr');
 const values = [
 String(index + 1),
 item.key === ' ' ? 'Space' : item.key,
 item.lagMs === null ? 'First key' : item.lagMs + ' ms'
 ];

 values.forEach(value => {
 const cell = document.createElement('td');
 cell.textContent = value;
 row.appendChild(cell);
 });
 rows.appendChild(row);
 });
 }

 function save() {
 const snapshot = Object.fromEntries(ids.map(id => [id, {
 text: users[id].text,
 elapsedMs: elapsed(id),
 keyTimings: users[id].keyTimings
 }]));

 try {
 localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
 storageAvailable = true;
 } catch (error) {
 storageAvailable = false;
 }

 if (!storageAvailable) {
 status.textContent = 'Browser storage unavailable. Download results before closing.';
 }
 }

 function pause() {
 previousKeyTime = null;
 if (startedAt !== null) {
 users[current].elapsedMs += Date.now() - startedAt;
 startedAt = null;
 }
 save();
 render();
 }

 area.value = users[current].text;
 render();
 renderTimings();

 // Record printable character keys in this text box only.
 area.addEventListener('keydown', event => {
 if (event.ctrlKey || event.altKey || event.metaKey ||
 event.isComposing || Array.from(event.key).length !== 1) return;

 const now = performance.now();
 const lagMs = previousKeyTime === null
 ? null
 : Math.round(now - previousKeyTime);

 users[current].keyTimings.push({ key: event.key, lagMs });
 previousKeyTime = now;
 save();
 renderTimings();
 });

 area.addEventListener('input', () => {
 if (startedAt === null) startedAt = Date.now();
 users[current].text = area.value;
 renderTimings();
 status.textContent = 'Recording ' + select.options[select.selectedIndex].text + '.';
 save();
 render();
 });

 select.addEventListener('change', () => {
 pause();
 current = select.value;
 area.value = users[current].text;
 status.textContent = storageAvailable
 ? 'Paused. Start typing to record this user.'
 : 'Browser storage unavailable. Download results before closing.';
 render();
 renderTimings();
 });

 document.getElementById('finish').addEventListener('click', () => {
 pause();
 status.textContent = storageAvailable
 ? 'Paused. Type again to continue.'
 : 'Browser storage unavailable. Download results before closing.';
 });

 document.getElementById('reset').addEventListener('click', () => {
 const name = select.options[select.selectedIndex].text;
 if (!confirm('Clear the text and results for ' + name + '?')) return;

 startedAt = null;
 previousKeyTime = null;
 users[current] = blank();
 area.value = '';
 save();
 render();
 renderTimings();
 if (storageAvailable) status.textContent = 'Selected user reset.';
 });

 document.getElementById('download').addEventListener('click', () => {
 pause();
 const results = ids.map((id, i) => ({
 user: 'User ' + (i + 1),
 text: users[id].text,
 elapsedSeconds: Math.round(users[id].elapsedMs / 1000 * 10) / 10,
 wordsPerMinute: speed(id),
 charactersInText: Array.from(users[id].text).length,
 characterKeyPresses: users[id].keyTimings.length,
 keyTimings: users[id].keyTimings
 }));

 const file = new Blob(
 [JSON.stringify({ savedAt: new Date().toISOString(), results }, null, 2)],
 { type: 'application/json' }
 );
 const url = URL.createObjectURL(file);
 const link = document.createElement('a');
 link.href = url;
 link.download = 'typing-results.json';
 document.body.appendChild(link);
 link.click();
 link.remove();
 setTimeout(() => URL.revokeObjectURL(url), 1000);
 status.textContent = 'Results downloaded. Type again to continue.';
 });

 setInterval(() => {
 if (startedAt !== null) render();
 }, 1000);
 window.addEventListener('pagehide', save);
})();
//incase you find a bug contact me on my email: salmaobrein9@gmail.com
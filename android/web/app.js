// Only in the Android app: keeps the play records on the phone, shares them as text, and handles the back button.
(() => {
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, $ = id => document.getElementById(id);
  // The game sends its records to a database when it runs in Claude. Here the walks stay on the phone. battle.js already keeps the fights.
  const db = { doc: path => ({ set: async data => { const [kind, id] = path.split('/'); if (kind !== 'runs') return; const all = read('dim3-app-runs', {}); all[id] = data; try { localStorage.setItem('dim3-app-runs', JSON.stringify(all)); } catch {} } }) };
  const ready = new Promise(r => addEventListener('load', () => r()));
  window.claude = { use: async name => { await ready; return name === 'db' ? db : null; } }; // walk.js has to be there first
  const COLS = ['at', 'player', 'mode', 'place', 'result', 'turns', 'seconds', 'hard', 'team', 'alive', 'up', 'strikes', 'behind', 'lift', 'rubble', 'undos', 'training', 'run'];
  const records = () => ['Dim Flats play records, Android app VERSION', COLS.join(','), ...read('dim3-fights', []).map(f => COLS.map(k => f[k] ?? '').join(',')), 'Walks', ...Object.values(read('dim3-app-runs', {})).map(r => JSON.stringify(r))].join('\n');
  const shown = e => e && !e.hidden && e.getClientRects().length > 0;
  window.App = { records, back() { // true when something on the page used it
    const d = [...document.querySelectorAll('dialog[open]')].pop();
    if (d) { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return true; }
    if (shown($('battle'))) { if (!$('b-leave').disabled) $('b-leave').click(); return true; }
    return false;
  } };
  // Android gives no click when a finger stays on a button for half a second, or when a slow phone is late to notice that it left. The game waits for clicks, so make up the missing one.
  let down = null, due = 0, made = null;
  addEventListener('pointerdown', e => { clearTimeout(due); made = null; down = e.pointerType === 'touch' && e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp, on: e.target } : null; }, true);
  addEventListener('pointercancel', () => { down = null; }, true);
  addEventListener('pointerup', e => {
    const d = down, on = d?.on; down = null; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    due = setTimeout(() => { // a real click comes before this, and stops it
      if (!on.isConnected || on.closest('button')?.disabled || document.elementFromPoint(d.x, d.y) !== on) return;
      on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, detail: 1, clientX: d.x, clientY: d.y })); made = on;
    }, e.timeStamp - d.t > 350 ? 60 : 400);
  }, true);
  addEventListener('click', e => { if (!e.isTrusted) return; clearTimeout(due); if (made) { made = null; e.stopImmediatePropagation(); e.preventDefault(); } }, true); // the real one came after all
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button'); b.className = 'grey'; b.id = 'records'; b.textContent = 'Share play records'; b.style.cssText = 'width:100%;margin-top:10px';
    b.addEventListener('click', () => AndroidApp.share(records())); $('dMap').append(b);
  });
})();

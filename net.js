/* 우리 반을 찾아라 — 인터넷 연결 (Firebase paperboom, 칸 이름 hiddenpicture) */
const firebaseConfig = {
  apiKey: "AIzaSyBGeoUHm3P6_SnodXkL4pPe0ELxBKow7WE",
  authDomain: "paperboom.firebaseapp.com",
  databaseURL: "https://paperboom-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "paperboom",
  storageBucket: "paperboom.firebasestorage.app",
  messagingSenderId: "128502426641",
  appId: "1:128502426641:web:433b6d35066051f076d5b0",
  measurementId: "G-MKH90PQ4VT"
};
const DB_ROOT = 'hiddenpicture';   // 이 게임 데이터가 들어가는 칸 (다른 게임과 안 섞임)
const QS = new URLSearchParams(location.search);
const DEMO = QS.has('demo');       // ?demo = 시험 모드 (인터넷 없이 이 컴퓨터 안에서만)
const ROOT = DB_ROOT + '/main';    // 반 구분 없이 모두 한곳
const TEACHER_PW = '1234';
const OPEN_HOURS = 12;             // 켜 둔 채 잊어도 이 시간이 지나면 저절로 잠김

let DB = null, serverOffset = 0, connected = true;
const serverNow = () => Date.now() + serverOffset;

function loadScript(src) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
}

/* 시험 모드: 같은 브라우저의 탭끼리 localStorage로 주고받는 가짜 DB (Firebase와 같은 사용법) */
function makeFakeDB() {
  const KEY = 'hiddenpicture_demo_db';
  let tree = {};
  try { tree = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { tree = {}; }
  const listeners = [];
  const split = p => String(p || '').split('/').filter(Boolean);
  const clone = v => v === undefined ? null : JSON.parse(JSON.stringify(v));
  function get(p) { let o = tree; for (const k of split(p)) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o === undefined ? null : o; }
  function setAt(p, v) {
    const ks = split(p);
    if (!ks.length) { tree = v && typeof v === 'object' ? clone(v) : {}; return; }
    let o = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    if (v === null || v === undefined) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = clone(v);
  }
  const load = () => { try { tree = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {} };
  let pending = false;
  function commit() {
    try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {}
    if (!pending) { pending = true; Promise.resolve().then(() => { pending = false; fire(); }); }
  }
  window.addEventListener('storage', e => { if (e.key === KEY) { try { tree = JSON.parse(e.newValue || '{}'); } catch (x) {} fire(); } });
  const snap = (v, p) => ({ val: () => clone(v), key: split(p).pop() || null, exists: () => v !== null });
  function fire() {
    for (const l of listeners.slice()) {
      const v = get(l.path);
      if (l.type === 'value') { const s = JSON.stringify(v); if (s !== l.last) { l.last = s; l.cb(snap(v, l.path)); } }
      else if (l.type === 'child_added' && v && typeof v === 'object') {
        for (const k of Object.keys(v)) if (!l.known.has(k)) { l.known.add(k); l.cb(snap(v[k], l.path + '/' + k)); }
      }
    }
  }
  let pushN = 0;
  function ref(path) {
    path = split(path).join('/');
    return {
      path,
      child: c => ref(path + '/' + c),
      set: v => { load(); setAt(path, v); commit(); return Promise.resolve(); },
      update: obj => { load(); for (const k of Object.keys(obj)) setAt(path + '/' + k, obj[k]); commit(); return Promise.resolve(); },
      remove: () => { load(); setAt(path, null); commit(); return Promise.resolve(); },
      push: v => { const k = Date.now().toString(36) + (pushN++).toString(36).padStart(4, '0') + Math.random().toString(36).slice(2, 5); if (v !== undefined) { setAt(path + '/' + k, v); commit(); } return ref(path + '/' + k); },
      once: () => Promise.resolve(snap(get(path), path)),
      on: (type, cb) => {
        const l = { path, type, cb, last: undefined, known: new Set() };
        listeners.push(l);
        const v = get(path);
        if (type === 'value') { l.last = JSON.stringify(v); setTimeout(() => cb(snap(v, path)), 0); }
        else if (type === 'child_added' && v && typeof v === 'object') { const ks = Object.keys(v); ks.forEach(k => l.known.add(k)); setTimeout(() => ks.forEach(k => cb(snap(v[k], path + '/' + k))), 0); }
        return cb;
      },
      off: (type, cb) => { for (let i = listeners.length - 1; i >= 0; i--) { const l = listeners[i]; if (l.path === path && (!type || l.type === type) && (!cb || l.cb === cb)) listeners.splice(i, 1); } },
      transaction: fn => { const cur = clone(get(path)); const nv = fn(cur); if (nv === undefined) return Promise.resolve({ committed: false, snapshot: snap(cur, path) }); setAt(path, nv); commit(); return Promise.resolve({ committed: true, snapshot: snap(nv, path) }); },
      onDisconnect: () => ({ remove: () => Promise.resolve(), set: () => Promise.resolve(), cancel: () => Promise.resolve() })
    };
  }
  return { ref, fake: true };
}

async function connectDB(onConn) {
  if (DEMO) { DB = makeFakeDB(); connected = true; onConn && onConn(true); return true; }
  try {
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js');
    await loadScript('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');
    firebase.initializeApp(firebaseConfig);
    await firebase.auth().signInAnonymously();
    const fdb = firebase.database();
    DB = { ref: p => fdb.ref(p), fake: false };
    fdb.ref('.info/serverTimeOffset').on('value', s => { serverOffset = s.val() || 0; });
    fdb.ref('.info/connected').on('value', s => { connected = !!s.val(); onConn && onConn(connected); });
    return true;
  } catch (e) {
    console.error(e); connected = false; onConn && onConn(false); return false;
  }
}
const R = p => DB.ref(ROOT + (p ? '/' + p : ''));

const isOpen = c => !!(c && c.open) && serverNow() - (c.openedAt || 0) < OPEN_HOURS * 3600 * 1000;
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h | 0; };

// Data layer. Uses Firebase (login + Firestore with offline cache) when configured,
// otherwise a demo store that keeps bookings in this browser only.
import { firebaseConfig } from './firebase-config.js';

export const FIREBASE_VERSION = '11.0.2';
const SDK = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;

export function isConfigured() {
  return Boolean(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);
}

export async function createStore() {
  return isConfigured() ? firebaseStore() : demoStore();
}

async function firebaseStore() {
  const [{ initializeApp }, authMod, fs] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = authMod.getAuth(app); // session is kept in IndexedDB, so it survives offline restarts
  const db = fs.initializeFirestore(app, {
    localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
  });
  let unsub = null;
  let onError = () => {};
  const col = () => fs.collection(db, 'users', auth.currentUser.uid, 'bookings');

  return {
    mode: 'firebase',
    set onError(fn) { onError = fn; },
    onAuth(cb) {
      authMod.onAuthStateChanged(auth, (u) => cb(u ? { email: u.email, uid: u.uid } : null));
    },
    login: (email, password) => authMod.signInWithEmailAndPassword(auth, email, password),
    async logout() {
      if (unsub) { unsub(); unsub = null; }
      await authMod.signOut(auth);
    },
    subscribe(cb) {
      if (unsub) unsub();
      unsub = fs.onSnapshot(col(), { includeMetadataChanges: true }, (snap) => {
        cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })), snap.metadata.hasPendingWrites);
      }, (err) => onError(err));
    },
    // Writes are not awaited: offline they stay queued until the phone is back online,
    // and onSnapshot already shows them locally.
    save(booking) {
      const { id, ...data } = booking;
      const ref = id ? fs.doc(col(), id) : fs.doc(col());
      data.updatedAt = fs.serverTimestamp();
      fs.setDoc(ref, data).catch(onError);
      return ref.id;
    },
    remove(id) {
      fs.deleteDoc(fs.doc(col(), id)).catch(onError);
    },
  };
}

// Sample bookings for demo mode, placed around today's date so every screen has something to show.
function sampleBookings() {
  const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const b = (id, name, phone, inDay, outDay, guests, arrival, notes) =>
    ({ id, name, phone, checkIn: day(inDay), checkOut: day(outDay), guests, arrival, notes });
  return [
    b('demo1', 'Andi Pratama', '0812 0000 1001', -21, -19, 5, '', 'Keluarga, 3 anak'),
    b('demo2', 'Maya Sari', '0813 0000 1002', -12, -9, 4, '15:00', ''),
    b('demo3', 'Siti Rahma', '0812 0000 1003', -2, 0, 4, '', 'Minta handuk tambahan'),
    b('demo4', 'Budi Santoso', '0812 0000 1004', 0, 1, 6, '14:00', 'Bawa anak kecil, butuh kasur tambahan'),
    b('demo5', 'Dewi Lestari', '0857 0000 1005', 1, 4, 3, '19:00', 'Datang malam'),
    b('demo6', 'Rizky Hidayat', '0878 0000 1006', 7, 10, 8, '13:00', 'Rombongan kantor'),
    b('demo7', 'Sarah Johnson', '+44 7700 900123', 14, 17, 2, '16:00', 'Guests from the UK, English only'),
    b('demo8', 'Fajar Nugroho', '', 24, 26, 4, '', 'Booking lewat telepon, DP belum masuk'),
  ];
}

function demoStore() {
  const KEY = 'kalyana-demo-bookings';
  const AUTH = 'kalyana-demo-login';
  let listener = null;
  let authCb = null;
  if (localStorage.getItem(KEY) === null) localStorage.setItem(KEY, JSON.stringify(sampleBookings()));
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const write = (list) => { localStorage.setItem(KEY, JSON.stringify(list)); listener && listener(read(), false); };

  return {
    mode: 'demo',
    set onError(_) {},
    onAuth(cb) { authCb = cb; cb(localStorage.getItem(AUTH) ? { email: 'demo', uid: 'demo' } : null); },
    async login() { localStorage.setItem(AUTH, '1'); authCb && authCb({ email: 'demo', uid: 'demo' }); },
    async logout() { localStorage.removeItem(AUTH); listener = null; authCb && authCb(null); },
    subscribe(cb) { listener = cb; cb(read(), false); },
    save(booking) {
      const list = read();
      const id = booking.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
      const i = list.findIndex((b) => b.id === id);
      const item = { ...booking, id };
      if (i >= 0) list[i] = item; else list.push(item);
      write(list);
      return id;
    },
    remove(id) { write(read().filter((b) => b.id !== id)); },
  };
}

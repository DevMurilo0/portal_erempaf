import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, onIdTokenChanged, signInWithEmailAndPassword, setPersistence, browserLocalPersistence, connectAuthEmulator, updateCurrentUser, signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emulators');
const firebaseConfig = {
  apiKey: local ? 'demo-key' : 'AIzaSyDgMBfsuR66vQiz5hG5F2OkhiTE_H1ZCTk',
  authDomain: 'portal-erempaf.firebaseapp.com',
  projectId: local ? 'demo-erempaf' : 'portal-erempaf',
  messagingSenderId: '124907592592', appId: '1:124907592592:web:a9de2e6959a768c7d4b115'
};
const defaultApp = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
const turmaDaPagina = /^\/series\/([123]ano)\/([a-f])\/(?:index\.html)?$/.exec(location.pathname);
const turmaId = turmaDaPagina ? `${turmaDaPagina[1]}-${turmaDaPagina[2]}` : null;
const appName = turmaId ? `portal-turma-${turmaId}` : '[DEFAULT]';
export const app = turmaId ? (getApps().find(a => a.name === appName) || initializeApp(firebaseConfig, appName)) : defaultApp;
export const auth = getAuth(app);
// Mantém o login entre páginas e novas visitas no mesmo navegador.
export const db = getFirestore(app);
export const emulators = local;
if (local) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
// Each named FirebaseApp has its own persisted Auth state; Firestore uses the same app.
// FCM continues to use the default app so device registrations are unchanged.
const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(error => {
  console.error('Não foi possível manter a sessão local', error);
});
const sessionReady = (async () => {
  await persistenceReady;
  await auth.authStateReady();
  if (!turmaId || auth.currentUser) return;
  // Migrate the previous global session only if its email belongs to this exact class.
  // Do not automatically grant another class access, even for a multi-class administrator.
  const migrationKey = 'portal-auth-migrated:' + turmaId;
  try {
    if (localStorage.getItem(migrationKey) === '1') return;
    const legacyAuth = getAuth(defaultApp);
    if (local) connectAuthEmulator(legacyAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
    await legacyAuth.authStateReady();
    const legacy = legacyAuth.currentUser;
    if (!legacy || !emailDaTurma(turmaId) || legacy.email?.toLowerCase() !== emailDaTurma(turmaId)) return;
    // Firebase validates the existing account; transfer using its official SDK, never a password.
    const { claims } = await legacy.getIdTokenResult(true);
    if (auth.currentUser || !canEdit(turmaId, claims, legacy)) return;
    await updateCurrentUser(auth, legacy);
    localStorage.setItem(migrationKey, '1');
  } catch (error) {
    console.warn('Não foi possível reaproveitar a sessão anterior desta turma.', error);
  }
})();
const subscribers = new Set();
let session = { user: null, claims: {}, ready: false };
let version = 0;
// Wait for restoration/migration before showing the login dialog.
void sessionReady.then(() => onIdTokenChanged(auth, async user => {
  const current = ++version;
  let claims = {};
  try { claims = user ? (await user.getIdTokenResult()).claims : {}; } catch (e) { console.error('Permissões indisponíveis', e); }
  if (current !== version) return;
  session = { user, claims, ready: true };
  subscribers.forEach(fn => fn(session));
}));
export function observeSession(fn) {
  subscribers.add(fn);
  if (session.ready) queueMicrotask(() => subscribers.has(fn) && fn(session));
  return () => subscribers.delete(fn);
}
function emailDaTurma(turma) {
  // Atualmente só A–E possuem contas reais. 1º F e 3º F ficam sem editor até existirem novamente.
  return /^[123]ano-[a-e]$/.test(turma) ? turma.replace('-', '') + '@erempaf.com' : null;
}
export function canEdit(turma, claims = session.claims, user = session.user) {
  const porClaim = Array.isArray(claims.editorTurmas) && claims.editorTurmas.includes(turma);
  const emailEsperado = emailDaTurma(turma);
  const porContaDaTurma = !!emailEsperado && user?.email?.toLowerCase() === emailEsperado;
  return porClaim || porContaDaTurma;
}
export async function requireEditor(turma) {
  const user = auth.currentUser;
  if (!user) throw new Error('Faça login para editar esta turma.');
  const claims = (await user.getIdTokenResult()).claims;
  if (!canEdit(turma, claims, user)) throw new Error('Esta conta não tem permissão para editar esta turma.');
  return user;
}
export const login = async (email, password) => {
  await sessionReady;
  const result = await signInWithEmailAndPassword(auth, email, password);
  if (turmaId) {
    let allowed = false;
    try {
      const { claims } = await result.user.getIdTokenResult();
      allowed = canEdit(turmaId, claims, result.user);
    } catch {}
    if (!allowed) {
      await signOut(auth);
      const error = new Error('Esta conta não tem permissão para acessar esta turma.');
      error.code = 'portal/turma-incorreta';
      throw error;
    }
  }
  return result;
};

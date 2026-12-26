import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence,
  browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup,
  onAuthStateChanged, signOut
} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';

export function connect(config) {
  const auth = initializeAuth(initializeApp(config), {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence]
  });
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  return {
    listen: (next, error) => onAuthStateChanged(auth, next, error),
    login: () => signInWithPopup(auth, provider, browserPopupRedirectResolver),
    logout: () => signOut(auth)
  };
}

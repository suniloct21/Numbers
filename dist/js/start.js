import {APP_VERSION} from './version.js';
import {firebaseConfig, familyUids} from './firebase-config.js';
import {observeFamily} from './auth.js';
import {startPlay, stopPlay} from './app.js';

const find = selector => document.querySelector(selector);
find('#app-version').textContent = 'v'+APP_VERSION;
const shell = find('.shell');
const login = find('#login');
const action = find('#auth-action');
const photo = find('#profile-photo');
const name = find('#profile-name');
let session;
let activeUid;

function lock(message, mode) {
  shell.hidden = true;
  if (activeUid) stopPlay();
  activeUid = undefined;
  name.textContent = name.title = '';
  photo.hidden = true;
  photo.removeAttribute('src');
  login.hidden = false;
  find('#auth-message').textContent = message;
  action.disabled = mode === 'busy';
  action.dataset.mode = mode;
  find('#auth-label').textContent = ({
    login:'Sign in with Google', busy:'Please wait…', logout:'Retry sign out', reload:'Reload'
  })[mode];
}

function open(user) {
  if (activeUid && user.uid !== activeUid) stopPlay();
  name.textContent = name.title = user.displayName?.trim() || 'Family member';
  photo.hidden = true;
  photo.removeAttribute('src');
  if (user.photoURL?.startsWith('https://')) {
    photo.src = user.photoURL;
    photo.hidden = false;
  }
  login.hidden = true;
  shell.hidden = false;
  if (activeUid !== user.uid) startPlay();
  activeUid = user.uid;
}

photo.onerror = () => { photo.hidden = true; };
action.onclick = () => {
  if (action.dataset.mode === 'reload') location.reload();
  else if (action.dataset.mode === 'logout') session.logout();
  else session.login();
};
find('#logout').onclick = () => session.logout();

async function init() {
  if (!['appId','apiKey','authDomain','projectId'].every(k => firebaseConfig[k]?.trim()) ||
      !Array.isArray(familyUids)) {
    lock('Family sign-in isn’t configured yet. Ask a parent to finish setup.', 'reload');
    return;
  }
  try {
    const {connect} = await import('./firebase-client.js');
    session = observeFamily(connect(firebaseConfig),familyUids,{lock,open});
  } catch {
    lock('Could not start sign-in. Check the connection and Firebase settings.', 'reload');
  }
}
init();

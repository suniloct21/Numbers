export function approved(user, family) {
  return !!user && user.emailVerified === true && !!user.uid &&
    family.includes(user.uid) &&
    user.providerData.some(p => p.providerId === 'google.com');
}

export function signInMessage(error) {
  switch (error?.code) {
    case 'auth/cancelled-popup-request':
    case 'auth/popup-closed-by-user':
      return 'Sign-in cancelled. Try again when you’re ready.';
    case 'auth/popup-blocked':
      return 'Allow pop-ups for this site, then try again.';
    case 'auth/network-request-failed':
      return 'Check your internet connection and try again.';
    case 'auth/configuration-not-found':
    case 'auth/unauthorized-domain':
    case 'auth/operation-not-allowed':
    case 'auth/invalid-api-key':
      return 'Google sign-in needs configuration. Ask a parent to check Firebase settings.';
    default:
      return 'Could not sign in. Please try again.';
  }
}

// Only the listener may grant access, including after a reload or tab change.
export function observeFamily(client, family, view) {
  let reason = '';
  let revision = 0;
  async function leave(message = 'You’re signed out.') {
    const current = ++revision;
    reason = message;
    view.lock('Signing out…', 'busy');
    try {
      await client.logout();
    } catch {
      if (current === revision) view.lock('Could not sign out. Please retry.', 'logout');
    }
  }
  client.listen(user => {
    revision++;
    if (!user) {
      view.lock(reason, 'login');
      reason = '';
    } else if (!approved(user, family)) {
      leave('This account isn’t on the family list. Choose an approved Google account.');
    } else {
      reason = '';
      view.open(user);
    }
  }, () => {
    revision++;
    view.lock('Could not check your session. Please reload.', 'reload');
  });
  return {
    async login() {
      const current = ++revision;
      view.lock('Waiting for Google…', 'busy');
      try {
        await client.login();
      } catch (error) {
        if (current === revision) view.lock(signInMessage(error), 'login');
      }
    },
    logout: () => leave()
  };
}

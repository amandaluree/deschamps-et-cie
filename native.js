// The only place the game touches Capacitor. In a browser every call does nothing.
// Save mirror: copies every `dc-` localStorage key into Capacitor Preferences,
// because iOS can wipe a WebView's localStorage when the phone runs low on space.
window.Native = (() => {
  const cap = window.Capacitor;
  const isNative = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const PREFIX = 'dc-';
  const prefs = isNative && cap.Plugins && cap.Plugins.Preferences;
  const haptic = isNative && cap.Plugins && cap.Plugins.Haptics;
  if (prefs) {
    const set = localStorage.setItem.bind(localStorage), rem = localStorage.removeItem.bind(localStorage);
    localStorage.setItem = (k, v) => { set(k, v); if (k.startsWith(PREFIX)) prefs.set({ key: k, value: String(v) }); };
    localStorage.removeItem = k => { rem(k); if (k.startsWith(PREFIX)) prefs.remove({ key: k }); };
    prefs.keys().then(async ({ keys }) => {
      let restored = false;
      for (const k of keys) if (k.startsWith(PREFIX) && localStorage.getItem(k) == null) {
        const { value } = await prefs.get({ key: k }); if (value != null) { set(k, value); restored = true; }
      }
      if (restored && !sessionStorage.getItem('dc-restored')) { sessionStorage.setItem('dc-restored', '1'); location.reload(); }
    });
  }
  return {
    isNative,
    tap() { if (haptic) haptic.impact({ style: 'LIGHT' }); },
    thud() { if (haptic) haptic.impact({ style: 'MEDIUM' }); },
  };
})();

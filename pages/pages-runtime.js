/* GitHub Pages adapter: all content continues to use the existing Firebase. */
(function () {
  'use strict';
  const baseURL = new URL('../', document.currentScript.src);
  const base = baseURL.pathname;
  const musicFiles = __MUSIC_FILES__;
  function url(value) {
    const text = String(value || '');
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(text)) return new URL(text, baseURL).href;
    if (/^[?#]/.test(text)) return new URL(text, location.href).href;
    if (base !== '/' && (text === base.slice(0, -1) || text.startsWith(base))) return new URL(text, baseURL).href;
    return new URL(text.replace(/^\/+/, ''), baseURL).href;
  }
  function path(value) {
    const pathname = new URL(value, baseURL).pathname;
    if (pathname === base.slice(0, -1)) return '/';
    return pathname.startsWith(base) ? '/' + pathname.slice(base.length) : pathname;
  }
  function driveImage(id, width = 1600) {
    return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + width;
  }
  function musicSource(record) {
    const source = String(record?.src || record?.driveUrl || '').trim();
    const drive = String(record?.driveUrl || '').trim();
    const id = globalThis.BurrowCore?.driveId(drive) || globalThis.BurrowCore?.driveId(source) || source.match(/\/audio\/([A-Za-z0-9_-]{10,150})(?:[?#]|$)/)?.[1];
    if (id) return musicFiles[id] ? url(musicFiles[id]) : 'https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id);
    if (/^\/?assets\//.test(source)) return url(source);
    try { const parsed = new URL(source); return /^https?:$/.test(parsed.protocol) ? parsed.href : ''; } catch { return ''; }
  }
  globalThis.BurrowPages = { base, url, path, driveImage, musicSource };
})();

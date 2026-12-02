/* GitHub Pages adapter: all content continues to use the existing Firebase. */
(function () {
  'use strict';
  const baseURL = new URL('../', document.currentScript.src);
  const base = baseURL.pathname;
  const musicFiles = {"1vuUCVpDWasgVrX0JXfyF4tbnzJjpUS-u":"assets/music/1vuUCVpDWasgVrX0JXfyF4tbnzJjpUS-u.mp3","11uwCIYRb8a1kbRF-ie4RvSNNS1j0Ux7L":"assets/music/11uwCIYRb8a1kbRF-ie4RvSNNS1j0Ux7L.mp3","1w7648g1OgtVeNZ23zzXKgJWtf_RLLQ7c":"assets/music/1w7648g1OgtVeNZ23zzXKgJWtf_RLLQ7c.mp3","1SCuzBg5IuKfgxf9sNZUeUJ2GM7vJr1gK":"assets/music/1SCuzBg5IuKfgxf9sNZUeUJ2GM7vJr1gK.mp3","1NNznZ3JgqS3cj2xw1Jrhuaxn231V5kIi":"assets/music/1NNznZ3JgqS3cj2xw1Jrhuaxn231V5kIi.mp3","1Y-RsHWXDBae30FFgYE1OOoBSzef4aL8P":"assets/music/1Y-RsHWXDBae30FFgYE1OOoBSzef4aL8P.mp3","1UaRoXxGUwD4G81DkAgEeiIXpS7EYVaFn":"assets/music/1UaRoXxGUwD4G81DkAgEeiIXpS7EYVaFn.mp3","1dlzxWH0tqAwrfKVmLb0M8BNedX0-rHzv":"assets/music/1dlzxWH0tqAwrfKVmLb0M8BNedX0-rHzv.mp3","1bF-2fI93SnhrtR-izbzEJXA6IDoVcPqr":"assets/music/1bF-2fI93SnhrtR-izbzEJXA6IDoVcPqr.mp3","1SCIYGmqgP96tl__IikWofnQmBF_rffGd":"assets/music/1SCIYGmqgP96tl__IikWofnQmBF_rffGd.mp3","1TAJFG_ooe4wJQe5wVz2TnAICgH6xXbNr":"assets/music/1TAJFG_ooe4wJQe5wVz2TnAICgH6xXbNr.mp3","1wNY_fzXZCvdJabnWf8F_c0ghD6TwLmC7":"assets/music/1wNY_fzXZCvdJabnWf8F_c0ghD6TwLmC7.mp3","118A3VIpa0xR-aJFqaYi3pC28YEx42Ago":"assets/music/118A3VIpa0xR-aJFqaYi3pC28YEx42Ago.mp3","1T-wrzXVvPnDxXjdGFnDhs1fyItsZw22B":"assets/music/1T-wrzXVvPnDxXjdGFnDhs1fyItsZw22B.mp3","1L6flSZ6vQsV6CqPbm56BOBjmFV5X8mwW":"assets/music/1L6flSZ6vQsV6CqPbm56BOBjmFV5X8mwW.mp3","1KKBNuxpFYr3YYyDHKy6nCQDbDDollnxc":"assets/music/1KKBNuxpFYr3YYyDHKy6nCQDbDDollnxc.mp3","1Wnf1NJMF2XqKMScEoWsgT2p8u-vbM57r":"assets/music/1Wnf1NJMF2XqKMScEoWsgT2p8u-vbM57r.mp3","1HXNgU39-JmQRM0hkLXRPdQ3YYEqYZ63S":"assets/music/1HXNgU39-JmQRM0hkLXRPdQ3YYEqYZ63S.mp3","1SWmDtv8r5Kr96VFta_qfWuqV2l6qm8jY":"assets/music/1SWmDtv8r5Kr96VFta_qfWuqV2l6qm8jY.mp3","1bpY8l9uIfozKPr_sZmzp5V-6BYZH-Vb8":"assets/music/1bpY8l9uIfozKPr_sZmzp5V-6BYZH-Vb8.mp3"};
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

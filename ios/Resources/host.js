/* Air.INC iOS host: implements the AirHost contract on top of WKWebView message handlers. */
(function () {
  var pend = {}, seq = 0, lis = {};
  function post(o) { try { window.webkit.messageHandlers.air.postMessage(o); } catch (e) { } }
  // artwork comes back as "/art/<id>.jpg"; the page only accepts absolute http(s) URLs (otherwise it prefixes file://)
  function fix(arr) { if (arr && arr.length) for (var i = 0; i < arr.length; i++) { var t = arr[i]; if (t && typeof t.art === 'string' && t.art.charAt(0) === '/') t.art = location.origin + t.art; } return arr; }
  window.__airReply = function (id, ok, v) { var p = pend[id]; if (!p) return; delete pend[id]; if (ok && p.ch === 'lib:load') fix(v); ok ? p.res(v) : p.rej(new Error(String(v))); };
  window.__airEmit = function (ch, args) { if (ch === 'lib:update' && args) fix(args[0]);
    (lis[ch] || []).forEach(function (f) { try { f.apply(null, args || []); } catch (e) { } }); };
  function b64(u8) { var s = '', n = 0x8000; for (var i = 0; i < u8.length; i += n) s += String.fromCharCode.apply(null, u8.subarray(i, i + n)); return btoa(s); }
  /* ---- native audio element: same surface the bridge uses from <audio>, backed by the Swift AVAudioEngine ---- */
  var AL = {}, au = { _src: '', paused: true, ended: false, error: null, _dur: NaN, _pos: 0, _ts: 0, _rate: 1, _pl: false, volume: 1, preservesPitch: true, preload: 'auto', crossOrigin: '' };
  function fire(ev) { (AL[ev] || []).forEach(function (f) { try { f.call(au, { type: ev }); } catch (e) { } }); }
  au.addEventListener = function (ev, f) { (AL[ev] = AL[ev] || []).push(f); };
  au.removeEventListener = function (ev, f) { AL[ev] = (AL[ev] || []).filter(function (x) { return x !== f; }); };
  Object.defineProperty(au, 'src', { get: function () { return au._src; }, set: function (v) {
    au._src = v; au.ended = false; au.error = null; au._dur = NaN; au._pos = 0; au._pl = false; au.paused = true;
    var m = /\/media\/(\d+)/.exec(String(v)); post({ id: 0, ch: 'aud:load', args: [{ id: m ? +m[1] : 0 }] });
  } });
  Object.defineProperty(au, 'currentSrc', { get: function () { return au._src; } });
  Object.defineProperty(au, 'duration', { get: function () { return au._dur; } });
  Object.defineProperty(au, 'currentTime', {
    get: function () { var t = au._pos; if (au._pl) t += (performance.now() - au._ts) / 1000 * au._rate; return isFinite(au._dur) ? Math.min(t, au._dur) : t; },
    set: function (v) { au._pos = Math.max(0, +v || 0); au._ts = performance.now(); au.ended = false; post({ id: 0, ch: 'aud:seek', args: [{ sec: au._pos }] }); }
  });
  Object.defineProperty(au, 'playbackRate', { get: function () { return au._rate; }, set: function (v) { au._rate = +v || 1; } });
  au.play = function () { au.paused = false; au.ended = false; post({ id: 0, ch: 'aud:play', args: [] }); fire('play'); return Promise.resolve(); };
  au.pause = function () { au._pos = au.currentTime; au._pl = false; au.paused = true; post({ id: 0, ch: 'aud:pause', args: [] }); fire('pause'); };
  (lis['aud:evt'] = lis['aud:evt'] || []).push(function (e) {
    if (!e) return;
    var now = performance.now();
    switch (e.t) {
      case 'loaded': au._dur = e.dur; fire('loadedmetadata'); fire('durationchange'); break;
      case 'playing': au._pos = e.pos || 0; au._ts = now; au._pl = true; au.paused = false; fire('playing'); break;
      case 'tick': au._pos = e.pos; au._ts = now; au._pl = !!e.playing; if (e.dur) au._dur = e.dur; break;
      case 'paused': au._pos = e.pos || 0; au._pl = false; break;
      case 'seeked': au._pos = e.pos || 0; au._ts = now; fire('seeked'); break;
      case 'ended': au._pl = false; au.ended = true; au.paused = true; fire('ended'); break;
      case 'error': au._pl = false; au.error = { code: e.code || 4, message: e.msg || '' }; fire('error'); break;
    }
  });
  window.AirHost = {
    nativeAudio: true,
    haptic: function (t) { post({ id: 0, ch: 'hap', args: [String(t || 'click')] }); },
    audioEl: function () { return au; },
    audioFx: function (o) { post({ id: 0, ch: 'aud:fx', args: [o] }); },
    platform: 'ios',
    ver: ((document.documentElement && document.documentElement.getAttribute('data-ver')) || window.__airVer || ''),
    invoke: function (ch) {
      var a = Array.prototype.slice.call(arguments, 1);
      if (ch === 'mem:save' && a[0] && a[0].bytes) { var o = {}; for (var k in a[0]) o[k] = a[0][k]; o.bytes = b64(a[0].bytes); a = [o]; }
      return new Promise(function (res, rej) { var id = ++seq; pend[id] = { res: res, rej: rej, ch: ch }; post({ id: id, ch: ch, args: a }); });
    },
    sync: function () { return null; },
    on: function (ch, cb) { (lis[ch] = lis[ch] || []).push(cb); },
    mediaUrl: function (id) { return '/media/' + id; },
    memUrl: function (f) { return '/mem/' + f; },
    castUrl: function (t) { return '/cast/' + t; }
  };
})();

/* Air.INC · iOS-only Now Playing layout (Liquid Glass): big album art, seek bar, transport and a glass toolbar.
   It sits on top of the shared UI and talks to it through the same globals (st, tracks, P). */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var music = $('music'); if (!music) return;
  var title = music.querySelector('.title'), grid = music.querySelector('.mgrid'), strip = music.querySelector('.strip');
  if (!title || !grid || !strip) return;
  document.body.classList.add('ix');

  var art = document.createElement('div'); art.id = 'ixArt';
  art.innerHTML = '<i class="ixImg"></i><i class="ixGloss"></i>';
  music.insertBefore(art, title);

  var ctl = document.createElement('div'); ctl.id = 'ixCtl';
  ctl.innerHTML =
    '<div class="ixSeek"><span id="ixCur">0:00</span><div id="ixBar"><i></i><b></b></div><span id="ixDur">0:00</span></div>' +
    '<div class="ixTrans">' +
    '<button id="ixPrev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M6 6v12M19 6v12l-10-6z" fill="currentColor"/></svg></button>' +
    '<button id="ixPlay" class="big" aria-label="Play"><svg class="pl" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><svg class="ps" viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg></button>' +
    '<button id="ixNext" aria-label="Next"><svg viewBox="0 0 24 24"><path d="M18 6v12M5 6v12l10-6z" fill="currentColor"/></svg></button></div>';
  music.insertBefore(ctl, grid);

  // extra glass chips: speed + sleep timer (they drive the original controls)
  var chips = document.createElement('div'); chips.className = 'ixChips';
  chips.innerHTML = '<button id="ixSpd"><svg viewBox="0 0 24 24"><path d="M4 18a8 8 0 1 1 16 0M12 18l4-6" fill="none"/></svg><span>x1</span></button><button id="ixSlp"><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="none"/></svg><span>Sleep</span></button>';
  grid.insertBefore(chips, grid.firstChild);
  $('ixSpd').onclick = function () { var b = $('spd'); if (b) b.click(); };
  $('ixSlp').onclick = function () { var b = $('sleep'); if (b) b.click(); };
  $('ixPrev').onclick = function () { try { hap('click'); } catch (e) { } P('prev'); };
  $('ixNext').onclick = function () { try { hap('click'); } catch (e) { } P('next'); };
  $('ixPlay').onclick = function () { try { hap('heavy'); } catch (e) { } if (!tracks.length) { try { askScan(); } catch (e) { } return; } if (st.idx < 0) P('play', { i: 0 }); else P('toggle'); };

  var bar = $('ixBar'), drag = false, dragF = 0;
  function frac(e) { var r = bar.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); }
  bar.addEventListener('pointerdown', function (e) { drag = true; dragF = frac(e); bar.setPointerCapture && bar.setPointerCapture(e.pointerId); bar.classList.add('drag'); e.preventDefault(); });
  bar.addEventListener('pointermove', function (e) { if (drag) dragF = frac(e); });
  var up = function () { if (!drag) return; drag = false; bar.classList.remove('drag'); if (st.dur > 0) P('seek', { ms: Math.round(dragF * st.dur) }); };
  bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);

  var fmt = function (ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  var lastArt = null;
  function tick() {
    if (!music.classList.contains('on')) return;
    var t = tracks && tracks[st.idx], dur = st.dur || (t && t.dur) || 0, pos = st.pos || 0;
    if (st.playing && typeof stTs === 'number') pos += (performance.now() - stTs) * (st.speed || 1);
    pos = Math.min(pos, dur || pos);
    var f = drag ? dragF : (dur > 0 ? pos / dur : 0);
    bar.firstChild.style.width = (f * 100) + '%'; bar.lastChild.style.left = (f * 100) + '%';
    $('ixCur').textContent = fmt(drag ? dragF * dur : pos); $('ixDur').textContent = fmt(dur);
    document.body.classList.toggle('ixPlaying', !!st.playing);
    if (typeof window.__csTick === 'function') window.__csTick(t, pos, dur, f);
    var u = t && t.art ? t.art : '';
    if (u !== lastArt) { lastArt = u; art.firstChild.style.backgroundImage = u ? 'url("' + u + '")' : ''; art.classList.toggle('none', !u); }
    var sp = $('spdTxt'); if (sp) $('ixSpd').lastChild.textContent = sp.textContent || 'x1';
    var sl = $('slTxt'); if (sl) $('ixSlp').lastChild.textContent = (sl.textContent || '').trim() || 'Sleep';
  }

  /* ===================== Casper style (iOS only): neon-lime "ticket" Now Playing ===================== */
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var csTag = document.createElement('div'); csTag.id = 'csTag'; csTag.innerHTML = '<b></b><span></span>';
  var csHand = document.createElement('div'); csHand.id = 'csHand';
  var csBig = document.createElement('div'); csBig.id = 'csBig';
  var csList = document.createElement('div'); csList.id = 'csList';
  csList.innerHTML = '<button data-k="tg"><span>Play</span></button><button data-k="prev"><span>Previous</span></button><button data-k="lyr"><span>Lyrics</span></button>';
  var csTk = document.createElement('div'); csTk.id = 'csTk';
  csTk.innerHTML = '<div class="tt"></div><div class="r1"><span></span><span></span></div><div class="r2"><span></span><span></span></div><div class="bc"><div class="cbars"></div><u></u></div>';
  var csBot = document.createElement('div'); csBot.id = 'csBot';
  csBot.innerHTML = '<div class="ds"><i></i><i></i><i></i></div><button id="csNext">Next <svg viewBox="0 0 24 24"><path d="M3 12h17M14 6l6 6-6 6" fill="none"/></svg></button>';
  [csTag, csHand, csBig, csList, csTk, csBot].forEach(function (e) { music.appendChild(e); });
  var csTT = csTk.querySelector('.tt'), csR1 = csTk.querySelectorAll('.r1 span'), csR2 = csTk.querySelectorAll('.r2 span'), csBars = csTk.querySelector('.cbars'), csU = csTk.querySelector('u'), csDs = csBot.querySelectorAll('.ds i');
  var isCs = function () { return document.body.classList.contains('casper'); };
  var seekTo = function (f) { if (st.dur > 0) P('seek', { ms: Math.round(Math.max(0, Math.min(1, f)) * st.dur) }); };
  csList.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return; try { hap('click'); } catch (x) { }
    var k = b.dataset.k;
    if (k === 'tg') { if (!tracks.length) { try { askScan(); } catch (x) { } return; } if (st.idx < 0) P('play', { i: 0 }); else P('toggle'); }
    else if (k === 'prev') P('prev'); else if (k === 'lyr') { try { lyOpen(); } catch (x) { } }
  };
  $('csNext').onclick = function () { try { hap('click'); } catch (e) { } P('next'); };
  art.addEventListener('click', function () { if (!isCs()) return; try { hap('heavy'); } catch (e) { } if (st.idx < 0) { if (tracks.length) P('play', { i: 0 }); } else P('toggle'); });
  csTk.querySelector('.bc').addEventListener('click', function (e) { var r = this.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); });
  csBot.querySelector('.ds').addEventListener('click', function (e) { var r = this.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); });
  csTk.addEventListener('click', function (e) { if (e.target.closest('.bc')) return; try { hap('heavy'); } catch (x) { } if (st.idx >= 0) P('toggle'); });

  var csLast = {};
  function setT(el, v, key) { if (csLast[key] !== v) { csLast[key] = v; el.textContent = v; return true; } return false; }
  function fitBig() {
    var fs = Math.min(88, Math.round(window.innerWidth * 0.22)), max = Math.round(window.innerHeight * 0.16);
    csBig.style.fontSize = fs + 'px';
    for (var n = 0; n < 24 && csBig.scrollHeight > max && fs > 26; n++) { fs -= 4; csBig.style.fontSize = fs + 'px'; }
  }
  function mkBars(id) {
    var h = 2166136261, i, out = '';
    for (i = 0; i < String(id).length; i++) { h ^= String(id).charCodeAt(i); h = Math.imul(h, 16777619); }
    var r = function () { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
    var x = 0; while (x < 98) { var w = r() < .4 ? 1.1 : r() < .6 ? 2 : 3.2, g = r() < .5 ? 1.2 : 2.2; out += '<i style="left:' + x.toFixed(1) + '%;width:' + w.toFixed(1) + '%"></i>'; x += w + g; }
    csBars.innerHTML = out;
  }
  var csId = null;
  function csTick(t, pos, dur, f) {
    if (!isCs()) return;
    var playing = !!st.playing, none = !t;
    setT(csTag.firstChild, none ? 'YOUR FAVOURITE APP' : (playing ? 'NOW PLAYING' : 'PAUSED'), 'a');
    setT(csTag.lastChild, none ? 'PICK A SONG TO GET A TICKET' : (t.album || t.artist || 'AIR.INC'), 'b');
    setT(csHand, none ? 'to happiness' : (t.artist || 'Air.INC'), 'c');
    if (setT(csBig, none ? 'Find the hot' : t.n, 'd')) fitBig();
    csList.children[0].firstChild.textContent = playing ? 'Pause' : 'Play';
    setT(csTT, none ? 'Air.INC' : t.n, 'e');
    setT(csR1[0], none ? '--' : (t.artist || 'Unknown artist'), 'f'); setT(csR1[1], fmt(dur), 'g');
    setT(csR2[0], none ? 'SECTION —' : ('Track ' + (st.idx + 1) + ' / ' + tracks.length), 'h'); setT(csR2[1], playing ? 'Playing' : 'Paused', 'i');
    var id = t ? t.id : 0; if (id !== csId) { csId = id; mkBars(id || 1); }
    csU.style.width = (f * 100) + '%';
    for (var k = 0; k < 3; k++) { var v = Math.max(0, Math.min(1, f * 3 - k)); csDs[k].style.setProperty('--f', (v * 100) + '%'); csDs[k].classList.toggle('on', f * 3 >= k && f * 3 < k + 1); }
  }
  window.addEventListener('resize', function () { if (isCs()) fitBig(); });
  window.__csTick = csTick;

  setInterval(tick, 200); tick();
})();

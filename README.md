# Air.INC
Minimal "Air OS" style full-screen music player (Android).

## Publish from Termux
```
pkg install -y unzip
unzip AirInc.zip && cd AirInc
bash publish.sh <your-username>
```
GitHub Actions builds `Air.INC.apk` automatically (Actions tab -> artifact, or Releases for tag v1.0).
No Gradle/Android SDK needed on the phone.

## Memories
Catch a memory with the camera, a video, the gallery, your voice or a written note. Everything is saved privately inside the app (Favorites collage, Capture view, All memories).

## Android 8+
minSdk 24 (Android 7+), so Android 8 (API 26) is fully supported.

## Karaoke
Lyrics screen -> KARAOKE: word-by-word lyrics, vocal remover (centre-channel removal between 140 Hz and 8.5 kHz, bass/kick/cymbals/panned instruments kept), key change +/-6 semitones, lyric sync nudge, sing-along with score (saved to Memories).

## In-app updates
Builds are signed with the fixed key `app/air-release.jks`, so a new release installs over the old app (no uninstall, data kept). Tap the download-arrow button on the Music screen to check GitHub Releases, download and install.

## Motion
Screen transitions use depth + slide with staggered entrances (compositor-only). Controls ripple on tap, and scrolling/swiping applies a light speed-based directional motion blur. If frames drop, the blur turns itself off for that session. Animations pause when the app is hidden.

## Windows version
`windows/` is an Electron app that reuses the same UI (`app/src/main/assets/index.html`) with a desktop arrangement:
sidebar with every section, the section in a centred stage, a searchable library/queue panel on the right and a
full-width now-playing bar. Audio runs on Web Audio (5-band EQ, bass, loudness, real-time vocal remover, key shift
without changing tempo), media keys + Windows media overlay, tray icon so the alarm can ring, in-app updates.

Shortcuts: Space play/pause, ←/→ seek 5 s (Shift 15 s), Ctrl+←/→ previous/next, ↑/↓ volume, M mute, S shuffle, R repeat,
L lyrics, K karaoke, Ctrl+K or / search, Alt+1…9 sections, Esc close, F11 full screen.

Build: push a tag (e.g. `v3.1`) – GitHub Actions attaches `Air.INC-Setup-<ver>.exe` (installer) and
`Air.INC-<ver>-portable.exe` to the same release as the APK. Local: `cd windows && npm install && npm start`.

## Link devices (phone ⇄ Windows)
Open **Link** (sidebar → *Devices* on Windows, menu on the phone) and scroll down: your **QR code** and 10-digit **code** are there, plus *Enter a code* / *Scan QR code*.
Either device can show the code and the other one connects; pairing is mutual, so afterwards both can control and send songs to each other.
- Control the other device (play, pause, seek, volume, queue) and browse its songs.
- **Send a song** to the other device (saved in its `Air.INC` music folder).
- **Play my song there** streams a song from the phone to the PC without copying it (PC only).
- Both devices must be on the same Wi-Fi / network. Windows asks for a Firewall exception the first time (allow *Private* networks).
- Security: the code is a short-lived pairing secret (6 wrong tries locks it for a minute); after pairing each device holds a random 192-bit key. Remove a device any time from *Allowed to control this device*.

## Sketch lyrics
In the lyrics view tap the song title and choose **Sketch**. Every lyric line becomes a hand-drawn 1-bit card inside a Decker-style window (menu bar, pens, markers, toolbar). Cards cut hard on each line, the drawing "boils" at ~12 fps, and the words of the line pick the doodle (moon + sea, ringed planet, heart, sun, eye, flower, rain, fire, bird, house, skull, stars, or a bust). Night cards get a navy dimmed window with a light halo behind the handwriting. The handwriting font is downloaded at build time (Shadows Into Light Two, with fallbacks).

### Drawing on Sketch cards
Pick a pen or marker from the right-hand column (fountain, fine, brush, spray, chisel; pink/cyan/yellow markers use the colours of the current card) and draw on the card with a finger or mouse. **OOPS!** undoes the last stroke, **ALTER** toggles the eraser, **OBLITERATE!** clears the card, the arrows next to *marker size* change the size, and **EXPORT** shares/saves the card with your drawing as a PNG. Your drawing is one shared layer: it stays on screen when the lyric card changes and is remembered after you close the app, until you press OBLITERATE!. Pen ink turns cream on night cards and black on light ones.

## iPhone / iPad version (IPA for Sideloadly)
`ios/` is a native Swift shell (WKWebView + a tiny loopback server) around the same UI. GitHub Actions (`build-ios.yml`, macOS runner) builds an **unsigned** `Air.INC-iOS.ipa`; it is attached to each tag's release and to the run's artifacts (`Air.INC-iOS`).
Install: open **Sideloadly**, drag the `.ipa` in, enter your Apple ID, Start. Then on the iPhone: Settings → General → VPN & Device Management → trust your Apple ID.
- Needs **iOS 12 or newer** (iOS 9–11 cannot run current Xcode builds or the web features the app uses).
- Add songs: menu → **Add music folder** → pick any folder in Files (iCloud Drive, On My iPhone…). It is remembered and **auto-scanned on every launch**. Songs in *Files → On My iPhone → Air.INC* are scanned automatically too, and you can also copy song files in.
- Not on iOS: Link devices, in-app updater (reinstall a new IPA), photo/camera Memories; pitch/key shift needs iOS 14.5+.
- A free Apple ID signs for 7 days (re-sideload to refresh) and 3 apps.

### iOS look: Liquid Glass
The iOS build ships `ios/Resources/glass.css` (copied to the app by `prepare.js`): translucent, blurred and saturated glass panels with a bright specular rim, a floating capsule tab bar, round glass controls and springy press animations, in light and dark mode. It follows Apple's iOS 26 Liquid Glass design language; Android and Windows keep their own look.
The iOS Music tab also has its own Now Playing layout (`ios/Resources/ios-ui.js`): large album art, a seek bar, previous/play/next glass buttons and a glass toolbar with speed and sleep timer.
iOS background playback: the app declares the `audio` background mode, keeps an active playback audio session, and shows lock-screen / Control Center controls (play, pause, next, previous, seek, title, artist, cover) through `NowPlaying.swift`. Music pauses when headphones are unplugged and resumes after calls/Siri when iOS says it should.

## Stack view
Menu → **Stack**: every song is a window (thin black frame, title bar with ×, slanted sides) piled on a grey page. The song's real album art is redrawn on canvas as an ink drawing — 1-bit dither, blueprint lines with hatching, grey poster, halftone dots, red outline or blue contour lines (picked per song). Songs without art get their title drawn huge in the same style. Tap a window to play it: it opens taller with PREV / PAUSE / NEXT and the time; tap × to fold it, tap CLOSE to leave.
The Stack drawings are alive: every strip of the ink drawing wobbles between three hand-redrawn frames ("line boil"), the picture drifts slowly like a camera, and the playing window boils faster and pulses to a heartbeat. Only windows on screen animate (others are freed), and "reduce motion" in the phone's accessibility settings calms it.

## Style option: Web 1.0
Menu → **Style** switches between the original Air.INC look and **Web 1.0** (the second option): Y2K web / Windows-98 styling with a yellow page, grey bevelled panels and buttons, hard black borders, window title bars with ×, a browser-style header with a clock, a toolbar-style bottom bar, huge tight headings ("Your favorites") and a chrome decoration. It works in light and dark and on every platform; the choice is remembered.

## Casper style (iPhone only)
Menu → **Style** → **Casper** (only offered by the iOS build, as the third style). Neon-lime "ticket app" look: flat black line-work, bubble + marker lettering, a header with logo and "MENU →", a tagline between thin lines, the song title in huge bubble letters with the artist handwritten above, the album art in a big rounded photo (black & white), three progress dashes + "NEXT →" at the bottom, and a text-tab bottom bar. Dark mode becomes the black **ticket** view: PLAY/PAUSE · PREVIOUS · LYRICS list, and a lime ticket with the song, artist, length, track number, status and a barcode that is also the seek bar. Tap the photo or ticket to play/pause; tap the dashes or barcode to seek.

## iOS native audio engine (v3.19)
On iOS, songs no longer go through WebKit's `<audio>`, a local HTTP media server or Web Audio. `ios/Sources/NativeAudio.swift` plays files directly from disk with AVAudioEngine (player → time/pitch → 6-band EQ → mixer). The UI's playback bridge talks to it through `AirHost.audioEl()` in `ios/Resources/host.js`; EQ, bass, loudness, speed and key changes are applied natively. Karaoke vocal removal is not available on iOS. Needs iOS 12+.

## iOS haptics (v3.20)
The UI's haptic calls (buttons, sliders, dials, play, alarm) are routed through `AirHost.haptic` to `ios/Sources/Haptics.swift`, which uses the Taptic Engine: selection feedback for ticks, light impact for taps, heavy impact for play/alarm. Requires a device with a Taptic Engine (iPhone 7 or newer).

## iOS Glass studio (v3.21)
Menu → **Glass studio** opens a live-preview sheet: presets (Clear / Classic / Frosted / Vivid), Blur, Frost, Vibrance, Edge shine, Roundness, Sparkles level, accent colour, and switches for Sparkles, Colour glow and Edge light. Settings persist (`localStorage.ixg`) and are ignored in Casper style. Layout clean-up: sparkles now render behind the glass instead of over the content, the menu is opaque enough to read, speed/sleep chips sit under the transport and the action toolbar sits above the tab bar.

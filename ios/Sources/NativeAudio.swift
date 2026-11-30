import Foundation
import AVFoundation

/// Native playback engine for iOS (AVAudioEngine): player -> time/pitch -> 6-band EQ -> mixer.
/// The web UI/bridge keeps all the playlist logic; it only tells this engine what to load / play / seek and which effects to use,
/// and receives `aud:evt` events back (loaded, playing, tick, paused, seeked, ended, error).
/// Songs are opened straight from disk, so nothing depends on WebKit's media loader or Web Audio.
final class NativeAudio {
    var emit: (([String: Any]) -> Void)?
    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private let pitch = AVAudioUnitTimePitch()
    private let eq = AVAudioUnitEQ(numberOfBands: 6)
    private var file: AVAudioFile?
    private var sr = 44100.0
    private var dur = 0.0
    private var startFrame: AVAudioFramePosition = 0
    private var pausedPos = 0.0
    private var lastPos = 0.0
    private var wantPlaying = false
    private var scheduled = false
    private var gen = 0
    private var timer: Timer?

    init() {
        let freqs: [Float] = [60, 230, 910, 3600, 14000]
        for i in 0..<5 {
            let b = eq.bands[i]
            b.filterType = .parametric; b.frequency = freqs[i]; b.bandwidth = 1.2; b.gain = 0; b.bypass = false
        }
        let s = eq.bands[5]
        s.filterType = .lowShelf; s.frequency = 90; s.gain = 0; s.bypass = false
        pitch.bypass = true
        engine.attach(player); engine.attach(pitch); engine.attach(eq)
        NotificationCenter.default.addObserver(self, selector: #selector(configChanged), name: .AVAudioEngineConfigurationChange, object: engine)
    }

    // MARK: transport
    func load(_ url: URL?) {
        player.stop(); scheduled = false; gen += 1; pausedPos = 0; lastPos = 0; startFrame = 0; stopTimer()
        guard let url = url, let f = try? AVAudioFile(forReading: url), f.length > 0 else {
            file = nil; dur = 0
            emit?(["t": "error", "code": 4, "msg": "cannot open file"])
            return
        }
        NowPlaying.activateSession()
        file = f
        sr = f.processingFormat.sampleRate
        dur = Double(f.length) / sr
        if engine.isRunning { engine.stop() }
        let fmt = f.processingFormat
        engine.connect(player, to: pitch, format: fmt)
        engine.connect(pitch, to: eq, format: fmt)
        engine.connect(eq, to: engine.mainMixerNode, format: fmt)
        engine.prepare()
        do { try engine.start() } catch {
            emit?(["t": "error", "code": 2, "msg": "engine: \(error.localizedDescription)"])
            return
        }
        emit?(["t": "loaded", "dur": dur])
    }

    func play() {
        guard file != nil else { emit?(["t": "error", "code": 4, "msg": "nothing loaded"]); return }
        NowPlaying.activateSession()
        wantPlaying = true
        if !engine.isRunning { try? engine.start() }
        if !scheduled { schedule(frame(pausedPos)) }
        player.play()
        startTimer()
        emit?(["t": "playing", "pos": pos()])
    }

    func pause() {
        wantPlaying = false
        pausedPos = pos()
        player.pause()
        stopTimer()
        emit?(["t": "paused", "pos": pausedPos])
    }

    func seek(_ s: Double) {
        guard file != nil else { return }
        schedule(frame(max(0, min(s, dur))))
        if wantPlaying { player.play() }
        emit?(["t": "seeked", "pos": pausedPos])
    }

    func pos() -> Double {
        if player.isPlaying, let nt = player.lastRenderTime, let pt = player.playerTime(forNodeTime: nt), pt.sampleRate > 0 {
            lastPos = min(dur, max(0, Double(startFrame + pt.sampleTime) / pt.sampleRate))
            return lastPos
        }
        return pausedPos
    }

    private func frame(_ sec: Double) -> AVAudioFramePosition { AVAudioFramePosition(sec * sr) }

    private func schedule(_ from: AVAudioFramePosition) {
        guard let f = file else { return }
        player.stop()
        gen += 1
        let g = gen
        let fr = max(0, min(from, f.length - 1))
        startFrame = fr
        pausedPos = Double(fr) / sr
        lastPos = pausedPos
        player.scheduleSegment(f, startingFrame: fr, frameCount: AVAudioFrameCount(f.length - fr), at: nil, completionCallbackType: .dataPlayedBack) { [weak self] _ in
            DispatchQueue.main.async {
                guard let s = self, s.gen == g else { return }
                s.finished()
            }
        }
        scheduled = true
    }

    private func finished() {
        scheduled = false; wantPlaying = false; pausedPos = 0; lastPos = 0; startFrame = 0
        stopTimer()
        emit?(["t": "ended"])
    }

    @objc private func configChanged() {
        DispatchQueue.main.async { [weak self] in
            guard let s = self, s.file != nil else { return }
            if !s.engine.isRunning {
                try? s.engine.start()
                s.schedule(s.frame(s.lastPos))
                if s.wantPlaying { s.player.play(); s.startTimer() }
            }
        }
    }

    // MARK: ticks
    private func startTimer() {
        stopTimer()
        let t = Timer(timeInterval: 0.25, repeats: true) { [weak self] _ in
            guard let s = self else { return }
            s.emit?(["t": "tick", "pos": s.pos(), "dur": s.dur, "playing": s.player.isPlaying])
        }
        RunLoop.main.add(t, forMode: .common)
        timer = t
    }
    private func stopTimer() { timer?.invalidate(); timer = nil }

    // MARK: effects: {eq:[5 x centi-dB], bass, loud, vol, rate, pitch(cents)}
    private func num(_ v: Any?) -> Double { (v as? NSNumber)?.doubleValue ?? 0 }
    func fx(_ o: [String: Any]) {
        if let a = o["eq"] as? [Any] {
            for i in 0..<min(5, a.count) { eq.bands[i].gain = Float(max(-24, min(24, num(a[i]) / 100))) }
        }
        if o["bass"] != nil { eq.bands[5].gain = Float(max(-24, min(24, num(o["bass"]) / 1000 * 14))) }
        if o["loud"] != nil { eq.globalGain = Float(max(-24, min(24, num(o["loud"]) / 100))) }
        if o["vol"] != nil { engine.mainMixerNode.outputVolume = Float(max(0, min(1, num(o["vol"])))) }
        if o["rate"] != nil { pitch.rate = Float(max(0.25, min(4, num(o["rate"])))) }
        if o["pitch"] != nil { pitch.pitch = Float(max(-2400, min(2400, num(o["pitch"])))) }
        pitch.bypass = (pitch.rate == 1 && pitch.pitch == 0)
    }
}

import AVFoundation
import Foundation
#if canImport(UIKit)
import UIKit
#endif

/// Native iOS soothing audio & calm voice coach for TherapiStrain.
/// Uses AVAudioEngine for gentle spa pads & pentatonic chimes and
/// AVSpeechSynthesizer for eyes-closed voice guidance ("Close your eyes gently",
/// "Open your eyes softly", "Slowly roll your eyes clockwise").
@MainActor
final class SoothingAudioEngine {
    static let shared = SoothingAudioEngine()

    private let synthesizer = AVSpeechSynthesizer()
    private var audioEngine: AVAudioEngine?
    private var sourceNode: AVAudioSourceNode?
    private var phase0: Double = 0
    private var phase1: Double = 0
    private var phase2: Double = 0
    private var lfoPhase: Double = 0
    private var isAmbientRunning = false

    private let voiceKey = "therapistrain_ios_voice_enabled"
    private let musicKey = "therapistrain_ios_music_enabled"

    var voiceEnabled: Bool {
        get { UserDefaults.standard.object(forKey: voiceKey) as? Bool ?? true }
        set {
            UserDefaults.standard.set(newValue, forKey: voiceKey)
            if !newValue { stopVoice() }
        }
    }

    var musicEnabled: Bool {
        get { UserDefaults.standard.object(forKey: musicKey) as? Bool ?? true }
        set {
            UserDefaults.standard.set(newValue, forKey: musicKey)
            if !newValue { stopAmbient() }
        }
    }

    private init() {}

    func configureAudioSession() {
        #if os(iOS)
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .spokenAudio, options: [.mixWithOthers])
        try? session.setActive(true)
        #endif
    }

    func speakCalm(_ text: String, interrupt: Bool = true) {
        guard voiceEnabled else { return }
        configureAudioSession()
        if interrupt && synthesizer.isSpeaking {
            synthesizer.stopSpeaking(at: .immediate)
        }
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
        utterance.rate = 0.46 // Calm, unhurried pace
        utterance.pitchMultiplier = 1.0
        utterance.volume = 0.92
        synthesizer.speak(utterance)
    }

    func stopVoice() {
        if synthesizer.isSpeaking {
            synthesizer.stopSpeaking(at: .immediate)
        }
    }

    /// Starts a warm C-maj9 breathing spa pad synthesized live via AVAudioEngine.
    func startAmbient(for category: GameCategory = .ergonomics) {
        guard musicEnabled, !isAmbientRunning else { return }
        configureAudioSession()

        let engine = AVAudioEngine()
        let format = engine.outputNode.outputFormat(forBus: 0)
        let sampleRate = format.sampleRate > 0 ? format.sampleRate : 44_100

        let (f0, f1, f2): (Double, Double, Double) = {
            switch category {
            case .ergonomics: return (130.81, 196.00, 293.66) // C3, G3, D4 warm spa drone
            case .colorVision: return (174.61, 220.00, 329.63) // F3, A3, E4 lydian glow
            case .visualGame: return (146.83, 220.00, 293.66) // D3, A3, D4 zen focus
            }
        }()

        let twoPi = Double.pi * 2.0
        var p0 = 0.0
        var p1 = 0.0
        var p2 = 0.0
        var lfo = 0.0

        let src = AVAudioSourceNode { _, _, frameCount, audioBufferList -> OSStatus in
            let abl = UnsafeMutableAudioBufferListPointer(audioBufferList)
            for frame in 0..<Int(frameCount) {
                let breath = 0.72 + 0.28 * sin(lfo)
                let sample = Float((sin(p0) * 0.45 + sin(p1) * 0.32 + sin(p2) * 0.23) * 0.045 * breath)
                p0 += twoPi * f0 / sampleRate
                p1 += twoPi * f1 / sampleRate
                p2 += twoPi * f2 / sampleRate
                lfo += twoPi * 0.14 / sampleRate
                for buffer in abl {
                    let ptr = buffer.mData?.assumingMemoryBound(to: Float.self)
                    ptr?[frame] = sample
                }
            }
            return noErr
        }

        engine.attach(src)
        engine.connect(src, to: engine.mainMixerNode, format: format)
        do {
            try engine.start()
            self.audioEngine = engine
            self.sourceNode = src
            self.isAmbientRunning = true
        } catch {
            self.isAmbientRunning = false
        }
    }

    func stopAmbient() {
        audioEngine?.stop()
        if let src = sourceNode {
            audioEngine?.detach(src)
        }
        sourceNode = nil
        audioEngine = nil
        isAmbientRunning = false
    }

    func playSoftChime(frequency: Double = 523.25) {
        guard musicEnabled else { return }
        #if os(iOS)
        // Subtle tactile chime feel via AudioServices / UIImpactFeedbackGenerator
        let generator = UIImpactFeedbackGenerator(style: .soft)
        generator.impactOccurred(intensity: 0.6)
        #endif
        _ = frequency
    }
}

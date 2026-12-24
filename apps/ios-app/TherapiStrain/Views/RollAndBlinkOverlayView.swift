import SwiftUI

/// Native 24-second voice-guided Roll & Blink wellness break overlay
/// with razor-sharp Retina vector track & smooth eyelid animation.
struct RollAndBlinkOverlayView: View {
    let gamesCompleted: Int
    let onDismiss: () -> Void

    @State private var stage: Stage = .prompt
    @State private var elapsedSec: Double = 0
    @State private var voiceEnabled = SoothingAudioEngine.shared.voiceEnabled
    @State private var musicEnabled = SoothingAudioEngine.shared.musicEnabled
    @State private var lastCueKey = ""

    private let totalSeconds = 24.0
    private let blinkCycle = 2.4

    enum Stage { case prompt, guiding, done }

    var body: some View {
        ZStack {
            Color.black.opacity(0.84).ignoresSafeArea()

            VStack(spacing: 20) {
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("EYE YOGA BREAK · \(gamesCompleted) DRILLS")
                            .font(.caption2.bold())
                            .tracking(1.1)
                            .foregroundStyle(TSTheme.emerald)
                        Text(stage == .done ? "Eyes Refreshed!" : "Pause, Roll & Blink :)")
                            .font(.title2.bold())
                            .foregroundStyle(.white)
                    }
                    Spacer()
                    Button {
                        stopAndDismiss()
                    } label: {
                        Image(systemName: "xmark.circle.fill")
                            .font(.title2)
                            .foregroundStyle(.secondary)
                    }
                }

                // Voice & Soothing Music Toggles
                HStack(spacing: 10) {
                    Button {
                        voiceEnabled.toggle()
                        SoothingAudioEngine.shared.voiceEnabled = voiceEnabled
                    } label: {
                        Label(
                            voiceEnabled ? "Voice: On" : "Voice: Off",
                            systemImage: voiceEnabled ? "waveform.circle.fill" : "speaker.slash"
                        )
                        .font(.caption.bold())
                        .padding(.horizontal, 12)
                        .padding(.vertical, 7)
                        .background(voiceEnabled ? TSTheme.emerald.opacity(0.18) : Color.white.opacity(0.08))
                        .foregroundStyle(voiceEnabled ? TSTheme.emerald : .secondary)
                        .clipShape(Capsule())
                    }

                    Button {
                        musicEnabled.toggle()
                        SoothingAudioEngine.shared.musicEnabled = musicEnabled
                        if stage == .guiding && musicEnabled {
                            SoothingAudioEngine.shared.startAmbient(for: .ergonomics)
                        }
                    } label: {
                        Label(
                            musicEnabled ? "Spa Music: On" : "Spa Music: Off",
                            systemImage: musicEnabled ? "music.note" : "speaker.slash"
                        )
                        .font(.caption.bold())
                        .padding(.horizontal, 12)
                        .padding(.vertical, 7)
                        .background(musicEnabled ? TSTheme.teal.opacity(0.18) : Color.white.opacity(0.08))
                        .foregroundStyle(musicEnabled ? TSTheme.teal : .secondary)
                        .clipShape(Capsule())
                    }
                    Spacer()
                }

                if stage == .prompt {
                    Text("Take a soothing 24-second break with spoken voice guidance so you can close your eyes, roll gently in both directions, and take 5 full blinks.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.leading)

                    HStack(spacing: 10) {
                        stepChip(icon: "arrow.clockwise", title: "Clockwise", sub: "6s")
                        stepChip(icon: "arrow.counterclockwise", title: "Counter", sub: "6s")
                        stepChip(icon: "eye.fill", title: "5 Blinks", sub: "Voice")
                    }

                    Button {
                        startGuide()
                    } label: {
                        Text("Start Guided Roll & Blink →")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(TSTheme.primaryGradient)
                            .foregroundStyle(.black)
                            .clipShape(Capsule())
                    }

                    Button("Skip for Now") { stopAndDismiss() }
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                } else if stage == .guiding {
                    guidingVisual
                } else {
                    VStack(spacing: 14) {
                        Image(systemName: "checkmark.seal.fill")
                            .font(.system(size: 54))
                            .foregroundStyle(TSTheme.emerald)
                        Text("Nice work! Your eyes just had a calming roll-and-blink reset.")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                        Button {
                            stopAndDismiss()
                        } label: {
                            Text("Back to Training →")
                                .font(.headline)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 14)
                                .background(TSTheme.primaryGradient)
                                .foregroundStyle(.black)
                                .clipShape(Capsule())
                        }
                    }
                }
            }
            .padding(24)
            .tsGlassCard(cornerRadius: 28, accent: TSTheme.teal)
            .padding(20)
        }
        .onDisappear {
            SoothingAudioEngine.shared.stopVoice()
            SoothingAudioEngine.shared.stopAmbient()
        }
    }

    @ViewBuilder
    private var guidingVisual: some View {
        let phaseIdx = elapsedSec < 6 ? 0 : (elapsedSec < 12 ? 1 : 2)
        let blinkLocal = max(0, elapsedSec - 12)
        let blinkNum = min(5, Int(blinkLocal / blinkCycle) + 1)
        let isClosed = phaseIdx == 2 && (blinkLocal.truncatingRemainder(dividingBy: blinkCycle) / blinkCycle) < 0.5

        VStack(spacing: 16) {
            ZStack {
                // Crisp outer Retina guide ring
                Circle()
                    .stroke(Color.white.opacity(0.08), lineWidth: 2)
                    .frame(width: 152, height: 152)

                Circle()
                    .stroke(
                        TSTheme.teal.opacity(0.4),
                        style: StrokeStyle(lineWidth: 2.5, lineCap: .round, dash: [6, 8])
                    )
                    .frame(width: 140, height: 140)

                if phaseIdx < 2 {
                    let angle = phaseIdx == 0
                        ? (-Double.pi / 2 + (elapsedSec / 6.0) * Double.pi * 2)
                        : (-Double.pi / 2 - ((elapsedSec - 6.0) / 6.0) * Double.pi * 2)

                    VectorEyeSymbol(
                        pupilOffset: CGSize(width: cos(angle) * 10, height: sin(angle) * 6),
                        openness: 1.0,
                        width: 72,
                        height: 42
                    )

                    // Crisp glowing orbital guide dot
                    Circle()
                        .fill(
                            RadialGradient(
                                colors: [.white, TSTheme.emerald, TSTheme.teal],
                                center: .center,
                                startRadius: 1,
                                endRadius: 11
                            )
                        )
                        .frame(width: 20, height: 20)
                        .overlay(Circle().stroke(.white, lineWidth: 1.5))
                        .shadow(color: TSTheme.emerald.opacity(0.75), radius: 8)
                        .offset(x: cos(angle) * 70, y: sin(angle) * 70)
                } else {
                    VStack(spacing: 12) {
                        VectorEyeSymbol(
                            pupilOffset: .zero,
                            openness: isClosed ? 0.07 : 1.0,
                            width: 86,
                            height: 50
                        )
                        .animation(.easeInOut(duration: 0.35), value: isClosed)

                        Text(isClosed ? "Close Eyes Gently" : "Open Eyes Softly")
                            .font(.caption.bold())
                            .foregroundStyle(isClosed ? TSTheme.teal : TSTheme.emerald)
                    }
                }
            }
            .frame(height: 166)

            Text(
                phaseIdx == 0
                    ? "Step 1/3 · Roll Clockwise"
                    : phaseIdx == 1
                        ? "Step 2/3 · Roll Counter-Clockwise"
                        : "Step 3/3 · Slow Full Blink (\(blinkNum)/5)"
            )
            .font(.subheadline.bold())
            .foregroundStyle(TSTheme.emerald)

            ProgressView(value: min(1, elapsedSec / totalSeconds))
                .tint(TSTheme.emerald)

            Button("Done Early") { stopAndDismiss() }
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
        .task(id: stage) {
            guard stage == .guiding else { return }
            let start = Date()
            while !Task.isCancelled && stage == .guiding {
                let sec = Date().timeIntervalSince(start)
                if sec >= totalSeconds {
                    elapsedSec = totalSeconds
                    stage = .done
                    SoothingAudioEngine.shared.stopAmbient()
                    SoothingAudioEngine.shared.speakCalm("Wonderful. Your eyes are refreshed.")
                    return
                }
                elapsedSec = sec
                triggerVoiceCue(at: sec)
                try? await Task.sleep(for: .milliseconds(33))
            }
        }
    }

    private func triggerVoiceCue(at sec: Double) {
        let key: String
        let line: String
        if sec < 6 {
            key = "cw"
            line = "Keep your head still, and slowly roll your eyes clockwise."
        } else if sec < 12 {
            key = "ccw"
            line = "Now gently roll your eyes counter-clockwise."
        } else {
            let local = max(0, sec - 12)
            let num = min(5, Int(local / blinkCycle) + 1)
            let closed = (local.truncatingRemainder(dividingBy: blinkCycle) / blinkCycle) < 0.5
            key = "b-\(num)-\(closed ? "c" : "o")"
            line = closed
                ? (num == 1 ? "Close your eyes gently." : "Close your eyes.")
                : (num == 1 ? "Open your eyes softly." : "Open your eyes.")
        }
        if key != lastCueKey {
            lastCueKey = key
            SoothingAudioEngine.shared.playSoftChime()
            SoothingAudioEngine.shared.speakCalm(line)
        }
    }

    private func startGuide() {
        lastCueKey = ""
        elapsedSec = 0
        stage = .guiding
        SoothingAudioEngine.shared.startAmbient(for: .ergonomics)
    }

    private func stopAndDismiss() {
        SoothingAudioEngine.shared.stopVoice()
        SoothingAudioEngine.shared.stopAmbient()
        onDismiss()
    }

    private func stepChip(icon: String, title: String, sub: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon).foregroundStyle(TSTheme.emerald)
            Text(title).font(.caption2.bold()).foregroundStyle(.white)
            Text(sub).font(.caption2).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .background(Color.white.opacity(0.06))
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}

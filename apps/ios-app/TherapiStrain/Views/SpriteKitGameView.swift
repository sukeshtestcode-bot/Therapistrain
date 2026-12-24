import SpriteKit
import SwiftUI

/// Native 60–120fps SpriteKit dynamic vision training scene.
/// Supports instant `touchesBegan` hit capture (zero missed moving targets!)
/// across Teleportation, Falling Star Reflex, Smooth Pursuit, and Color Dots.
final class VisionDrillScene: SKScene {
    let spec: GameSpec
    let speedMultiplier: Double
    var onHit: ((Int) -> Void)?
    var onMiss: (() -> Void)?

    private var lastSpawnAt: TimeInterval = 0
    private var targetSpawnTime: TimeInterval = 0
    private var movingOrb: SKShapeNode?
    private var orbAngle: Double = 0

    init(spec: GameSpec, speedMultiplier: Double, size: CGSize) {
        self.spec = spec
        self.speedMultiplier = speedMultiplier
        super.init(size: size)
        self.scaleMode = .resizeFill
        self.backgroundColor = UIColor(red: 0.02, green: 0.04, blue: 0.09, alpha: 1.0)
    }

    required init?(coder aDecoder: NSCoder) { fatalError("init(coder:) not used") }

    override func didMove(to view: SKView) {
        removeAllChildren()
        if spec.id == "zigzag" || spec.id == "infinity_track" || spec.id == "dichoptic_chase" {
            setupPursuitOrb()
        } else if spec.id == "reflex_catcher" {
            spawnFallingStar(forceStar: true)
        } else {
            spawnStaticTarget()
        }
    }

    private func setupPursuitOrb() {
        let ring = SKShapeNode(circleOfRadius: 34)
        ring.strokeColor = UIColor.systemTeal.withAlphaComponent(0.35)
        ring.lineWidth = 2
        ring.position = CGPoint(x: size.width / 2, y: size.height / 2)
        addChild(ring)

        let orb = SKShapeNode(circleOfRadius: 22)
        orb.fillColor = UIColor.systemMint
        orb.strokeColor = .white
        orb.lineWidth = 2
        orb.name = "target"
        orb.position = CGPoint(x: size.width / 2, y: size.height / 2)
        addChild(orb)
        movingOrb = orb
    }

    private func spawnStaticTarget() {
        childNode(withName: "target")?.removeFromParent()
        let margin: CGFloat = 52
        let x = CGFloat.random(in: margin...max(margin + 1, size.width - margin))
        let y = CGFloat.random(in: margin...max(margin + 1, size.height - margin))

        let node = SKShapeNode(circleOfRadius: 28)
        node.name = "target"
        node.position = CGPoint(x: x, y: y)
        node.fillColor = spec.category == .colorVision ? UIColor.systemPink : UIColor.systemMint
        node.strokeColor = .white
        node.lineWidth = 2.5
        node.glowWidth = 6
        addChild(node)
        targetSpawnTime = CACurrentMediaTime()
    }

    private func spawnFallingStar(forceStar: Bool = false) {
        let isStar = forceStar || Double.random(in: 0...1) > 0.28
        let lanes = 4
        let lane = Int.random(in: 0..<lanes)
        let x = size.width * (0.2 + CGFloat(lane) * 0.2)

        let node = SKShapeNode(circleOfRadius: 26)
        node.name = isStar ? "star" : "decoy"
        node.position = CGPoint(x: x, y: size.height - 32)
        node.fillColor = isStar ? UIColor.systemMint : UIColor.darkGray
        node.strokeColor = isStar ? .white : UIColor.gray.withAlphaComponent(0.4)
        node.lineWidth = 2
        node.glowWidth = isStar ? 5 : 0
        node.userData = ["spawnedAt": CACurrentMediaTime()]
        addChild(node)

        let duration = max(1.6, 3.2 / speedMultiplier)
        let fall = SKAction.moveTo(y: -30, duration: duration)
        node.run(.sequence([fall, .removeFromParent()]))
    }

    override func update(_ currentTime: TimeInterval) {
        if spec.id == "reflex_catcher" {
            let interval = max(0.55, 0.92 / speedMultiplier)
            if currentTime - lastSpawnAt >= interval {
                lastSpawnAt = currentTime
                spawnFallingStar()
            }
        } else if let orb = movingOrb {
            orbAngle += 0.032 * speedMultiplier
            let cx = size.width / 2
            let cy = size.height / 2
            let rx = max(60, size.width * 0.34)
            let ry = max(50, size.height * 0.24)
            orb.position = CGPoint(
                x: cx + CGFloat(sin(orbAngle)) * rx,
                y: cy + CGFloat(sin(orbAngle * 2)) * ry
            )
        }
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard let touch = touches.first else { return }
        let location = touch.location(in: self)

        if let orb = movingOrb {
            let dist = hypot(orb.position.x - size.width / 2, orb.position.y - size.height / 2)
            if dist <= 58 {
                onHit?(240)
            } else {
                onMiss?()
            }
            return
        }

        let hitNodes = nodes(at: location)
        if let star = hitNodes.first(where: { $0.name == "star" }) {
            let spawned = (star.userData?["spawnedAt"] as? TimeInterval) ?? CACurrentMediaTime()
            let rt = max(120, Int((CACurrentMediaTime() - spawned) * 1000))
            star.removeFromParent()
            onHit?(rt)
        } else if let decoy = hitNodes.first(where: { $0.name == "decoy" }) {
            decoy.removeFromParent()
            onMiss?()
        } else if let target = hitNodes.first(where: { $0.name == "target" }) {
            let rt = max(100, Int((CACurrentMediaTime() - targetSpawnTime) * 1000))
            target.removeFromParent()
            onHit?(rt)
            spawnStaticTarget()
        } else {
            onMiss?()
        }
    }
}

/// Full native SwiftUI drill runner wrapping SpriteKit + Squeeze-Blink / 20-20-20
/// voice coaching + Screen Wake Lock + optional 100% on-device ARKit coaching.
struct DrillPlayerView: View {
    @Environment(AppState.self) private var appState
    @Environment(\.dismiss) private var dismiss

    let spec: GameSpec

    @State private var phase: DrillPhase = .ready
    @State private var timeLeft: Int
    @State private var score: Int = 0
    @State private var hits: Int = 0
    @State private var attempts: Int = 0
    @State private var reactionSumMs: Int = 0
    @State private var reactionCount: Int = 0
    @State private var blinkCycleStep: String = "Close your eyes gently"
    @State private var blinkCyclesCompleted: Int = 0
    @State private var voiceEnabled = SoothingAudioEngine.shared.voiceEnabled
    @State private var musicEnabled = SoothingAudioEngine.shared.musicEnabled
    @State private var enableARKit = false
    @State private var scene: VisionDrillScene?

    enum DrillPhase { case ready, playing, summary }

    init(spec: GameSpec) {
        self.spec = spec
        self._timeLeft = State(initialValue: spec.defaultDurationSeconds)
    }

    var body: some View {
        ZStack {
            Color(red: 0.02, green: 0.04, blue: 0.08).ignoresSafeArea()

            VStack(spacing: 16) {
                headerBar

                if phase == .ready {
                    readyCard
                } else if phase == .playing {
                    playingArena
                } else {
                    summaryCard
                }
            }
            .padding()

            if appState.showRollAndBlinkOverlay {
                RollAndBlinkOverlayView(
                    gamesCompleted: appState.completedDynamicDrillsCount,
                    onDismiss: { appState.showRollAndBlinkOverlay = false }
                )
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear {
            setScreenWakeLock(false)
            appState.arKit.stop()
            SoothingAudioEngine.shared.stopVoice()
            SoothingAudioEngine.shared.stopAmbient()
        }
    }

    private var headerBar: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(spec.badge.uppercased())
                    .font(.caption2.bold())
                    .foregroundStyle(.teal)
                Text(spec.name)
                    .font(.headline.bold())
                    .foregroundStyle(.white)
            }
            Spacer()
            Button {
                appState.toggleFavorite(for: spec)
            } label: {
                Image(systemName: appState.isFavorite(spec.id) ? "heart.fill" : "heart")
                    .foregroundStyle(appState.isFavorite(spec.id) ? .pink : .secondary)
                    .padding(10)
                    .background(Color.white.opacity(0.08))
                    .clipShape(Circle())
            }
        }
    }

    private var readyCard: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(spec.instructions)
                .font(.subheadline)
                .foregroundStyle(.secondary)

            HStack(spacing: 10) {
                Toggle("Voice Coach", isOn: $voiceEnabled)
                    .onChange(of: voiceEnabled) { _, v in SoothingAudioEngine.shared.voiceEnabled = v }
                Toggle("Soothing Audio", isOn: $musicEnabled)
                    .onChange(of: musicEnabled) { _, v in SoothingAudioEngine.shared.musicEnabled = v }
            }
            .font(.caption)
            .tint(.teal)

            if appState.arKit.isSupported {
                Toggle("On-Device ARKit Distance & Blink Coach (Zero Video Stored)", isOn: $enableARKit)
                    .font(.caption)
                    .tint(.mint)
            }

            Button {
                startDrill()
            } label: {
                Text("Start \(spec.shortName) Drill →")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(LinearGradient(colors: [.mint, .teal], startPoint: .leading, endPoint: .trailing))
                    .foregroundStyle(.black)
                    .clipShape(Capsule())
            }
        }
        .padding(20)
        .background(Color.white.opacity(0.05))
        .clipShape(RoundedRectangle(cornerRadius: 24))
    }

    @ViewBuilder
    private var playingArena: some View {
        HStack {
            Label("\(timeLeft)s", systemImage: "timer")
                .font(.caption.monospacedDigit().bold())
                .foregroundStyle(.mint)
            Spacer()
            if spec.category != .ergonomics {
                Text("Score: \(score)")
                    .font(.caption.monospacedDigit().bold())
                    .foregroundStyle(.white)
            }
            if let cm = appState.arKit.currentDistanceCm {
                Text("\(Int(cm)) cm")
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.teal)
            }
            Button("Finish & Save") { finishDrill() }
                .font(.caption.bold())
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(Color.teal.opacity(0.22))
                .foregroundStyle(.teal)
                .clipShape(Capsule())
        }

        if spec.id == "squeeze_blink" || spec.id == "focus_20_20_20" {
            VStack(spacing: 18) {
                Circle()
                    .fill(Color.teal.opacity(0.22))
                    .overlay(Circle().stroke(Color.mint, lineWidth: 2))
                    .frame(width: 170, height: 170)
                    .overlay(
                        Text(spec.id == "squeeze_blink" ? blinkCycleStep : "Look 20+ ft away")
                            .font(.subheadline.bold())
                            .foregroundStyle(.white)
                            .multilineTextAlignment(.center)
                            .padding()
                    )
                Text(spec.id == "squeeze_blink"
                     ? "Complete Blinks: \(blinkCyclesCompleted)"
                     : "Soften your gaze and blink naturally")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color.white.opacity(0.04))
            .clipShape(RoundedRectangle(cornerRadius: 24))
        } else if let scene {
            SpriteView(scene: scene)
                .clipShape(RoundedRectangle(cornerRadius: 24))
                .overlay(RoundedRectangle(cornerRadius: 24).stroke(Color.teal.opacity(0.3), lineWidth: 1))
        }
    }

    private var summaryCard: some View {
        VStack(spacing: 16) {
            Text("Session Complete")
                .font(.title2.bold())
                .foregroundStyle(.white)
            HStack(spacing: 12) {
                metricBox(title: spec.id == "squeeze_blink" ? "Blinks" : "Score", value: "\(spec.id == "squeeze_blink" ? blinkCyclesCompleted : score)")
                metricBox(title: "Accuracy", value: attempts > 0 ? "\(Int((Double(hits) / Double(attempts)) * 100))%" : "100%")
                metricBox(title: "Avg RT", value: reactionCount > 0 ? "\(reactionSumMs / reactionCount) ms" : "—")
            }
            HStack(spacing: 12) {
                Button("Play Again") { startDrill() }
                    .buttonStyle(.borderedProminent)
                    .tint(.teal)
                Button("Done") { dismiss() }
                    .buttonStyle(.bordered)
            }
        }
        .padding(24)
        .background(Color.white.opacity(0.06))
        .clipShape(RoundedRectangle(cornerRadius: 24))
    }

    private func metricBox(title: String, value: String) -> some View {
        VStack(spacing: 4) {
            Text(title).font(.caption2).foregroundStyle(.secondary)
            Text(value).font(.headline.monospacedDigit().bold()).foregroundStyle(.mint)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 12)
        .background(Color.black.opacity(0.35))
        .clipShape(RoundedRectangle(cornerRadius: 14))
    }

    private func startDrill() {
        timeLeft = min(spec.defaultDurationSeconds, spec.maxDurationSeconds)
        score = 0
        hits = 0
        attempts = 0
        reactionSumMs = 0
        reactionCount = 0
        blinkCyclesCompleted = 0
        phase = .playing
        setScreenWakeLock(true)

        if enableARKit { appState.arKit.start() }
        SoothingAudioEngine.shared.startAmbient(for: spec.category)

        if spec.id == "focus_20_20_20" {
            SoothingAudioEngine.shared.speakCalm("Look at something at least twenty feet away. Soften your gaze and blink naturally.")
        } else if spec.id != "squeeze_blink" {
            SoothingAudioEngine.shared.speakCalm(spec.instructions)
            let s = VisionDrillScene(
                spec: spec,
                speedMultiplier: appState.preferredSpeed.multiplier,
                size: CGSize(width: 360, height: 480)
            )
            s.onHit = { rt in
                score += 1
                hits += 1
                attempts += 1
                reactionSumMs += rt
                reactionCount += 1
                SoothingAudioEngine.shared.playSoftChime()
            }
            s.onMiss = { attempts += 1 }
            self.scene = s
        }

        Task {
            var tick = 0
            while phase == .playing && timeLeft > 0 {
                if spec.id == "squeeze_blink" {
                    let step = tick % 5
                    if step == 0 {
                        blinkCycleStep = "Close your eyes gently"
                        SoothingAudioEngine.shared.speakCalm("Close your eyes gently.")
                    } else if step == 1 {
                        blinkCycleStep = "Gently squeeze"
                        SoothingAudioEngine.shared.speakCalm("Gently squeeze your eyelids.")
                    } else if step == 3 {
                        blinkCycleStep = "Relax eyelids"
                        SoothingAudioEngine.shared.speakCalm("Relax your eyelids.")
                    } else if step == 4 {
                        blinkCycleStep = "Open your eyes softly"
                        blinkCyclesCompleted += 1
                        SoothingAudioEngine.shared.speakCalm("Open your eyes softly.")
                    }
                }
                try? await Task.sleep(for: .seconds(1))
                guard phase == .playing else { return }
                tick += 1
                timeLeft = max(0, timeLeft - 1)
            }
            if phase == .playing { finishDrill() }
        }
    }

    private func finishDrill() {
        guard phase == .playing else { return }
        phase = .summary
        setScreenWakeLock(false)
        let avgDist = appState.arKit.averageDistanceCm
        appState.arKit.stop()
        SoothingAudioEngine.shared.stopAmbient()

        let elapsed = max(1, spec.defaultDurationSeconds - timeLeft)
        let rec = TrainingSessionRecord(
            id: UUID(),
            modeID: spec.id,
            title: spec.name,
            durationSeconds: elapsed,
            score: spec.id == "squeeze_blink" ? blinkCyclesCompleted : score,
            accuracyPct: attempts > 0 ? (Double(hits) / Double(attempts)) * 100.0 : 100.0,
            avgReactionMs: reactionCount > 0 ? reactionSumMs / reactionCount : nil,
            blinkCount: spec.id == "squeeze_blink" ? blinkCyclesCompleted : nil,
            avgViewingDistanceCm: avgDist,
            completedAt: Date()
        )
        appState.recordCompletedSession(rec, spec: spec)
        if !appState.showRollAndBlinkOverlay {
            SoothingAudioEngine.shared.speakCalm("Session complete. Take a calm breath.")
        }
    }

    private func setScreenWakeLock(_ disabled: Bool) {
        #if os(iOS)
        UIApplication.shared.isIdleTimerDisabled = disabled
        #endif
    }
}

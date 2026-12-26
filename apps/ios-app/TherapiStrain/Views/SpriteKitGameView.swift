import SwiftUI

// ============================================================================
// CRISP VECTOR SHAPES (Retina @3x anti-aliased — zero jagged SKShapeNode edges)
// ============================================================================

struct StarPolygonShape: Shape {
    var points: Int = 5
    var innerRatio: CGFloat = 0.44

    func path(in rect: CGRect) -> Path {
        let center = CGPoint(x: rect.midX, y: rect.midY)
        let outerR = min(rect.width, rect.height) * 0.5
        let innerR = outerR * innerRatio
        var path = Path()
        let total = points * 2
        for i in 0..<total {
            let angle = (Double(i) * .pi / Double(points)) - (.pi / 2)
            let r = (i % 2 == 0) ? outerR : innerR
            let pt = CGPoint(
                x: center.x + CGFloat(cos(angle)) * r,
                y: center.y + CGFloat(sin(angle)) * r
            )
            if i == 0 { path.move(to: pt) } else { path.addLine(to: pt) }
        }
        path.closeSubpath()
        return path
    }
}

struct CrispReticleOrb: View {
    var color: Color = TSTheme.emerald
    var diameter: CGFloat = 52
    var showCrosshair: Bool = true

    var body: some View {
        ZStack {
            // Soft radial glow halo
            Circle()
                .fill(
                    RadialGradient(
                        colors: [color.opacity(0.42), color.opacity(0.0)],
                        center: .center,
                        startRadius: diameter * 0.25,
                        endRadius: diameter * 0.85
                    )
                )
                .frame(width: diameter * 1.55, height: diameter * 1.55)

            // Crisp outer target ring
            Circle()
                .stroke(color.opacity(0.75), lineWidth: 2)
                .frame(width: diameter * 1.12, height: diameter * 1.12)

            // Luminous inner sphere
            Circle()
                .fill(
                    RadialGradient(
                        colors: [.white, color, color.opacity(0.75)],
                        center: .topLeading,
                        startRadius: 2,
                        endRadius: diameter * 0.55
                    )
                )
                .frame(width: diameter * 0.82, height: diameter * 0.82)
                .overlay(
                    Circle()
                        .stroke(.white.opacity(0.85), lineWidth: 1.5)
                )

            if showCrosshair {
                Circle()
                    .fill(.white)
                    .frame(width: 6, height: 6)
            }
        }
        .drawingGroup()
    }
}

// ============================================================================
// GUIDED ROUTINE RUNNER (3-Min Daily Workout & Weekly Therapy Plan Runner)
// ============================================================================

struct GuidedRoutinePlayerView: View {
    let title: String
    let drills: [GameSpec]

    @Environment(\.dismiss) private var dismiss
    @State private var currentIndex: Int = 0

    var body: some View {
        if drills.isEmpty {
            VStack(spacing: 14) {
                Text("No drills in this routine").font(.headline).foregroundStyle(.white)
                Button("Back") { dismiss() }.buttonStyle(.borderedProminent).tint(TSTheme.teal)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(TSBackgroundView())
        } else {
            let current = drills[min(currentIndex, drills.count - 1)]
            DrillPlayerView(
                spec: current,
                routineHeader: "\(title) · Step \(currentIndex + 1) of \(drills.count)",
                onAdvanceRoutine: currentIndex + 1 < drills.count
                    ? { currentIndex += 1 }
                    : nil
            )
            .id("\(current.id)-\(currentIndex)")
        }
    }
}

// ============================================================================
// MAIN DRILL PLAYER SHELL (Supports all 23 drills + Voice + Audio + ARKit)
// ============================================================================

struct DrillPlayerView: View {
    @Environment(AppState.self) private var appState
    @Environment(\.dismiss) private var dismiss

    let spec: GameSpec
    var routineHeader: String? = nil
    var onAdvanceRoutine: (() -> Void)? = nil

    @State private var phase: DrillPhase = .ready
    @State private var timeLeft: Int
    @State private var score: Int = 0
    @State private var hits: Int = 0
    @State private var attempts: Int = 0
    @State private var reactionSumMs: Int = 0
    @State private var reactionCount: Int = 0
    @State private var blinkCycleStep: String = "Close your eyes gently"
    @State private var blinkOpenness: Double = 0.08
    @State private var blinkCyclesCompleted: Int = 0
    @State private var voiceEnabled = SoothingAudioEngine.shared.voiceEnabled
    @State private var musicEnabled = SoothingAudioEngine.shared.musicEnabled
    @State private var dichopticEnabled = false
    @State private var enableARKit = false
    @State private var feedbackFlash: Color? = nil

    enum DrillPhase { case ready, playing, summary }

    init(spec: GameSpec, routineHeader: String? = nil, onAdvanceRoutine: (() -> Void)? = nil) {
        self.spec = spec
        self.routineHeader = routineHeader
        self.onAdvanceRoutine = onAdvanceRoutine
        self._timeLeft = State(initialValue: spec.defaultDurationSeconds)
    }

    var body: some View {
        ZStack {
            TSBackgroundView()

            VStack(spacing: 14) {
                headerBar

                if phase == .ready {
                    readyCard
                } else if phase == .playing {
                    playingBar
                    activeArena
                } else {
                    summaryCard
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)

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
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text((routineHeader ?? spec.badge).uppercased())
                    .font(.caption2.bold())
                    .tracking(0.9)
                    .foregroundStyle(spec.accentColor)
                Text(spec.name)
                    .font(.headline.bold())
                    .foregroundStyle(.white)
            }
            Spacer()
            Button {
                appState.toggleFavorite(for: spec)
            } label: {
                Image(systemName: appState.isFavorite(spec.id) ? "heart.fill" : "heart")
                    .font(.subheadline.bold())
                    .foregroundStyle(appState.isFavorite(spec.id) ? TSTheme.rose : .secondary)
                    .frame(width: 38, height: 38)
                    .background(Color.white.opacity(0.08))
                    .clipShape(Circle())
            }
        }
    }

    private var readyCard: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 18) {
                HStack(spacing: 14) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 18, style: .continuous)
                            .fill(spec.accentColor.opacity(0.18))
                            .overlay(
                                RoundedRectangle(cornerRadius: 18, style: .continuous)
                                    .stroke(spec.accentColor.opacity(0.45), lineWidth: 1)
                            )
                        Image(systemName: spec.symbolName)
                            .font(.title2.bold())
                            .foregroundStyle(spec.accentColor)
                    }
                    .frame(width: 56, height: 56)

                    VStack(alignment: .leading, spacing: 4) {
                        Text(spec.tagline)
                            .font(.subheadline.bold())
                            .foregroundStyle(.white)
                        Text("Default duration: \(spec.defaultDurationSeconds)s · Retina 120fps Vector Engine")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                }

                Text(spec.instructions)
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.85))
                    .lineSpacing(3)

                // Speed Preset Selector
                if spec.category != .ergonomics {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("TRAINING SPEED")
                            .font(.caption2.bold())
                            .tracking(0.8)
                            .foregroundStyle(.secondary)

                        HStack(spacing: 6) {
                            ForEach(SpeedPreset.allCases) { preset in
                                let locked = preset.isProOnly && !appState.isPro
                                let active = appState.preferredSpeed == preset
                                Button {
                                    if locked {
                                        appState.showPaywallSheet = true
                                    } else {
                                        appState.preferredSpeed = preset
                                    }
                                } label: {
                                    Text(preset.shortLabel)
                                        .font(.caption.bold().monospacedDigit())
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 8)
                                        .background(active ? TSTheme.teal.opacity(0.35) : Color.white.opacity(0.06))
                                        .foregroundStyle(active ? .white : (locked ? TSTheme.amber : .secondary))
                                        .overlay(
                                            Capsule().stroke(
                                                active ? TSTheme.emerald : Color.white.opacity(0.08),
                                                lineWidth: 1
                                            )
                                        )
                                        .clipShape(Capsule())
                                }
                            }
                        }
                    }
                }

                // Toggles
                VStack(spacing: 10) {
                    Toggle("Voice Coach Guidance", isOn: $voiceEnabled)
                        .onChange(of: voiceEnabled) { _, v in SoothingAudioEngine.shared.voiceEnabled = v }
                    Toggle("Soothing Spa Ambient Music", isOn: $musicEnabled)
                        .onChange(of: musicEnabled) { _, v in SoothingAudioEngine.shared.musicEnabled = v }
                    if spec.supportsDichoptic {
                        Toggle("Red / Cyan Dichoptic Stereo Tint", isOn: $dichopticEnabled)
                    }
                    if appState.arKit.isSupported {
                        Toggle("On-Device ARKit Distance & Blink Coach", isOn: $enableARKit)
                    }
                }
                .font(.caption)
                .tint(TSTheme.emerald)

                Button {
                    startDrill()
                } label: {
                    HStack(spacing: 8) {
                        Image(systemName: "play.fill")
                        Text("Start \(spec.shortName) Drill")
                            .font(.headline)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(TSTheme.primaryGradient)
                    .foregroundStyle(.black)
                    .clipShape(Capsule())
                }
            }
            .padding(20)
            .tsGlassCard(cornerRadius: 24, accent: spec.accentColor)
        }
    }

    private var playingBar: some View {
        HStack(spacing: 10) {
            Label("\(timeLeft)s", systemImage: "timer")
                .font(.caption.monospacedDigit().bold())
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(TSTheme.emerald.opacity(0.16))
                .foregroundStyle(TSTheme.emerald)
                .clipShape(Capsule())

            if spec.category != .ergonomics {
                Text("Score \(score)")
                    .font(.caption.monospacedDigit().bold())
                    .foregroundStyle(.white)
                if attempts > 0 {
                    Text("\(Int((Double(hits) / Double(attempts)) * 100))%")
                        .font(.caption2.monospacedDigit().bold())
                        .foregroundStyle(TSTheme.cyan)
                }
            }

            if let cm = appState.arKit.currentDistanceCm {
                Text("\(Int(cm)) cm")
                    .font(.caption2.monospacedDigit().bold())
                    .foregroundStyle(TSTheme.teal)
            }

            Spacer()

            Button {
                voiceEnabled.toggle()
                SoothingAudioEngine.shared.voiceEnabled = voiceEnabled
            } label: {
                Image(systemName: voiceEnabled ? "waveform.circle.fill" : "speaker.slash.fill")
                    .font(.subheadline)
                    .foregroundStyle(voiceEnabled ? TSTheme.emerald : .secondary)
            }

            Button("Finish") { finishDrill() }
                .font(.caption.bold())
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(TSTheme.teal.opacity(0.24))
                .foregroundStyle(TSTheme.emerald)
                .clipShape(Capsule())
        }
    }

    @ViewBuilder
    private var activeArena: some View {
        let speed = appState.preferredSpeed.multiplier
        ZStack {
            arenaContent(speed: speed)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .fill(Color(red: 0.025, green: 0.045, blue: 0.095))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .stroke(
                    (feedbackFlash ?? spec.accentColor.opacity(0.38)),
                    lineWidth: feedbackFlash == nil ? 1.2 : 2.5
                )
        )
        .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
        .animation(.easeOut(duration: 0.16), value: feedbackFlash != nil)
    }

    @ViewBuilder
    private func arenaContent(speed: Double) -> some View {
        switch spec.id {
        case "squeeze_blink", "focus_20_20_20":
            ergonomicsArena
        case "teleportation":
            TeleportationRetinaArena(accent: spec.accentColor, onHit: registerHit, onMiss: registerMiss)
        case "clock_sweep":
            ClockSweepRetinaArena(accent: spec.accentColor, onHit: registerHit, onMiss: registerMiss)
        case "peripheral", "peripheral_dual", "tritan_pulse":
            PeripheralOrbitalArena(
                mode: spec.id,
                speed: speed,
                onHit: registerHit,
                onMiss: registerMiss
            )
        case "zigzag", "infinity_track":
            SmoothPursuitVectorArena(
                isInfinity: spec.id == "infinity_track",
                accent: spec.accentColor,
                speed: speed,
                onHit: registerHit,
                onMiss: registerMiss
            )
        case "depth_3d", "dichoptic_chase":
            DepthAndOrbitArena(
                isDichopticOrbit: spec.id == "dichoptic_chase",
                stereoTint: dichopticEnabled || spec.id == "dichoptic_chase",
                speed: speed,
                onHit: registerHit,
                onMiss: registerMiss
            )
        case "reflex_catcher":
            FallingStarsVectorArena(speed: speed, onHit: registerHit, onMiss: registerMiss)
        case "focus_pulse":
            ContrastPulseArena(speed: speed, onHit: registerHit, onMiss: registerMiss)
        case "tile":
            TileScanArena(onHit: registerHit, onMiss: registerMiss)
        case "flash_memory":
            FlashMemoryArena(speed: speed, onHit: registerHit, onMiss: registerMiss)
        case "mot_skills":
            MultipleObjectTrackingArena(speed: speed, onHit: registerHit, onMiss: registerMiss)
        case "mirror_match":
            MirrorMatchArena(onHit: registerHit, onMiss: registerMiss)
        case "stroop_reflex":
            StroopReflexArena(onHit: registerHit, onMiss: registerMiss)
        case "quantum_sequence":
            SequenceMatrixArena(onHit: registerHit, onMiss: registerMiss)
        case "ishihara_plate":
            IshiharaDotPlateArena(onHit: registerHit, onMiss: registerMiss)
        case "hue_odd_one":
            SubtleHueFinderArena(onHit: registerHit, onMiss: registerMiss)
        case "spectrum_sort":
            ChromaticGradientSortArena(onHit: registerHit, onMiss: registerMiss)
        case "camo_shapes":
            CamouflageHuntArena(onHit: registerHit, onMiss: registerMiss)
        default:
            TeleportationRetinaArena(accent: spec.accentColor, onHit: registerHit, onMiss: registerMiss)
        }
    }

    private var ergonomicsArena: some View {
        VStack(spacing: 24) {
            ZStack {
                Circle()
                    .stroke(TSTheme.teal.opacity(0.2), lineWidth: 2)
                    .frame(width: 210, height: 210)
                Circle()
                    .fill(
                        RadialGradient(
                            colors: [TSTheme.emerald.opacity(0.24), Color.clear],
                            center: .center,
                            startRadius: 20,
                            endRadius: 105
                        )
                    )
                    .frame(width: 210, height: 210)
                    .scaleEffect(spec.id == "squeeze_blink" ? (0.86 + blinkOpenness * 0.22) : 1.05)
                    .animation(.easeInOut(duration: 0.7), value: blinkOpenness)

                if spec.id == "squeeze_blink" {
                    VectorEyeSymbol(pupilOffset: .zero, openness: blinkOpenness, width: 112, height: 64)
                        .animation(.easeInOut(duration: 0.45), value: blinkOpenness)
                } else {
                    VStack(spacing: 8) {
                        Image(systemName: "sun.horizon.fill")
                            .font(.system(size: 46))
                            .foregroundStyle(TSTheme.emerald)
                        Text("20+ Feet Away")
                            .font(.headline.bold())
                            .foregroundStyle(.white)
                    }
                }
            }

            VStack(spacing: 6) {
                Text(spec.id == "squeeze_blink" ? blinkCycleStep : "Soften your gaze on a distant object")
                    .font(.title3.bold())
                    .foregroundStyle(.white)
                    .multilineTextAlignment(.center)
                Text(spec.id == "squeeze_blink"
                     ? "Complete Blinks: \(blinkCyclesCompleted)"
                     : "Relax your shoulders and blink gently")
                    .font(.footnote)
                    .foregroundStyle(TSTheme.emerald)
            }
            .padding(.horizontal, 20)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var summaryCard: some View {
        VStack(spacing: 18) {
            Image(systemName: "checkmark.seal.fill")
                .font(.system(size: 50))
                .foregroundStyle(TSTheme.emerald)
            Text("Session Complete")
                .font(.title2.bold())
                .foregroundStyle(.white)

            HStack(spacing: 10) {
                metricBox(title: spec.id == "squeeze_blink" ? "Blinks" : "Score", value: "\(spec.id == "squeeze_blink" ? blinkCyclesCompleted : score)")
                metricBox(title: "Accuracy", value: attempts > 0 ? "\(Int((Double(hits) / Double(attempts)) * 100))%" : "100%")
                metricBox(title: "Avg RT", value: reactionCount > 0 ? "\(reactionSumMs / reactionCount) ms" : "—")
            }

            if let onAdvanceRoutine {
                Button {
                    onAdvanceRoutine()
                } label: {
                    Text("Next Drill in Routine →")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(TSTheme.primaryGradient)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                }
            }

            HStack(spacing: 12) {
                Button("Play Again") { startDrill() }
                    .buttonStyle(.borderedProminent)
                    .tint(TSTheme.teal)
                Button("Done") { dismiss() }
                    .buttonStyle(.bordered)
            }
        }
        .padding(24)
        .tsGlassCard(cornerRadius: 24, accent: TSTheme.emerald)
    }

    private func metricBox(title: String, value: String) -> some View {
        VStack(spacing: 4) {
            Text(title).font(.caption2).foregroundStyle(.secondary)
            Text(value).font(.headline.monospacedDigit().bold()).foregroundStyle(TSTheme.emerald)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 12)
        .background(Color.black.opacity(0.35))
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }

    private func registerHit(_ rtMs: Int) {
        score += 1
        hits += 1
        attempts += 1
        reactionSumMs += max(90, rtMs)
        reactionCount += 1
        SoothingAudioEngine.shared.playSoftChime()
        triggerFlash(TSTheme.emerald)
    }

    private func registerMiss() {
        attempts += 1
        triggerFlash(TSTheme.rose)
    }

    private func triggerFlash(_ color: Color) {
        feedbackFlash = color
        Task {
            try? await Task.sleep(for: .milliseconds(160))
            if feedbackFlash == color { feedbackFlash = nil }
        }
    }

    private func startDrill() {
        timeLeft = min(spec.defaultDurationSeconds, spec.maxDurationSeconds)
        score = 0
        hits = 0
        attempts = 0
        reactionSumMs = 0
        reactionCount = 0
        blinkCyclesCompleted = 0
        blinkOpenness = 0.08
        phase = .playing
        setScreenWakeLock(true)

        if enableARKit { appState.arKit.start() }
        SoothingAudioEngine.shared.startAmbient(for: spec.category)

        if spec.id == "focus_20_20_20" {
            SoothingAudioEngine.shared.speakCalm("Look at something at least twenty feet away. Soften your gaze and blink naturally.")
        } else if spec.id != "squeeze_blink" {
            SoothingAudioEngine.shared.speakCalm(spec.instructions)
        }

        Task {
            var tick = 0
            while phase == .playing && timeLeft > 0 {
                if spec.id == "squeeze_blink" {
                    let step = tick % 5
                    if step == 0 {
                        blinkCycleStep = "Close your eyes gently"
                        blinkOpenness = 0.07
                        SoothingAudioEngine.shared.speakCalm("Close your eyes gently.")
                    } else if step == 1 {
                        blinkCycleStep = "Gently squeeze eyelids"
                        blinkOpenness = 0.06
                        SoothingAudioEngine.shared.speakCalm("Gently squeeze your eyelids.")
                    } else if step == 3 {
                        blinkCycleStep = "Relax eyelids"
                        blinkOpenness = 0.35
                        SoothingAudioEngine.shared.speakCalm("Relax your eyelids.")
                    } else if step == 4 {
                        blinkCycleStep = "Open your eyes softly"
                        blinkOpenness = 1.0
                        blinkCyclesCompleted += 1
                        SoothingAudioEngine.shared.playSoftChime()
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

// ============================================================================
// ARENA 1: TELEPORTATION SACCADES (Crisp Retina Reticle + Ripple)
// ============================================================================

private struct TeleportationRetinaArena: View {
    let accent: Color
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var nx: CGFloat = 0.5
    @State private var ny: CGFloat = 0.5
    @State private var spawnedAt = Date()
    @State private var ripplePos: CGPoint? = nil
    @State private var rippleScale: CGFloat = 0.5

    var body: some View {
        GeometryReader { geo in
            let pt = CGPoint(
                x: max(46, min(geo.size.width - 46, geo.size.width * nx)),
                y: max(46, min(geo.size.height - 46, geo.size.height * ny))
            )
            ZStack {
                // Subtle calibration grid lines
                Path { p in
                    p.move(to: CGPoint(x: geo.size.width / 2, y: 16))
                    p.addLine(to: CGPoint(x: geo.size.width / 2, y: geo.size.height - 16))
                    p.move(to: CGPoint(x: 16, y: geo.size.height / 2))
                    p.addLine(to: CGPoint(x: geo.size.width - 16, y: geo.size.height / 2))
                }
                .stroke(Color.white.opacity(0.05), style: StrokeStyle(lineWidth: 1, dash: [4, 6]))

                if let ripplePos {
                    Circle()
                        .stroke(accent.opacity(0.6), lineWidth: 2)
                        .frame(width: 48, height: 48)
                        .scaleEffect(rippleScale)
                        .opacity(Double(max(0, 1.8 - rippleScale)))
                        .position(ripplePos)
                }

                CrispReticleOrb(color: accent, diameter: 52, showCrosshair: true)
                    .position(pt)
            }
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { value in
                        guard value.translation == .zero else { return }
                        let dist = hypot(value.location.x - pt.x, value.location.y - pt.y)
                        if dist <= 46 {
                            let rt = Int(Date().timeIntervalSince(spawnedAt) * 1000)
                            ripplePos = pt
                            rippleScale = 0.7
                            withAnimation(.easeOut(duration: 0.28)) { rippleScale = 1.9 }
                            onHit(rt)
                            jumpTarget()
                        } else {
                            onMiss()
                        }
                    }
            )
            .onAppear { jumpTarget() }
        }
    }

    private func jumpTarget() {
        nx = CGFloat.random(in: 0.16...0.84)
        ny = CGFloat.random(in: 0.16...0.84)
        spawnedAt = Date()
    }
}

// ============================================================================
// ARENA 2: 12-POINT CLOCK SWEEP
// ============================================================================

private struct ClockSweepRetinaArena: View {
    let accent: Color
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var activeHour: Int = 12
    @State private var spawnedAt = Date()

    var body: some View {
        GeometryReader { geo in
            let cx = geo.size.width / 2
            let cy = geo.size.height / 2
            let radius = min(geo.size.width, geo.size.height) * 0.37

            ZStack {
                Circle()
                    .stroke(Color.white.opacity(0.1), style: StrokeStyle(lineWidth: 1.5, dash: [5, 7]))
                    .frame(width: radius * 2, height: radius * 2)
                    .position(x: cx, y: cy)

                Circle()
                    .fill(Color.white.opacity(0.25))
                    .frame(width: 8, height: 8)
                    .position(x: cx, y: cy)

                ForEach(1...12, id: \.self) { hr in
                    let angle = (Double(hr) / 12.0) * 2 * .pi - .pi / 2
                    let px = cx + CGFloat(cos(angle)) * radius
                    let py = cy + CGFloat(sin(angle)) * radius
                    let isLit = hr == activeHour

                    Button {
                        if isLit {
                            let rt = Int(Date().timeIntervalSince(spawnedAt) * 1000)
                            onHit(rt)
                            var next = Int.random(in: 1...12)
                            while next == activeHour { next = Int.random(in: 1...12) }
                            activeHour = next
                            spawnedAt = Date()
                        } else {
                            onMiss()
                        }
                    } label: {
                        ZStack {
                            if isLit {
                                Circle()
                                    .fill(accent.opacity(0.32))
                                    .frame(width: 54, height: 54)
                            }
                            Circle()
                                .fill(isLit ? accent : Color.white.opacity(0.08))
                                .frame(width: isLit ? 40 : 32, height: isLit ? 40 : 32)
                                .overlay(
                                    Circle().stroke(isLit ? .white : Color.white.opacity(0.18), lineWidth: isLit ? 2 : 1)
                                )
                            Text("\(hr)")
                                .font(.caption.bold().monospacedDigit())
                                .foregroundStyle(isLit ? .black : .white.opacity(0.7))
                        }
                    }
                    .buttonStyle(.plain)
                    .position(x: px, y: py)
                }
            }
        }
    }
}

// ============================================================================
// ARENA 3: PERIPHERAL AWARENESS / SPLIT-FIELD DUAL FOCUS / TRITAN RADAR
// ============================================================================

private struct PeripheralOrbitalArena: View {
    let mode: String
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var activeIndex: Int = 0
    @State private var centerNumber: Int = 4
    @State private var spawnedAt = Date()

    private var isSplitField: Bool { mode == "peripheral_dual" }
    private var isTritan: Bool { mode == "tritan_pulse" }

    var body: some View {
        GeometryReader { geo in
            let cx = geo.size.width / 2
            let cy = geo.size.height / 2
            let radius = min(geo.size.width, geo.size.height) * 0.36

            ZStack {
                Circle()
                    .stroke(Color.white.opacity(0.12), style: StrokeStyle(lineWidth: 1.5, dash: [6, 8]))
                    .frame(width: radius * 2, height: radius * 2)
                    .position(x: cx, y: cy)

                // Center fixation anchor
                ZStack {
                    Circle()
                        .fill(Color.white.opacity(0.08))
                        .frame(width: 58, height: 58)
                        .overlay(Circle().stroke(TSTheme.teal.opacity(0.6), lineWidth: 1.5))

                    if isSplitField {
                        VStack(spacing: 1) {
                            Text("\(centerNumber)")
                                .font(.title2.bold().monospacedDigit())
                                .foregroundStyle(centerNumber % 2 == 0 ? TSTheme.emerald : TSTheme.amber)
                            Text(centerNumber % 2 == 0 ? "EVEN" : "SKIP")
                                .font(.system(size: 8, weight: .black))
                                .foregroundStyle(.secondary)
                        }
                    } else if isTritan {
                        Image(systemName: "diamond.fill")
                            .foregroundStyle(Color(red: 0.45, green: 0.65, blue: 1.0))
                    } else {
                        Image(systemName: "plus")
                            .font(.headline.bold())
                            .foregroundStyle(TSTheme.emerald)
                    }
                }
                .position(x: cx, y: cy)

                // 8 crisp orbital nodes
                ForEach(0..<8, id: \.self) { idx in
                    let angle = (Double(idx) / 8.0) * 2 * .pi - .pi / 2
                    let px = cx + CGFloat(cos(angle)) * radius
                    let py = cy + CGFloat(sin(angle)) * radius
                    let isLit = idx == activeIndex

                    Button {
                        if isLit {
                            if isSplitField && centerNumber % 2 != 0 {
                                onMiss()
                            } else {
                                onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                            }
                            advanceCue()
                        } else {
                            onMiss()
                        }
                    } label: {
                        if isLit {
                            CrispReticleOrb(
                                color: isTritan ? Color(red: 0.96, green: 0.85, blue: 0.25) : TSTheme.cyan,
                                diameter: 42,
                                showCrosshair: false
                            )
                        } else {
                            Circle()
                                .fill(isTritan ? Color(red: 0.28, green: 0.44, blue: 0.88).opacity(0.65) : Color.white.opacity(0.09))
                                .frame(width: 34, height: 34)
                                .overlay(Circle().stroke(Color.white.opacity(0.2), lineWidth: 1))
                        }
                    }
                    .buttonStyle(.plain)
                    .position(x: px, y: py)
                }
            }
        }
        .task {
            while !Task.isCancelled {
                if isSplitField {
                    try? await Task.sleep(for: .milliseconds(Int(2200 / speed)))
                    advanceCue()
                } else {
                    try? await Task.sleep(for: .seconds(10))
                }
            }
        }
    }

    private func advanceCue() {
        var next = Int.random(in: 0..<8)
        while next == activeIndex { next = Int.random(in: 0..<8) }
        activeIndex = next
        centerNumber = Int.random(in: 1...9)
        spawnedAt = Date()
    }
}

// ============================================================================
// ARENA 4: SMOOTH PURSUIT (ZIG-ZAG & FIGURE-8 INFINITY FLOW — 120fps Vector)
// ============================================================================

private struct SmoothPursuitVectorArena: View {
    let isInfinity: Bool
    let accent: Color
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var startTime = Date()
    @State private var lastTapAt = Date.distantPast

    var body: some View {
        TimelineView(.animation) { timeline in
            let elapsed = timeline.date.timeIntervalSince(startTime) * speed
            let phase = elapsed * (isInfinity ? 1.25 : 1.1)

            GeometryReader { geo in
                let cx = geo.size.width / 2
                let cy = geo.size.height / 2
                let rx = geo.size.width * 0.36
                let ry = geo.size.height * 0.26

                let orbPos: CGPoint = {
                    if isInfinity {
                        return CGPoint(
                            x: cx + CGFloat(sin(phase)) * rx,
                            y: cy + CGFloat(sin(phase * 2)) * ry
                        )
                    } else {
                        let cycle = phase.truncatingRemainder(dividingBy: 4.0)
                        let normX = cycle < 2 ? (cycle - 1.0) : (3.0 - cycle)
                        let normY = sin(phase * 2.4)
                        return CGPoint(
                            x: cx + CGFloat(normX) * rx,
                            y: cy + CGFloat(normY) * ry
                        )
                    }
                }()

                let isPulseWindow: Bool = isInfinity
                    ? hypot(orbPos.x - cx, orbPos.y - cy) < 56
                    : sin(phase * 2.7) > 0.72

                ZStack {
                    // Crisp smooth vector guide track
                    Canvas { ctx, _ in
                        var track = Path()
                        for i in 0...160 {
                            let t = Double(i) / 160.0 * (isInfinity ? Double.pi * 2 : 4.0)
                            let p: CGPoint
                            if isInfinity {
                                p = CGPoint(x: cx + CGFloat(sin(t)) * rx, y: cy + CGFloat(sin(t * 2)) * ry)
                            } else {
                                let nx = t < 2 ? (t - 1.0) : (3.0 - t)
                                p = CGPoint(x: cx + CGFloat(nx) * rx, y: cy + CGFloat(sin(t * 2.4)) * ry)
                            }
                            if i == 0 { track.move(to: p) } else { track.addLine(to: p) }
                        }
                        ctx.stroke(
                            track,
                            with: .color(Color.white.opacity(0.14)),
                            style: StrokeStyle(lineWidth: 2, lineCap: .round, dash: [5, 7])
                        )
                    }

                    if isInfinity {
                        Circle()
                            .stroke(TSTheme.emerald.opacity(0.45), lineWidth: 2)
                            .frame(width: 72, height: 72)
                            .position(x: cx, y: cy)
                    }

                    CrispReticleOrb(
                        color: isPulseWindow ? TSTheme.amber : accent,
                        diameter: isPulseWindow ? 52 : 40,
                        showCrosshair: false
                    )
                    .position(orbPos)

                    VStack {
                        Spacer()
                        Text(isInfinity
                             ? "Tap anywhere as the orb passes through the center ring"
                             : "Tap anywhere when the gliding orb flashes bright amber")
                            .font(.caption2.bold())
                            .foregroundStyle(.secondary)
                            .padding(.bottom, 14)
                    }
                }
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 0)
                        .onChanged { value in
                            guard value.translation == .zero else { return }
                            guard Date().timeIntervalSince(lastTapAt) > 0.35 else { return }
                            lastTapAt = Date()
                            if isPulseWindow {
                                onHit(210)
                            } else {
                                onMiss()
                            }
                        }
                )
            }
        }
    }
}

// ============================================================================
// ARENA 5: 3D DEPTH BREATHING & DICHOPTIC ORBIT CHASE
// ============================================================================

private struct DepthAndOrbitArena: View {
    let isDichopticOrbit: Bool
    let stereoTint: Bool
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var startTime = Date()
    @State private var lastTapAt = Date.distantPast

    var body: some View {
        TimelineView(.animation) { timeline in
            let t = timeline.date.timeIntervalSince(startTime) * speed

            GeometryReader { geo in
                let cx = geo.size.width / 2
                let cy = geo.size.height / 2

                let aligned: Bool = {
                    if isDichopticOrbit {
                        return abs(sin(t * 1.45)) < 0.24
                    } else {
                        let ringR = 56 + 68 * (0.5 + 0.5 * sin(t * 1.8))
                        return abs(ringR - 92) < 15
                    }
                }()

                ZStack {
                    if isDichopticOrbit {
                        let orbitR = min(geo.size.width, geo.size.height) * 0.32
                        let xOffset = CGFloat(sin(t * 1.45)) * orbitR
                        let yOffset = CGFloat(sin(t * 2.9)) * 26

                        // Center fusion ring
                        Circle()
                            .stroke(aligned ? TSTheme.emerald : Color.white.opacity(0.28), lineWidth: aligned ? 3.5 : 2)
                            .frame(width: 78, height: 78)
                            .position(x: cx, y: cy)

                        // Crimson & Cyan counter-orbiting orbs
                        CrispReticleOrb(color: TSTheme.rose, diameter: 44, showCrosshair: false)
                            .position(x: cx + xOffset, y: cy + yOffset)

                        CrispReticleOrb(color: TSTheme.cyan, diameter: 44, showCrosshair: false)
                            .position(x: cx - xOffset, y: cy - yOffset)
                    } else {
                        let ringDiameter = CGFloat(92 + 124 * (0.5 + 0.5 * sin(t * 1.8)))
                        let targetDiameter: CGFloat = 158

                        // Target alignment halo
                        Circle()
                            .stroke(
                                aligned ? TSTheme.emerald : Color.white.opacity(0.25),
                                style: StrokeStyle(lineWidth: aligned ? 3.5 : 2, dash: [8, 6])
                            )
                            .frame(width: targetDiameter, height: targetDiameter)
                            .position(x: cx, y: cy)

                        if stereoTint {
                            Circle()
                                .stroke(TSTheme.rose.opacity(0.85), lineWidth: 5)
                                .frame(width: ringDiameter, height: ringDiameter)
                                .position(x: cx - 5, y: cy)
                            Circle()
                                .stroke(TSTheme.cyan.opacity(0.85), lineWidth: 5)
                                .frame(width: ringDiameter, height: ringDiameter)
                                .position(x: cx + 5, y: cy)
                        } else {
                            Circle()
                                .stroke(
                                    LinearGradient(colors: [TSTheme.cyan, TSTheme.emerald], startPoint: .topLeading, endPoint: .bottomTrailing),
                                    lineWidth: 6
                                )
                                .frame(width: ringDiameter, height: ringDiameter)
                                .shadow(color: TSTheme.cyan.opacity(0.45), radius: 8)
                                .position(x: cx, y: cy)
                        }
                    }

                    VStack {
                        Spacer()
                        Text(isDichopticOrbit
                             ? "Tap when Crimson & Cyan orbs merge inside the center ring"
                             : "Tap when the breathing ring aligns with the dashed halo")
                            .font(.caption2.bold())
                            .foregroundStyle(aligned ? TSTheme.emerald : .secondary)
                            .padding(.bottom, 14)
                    }
                }
                .contentShape(Rectangle())
                .gesture(
                    DragGesture(minimumDistance: 0)
                        .onChanged { value in
                            guard value.translation == .zero else { return }
                            guard Date().timeIntervalSince(lastTapAt) > 0.32 else { return }
                            lastTapAt = Date()
                            if aligned { onHit(195) } else { onMiss() }
                        }
                )
            }
        }
    }
}

// ============================================================================
// ARENA 6: FALLING STAR REFLEX (4 Lanes, Vector 5-Point Stars, Instant Tap)
// ============================================================================

private struct FallingStarItem: Identifiable {
    let id = UUID()
    let lane: Int // 0...3
    let isStar: Bool
    var yFraction: CGFloat // 0...1
    let speedPerSec: CGFloat
    let spawnedAt = Date()
}

private struct FallingStarsVectorArena: View {
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var items: [FallingStarItem] = []
    @State private var lastTick = Date()
    @State private var spawnAccum: Double = 0

    var body: some View {
        GeometryReader { geo in
            ZStack {
                // 4 Crisp vertical lane guides
                HStack(spacing: 0) {
                    ForEach(0..<4, id: \.self) { _ in
                        Rectangle()
                            .fill(Color.clear)
                            .overlay(
                                Rectangle()
                                    .fill(Color.white.opacity(0.05))
                                    .frame(width: 1),
                                alignment: .trailing
                            )
                    }
                }

                ForEach(items) { item in
                    let x = geo.size.width * (0.125 + CGFloat(item.lane) * 0.25)
                    let y = geo.size.height * item.yFraction

                    ZStack {
                        if item.isStar {
                            Circle()
                                .fill(TSTheme.emerald.opacity(0.26))
                                .frame(width: 58, height: 58)
                            StarPolygonShape(points: 5, innerRatio: 0.45)
                                .fill(
                                    LinearGradient(colors: [.white, TSTheme.emerald, TSTheme.teal], startPoint: .top, endPoint: .bottom)
                                )
                                .frame(width: 38, height: 38)
                                .overlay(StarPolygonShape(points: 5, innerRatio: 0.45).stroke(.white.opacity(0.85), lineWidth: 1.2))
                                .shadow(color: TSTheme.emerald.opacity(0.65), radius: 7)
                        } else {
                            Circle()
                                .fill(Color.white.opacity(0.14))
                                .frame(width: 34, height: 34)
                                .overlay(Circle().stroke(Color.white.opacity(0.28), lineWidth: 1.2))
                        }
                    }
                    .frame(width: 66, height: 66)
                    .position(x: x, y: y)
                }
            }
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { value in
                        guard value.translation == .zero else { return }
                        if let idx = items.firstIndex(where: { item in
                            let x = geo.size.width * (0.125 + CGFloat(item.lane) * 0.25)
                            let y = geo.size.height * item.yFraction
                            return hypot(value.location.x - x, value.location.y - y) <= 44
                        }) {
                            let caught = items.remove(at: idx)
                            if caught.isStar {
                                onHit(Int(Date().timeIntervalSince(caught.spawnedAt) * 1000))
                            } else {
                                onMiss()
                            }
                        }
                    }
            )
        }
        .task {
            spawn(forceStar: true)
            lastTick = Date()
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(16))
                let now = Date()
                let dt = min(0.05, now.timeIntervalSince(lastTick))
                lastTick = now

                items = items.compactMap { item in
                    var next = item
                    next.yFraction += next.speedPerSec * CGFloat(dt)
                    return next.yFraction <= 1.05 ? next : nil
                }

                spawnAccum += dt
                let interval = max(0.52, 0.88 / speed)
                if spawnAccum >= interval {
                    spawnAccum = 0
                    spawn(forceStar: false)
                }
            }
        }
    }

    private func spawn(forceStar: Bool) {
        let isStar = forceStar || Double.random(in: 0...1) > 0.28
        let lane = Int.random(in: 0..<4)
        let v = CGFloat(Double.random(in: 0.24...0.34) * speed)
        items.append(FallingStarItem(lane: lane, isStar: isStar, yFraction: -0.05, speedPerSec: v))
    }
}

// ============================================================================
// ARENA 7: CONTRAST RHYTHM PULSE
// ============================================================================

private struct ContrastPulseArena: View {
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var targetIdx: Int = 0
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 18) {
            Text("Tap the sharpest luminous emerald orb")
                .font(.caption.bold())
                .foregroundStyle(.secondary)

            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible()), GridItem(.flexible())], spacing: 26) {
                ForEach(0..<6, id: \.self) { idx in
                    let isTarget = idx == targetIdx
                    Button {
                        if isTarget {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                            var next = Int.random(in: 0..<6)
                            while next == targetIdx { next = Int.random(in: 0..<6) }
                            targetIdx = next
                            spawnedAt = Date()
                        } else {
                            onMiss()
                        }
                    } label: {
                        if isTarget {
                            CrispReticleOrb(color: TSTheme.emerald, diameter: 56, showCrosshair: false)
                        } else {
                            Circle()
                                .fill(Color.white.opacity(0.10))
                                .frame(width: 52, height: 52)
                                .overlay(Circle().stroke(Color.white.opacity(0.18), lineWidth: 1.5))
                                .blur(radius: 1.2)
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 20)
        }
    }
}

// ============================================================================
// ARENA 8: DYNAMIC TILE SCAN (4x4 Directional Arrow Grid)
// ============================================================================

private struct TileScanArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var oddIndex: Int = Int.random(in: 0..<16)
    @State private var baseAngle: Double = 0
    @State private var oddAngle: Double = 90
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 16) {
            Text("Tap the 1 tile rotated differently")
                .font(.caption.bold())
                .foregroundStyle(.secondary)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 4), spacing: 10) {
                ForEach(0..<16, id: \.self) { idx in
                    let isOdd = idx == oddIndex
                    Button {
                        if isOdd {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                            nextRound()
                        } else {
                            onMiss()
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(Color.white.opacity(0.07))
                            .overlay(
                                RoundedRectangle(cornerRadius: 14, style: .continuous)
                                    .stroke(TSTheme.amber.opacity(0.32), lineWidth: 1)
                            )
                            .aspectRatio(1, contentMode: .fit)
                            .overlay(
                                Image(systemName: "arrow.up.circle.fill")
                                    .font(.title2)
                                    .foregroundStyle(TSTheme.amber)
                                    .rotationEffect(.degrees(isOdd ? oddAngle : baseAngle))
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 20)
        }
    }

    private func nextRound() {
        let angles: [Double] = [0, 90, 180, 270]
        baseAngle = angles.randomElement() ?? 0
        oddAngle = angles.filter { $0 != baseAngle }.randomElement() ?? 90
        oddIndex = Int.random(in: 0..<16)
        spawnedAt = Date()
    }
}

// ============================================================================
// ARENA 9: FLASH VISUAL MEMORY
// ============================================================================

private struct FlashMemoryArena: View {
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var targets: Set<Int> = []
    @State private var selected: Set<Int> = []
    @State private var showingFlash = true
    @State private var roundStarted = Date()

    var body: some View {
        VStack(spacing: 16) {
            Text(showingFlash ? "Memorize the glowing tiles..." : "Tap the \(targets.count) tiles you saw!")
                .font(.subheadline.bold())
                .foregroundStyle(showingFlash ? TSTheme.emerald : .white)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: 3), spacing: 12) {
                ForEach(0..<9, id: \.self) { idx in
                    let lit = (showingFlash && targets.contains(idx)) || selected.contains(idx)
                    Button {
                        guard !showingFlash, !selected.contains(idx) else { return }
                        if targets.contains(idx) {
                            selected.insert(idx)
                            if selected == targets {
                                onHit(Int(Date().timeIntervalSince(roundStarted) * 1000))
                                Task { await startRound() }
                            } else {
                                SoothingAudioEngine.shared.playSoftChime()
                            }
                        } else {
                            onMiss()
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .fill(lit ? TSTheme.emerald.opacity(0.38) : Color.white.opacity(0.06))
                            .overlay(
                                RoundedRectangle(cornerRadius: 16, style: .continuous)
                                    .stroke(lit ? TSTheme.emerald : Color.white.opacity(0.14), lineWidth: lit ? 2 : 1)
                            )
                            .aspectRatio(1, contentMode: .fit)
                            .overlay(
                                Circle()
                                    .fill(lit ? TSTheme.emerald : Color.clear)
                                    .frame(width: 18, height: 18)
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 28)
        }
        .task { await startRound() }
    }

    private func startRound() async {
        selected = []
        var picked: Set<Int> = []
        while picked.count < 3 { picked.insert(Int.random(in: 0..<9)) }
        targets = picked
        showingFlash = true
        try? await Task.sleep(for: .milliseconds(Int(1150 / speed)))
        showingFlash = false
        roundStarted = Date()
    }
}

// ============================================================================
// ARENA 10: MULTIPLE OBJECT TRACKING (MOT — 6 Elastic Vector Spheres)
// ============================================================================

private struct MOTSphere: Identifiable {
    let id: Int
    var x: CGFloat
    var y: CGFloat
    var vx: CGFloat
    var vy: CGFloat
    let isTarget: Bool
}

private struct MultipleObjectTrackingArena: View {
    let speed: Double
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    enum MOTPhase { case memorize, moving, recall }
    @State private var motPhase: MOTPhase = .memorize
    @State private var spheres: [MOTSphere] = []
    @State private var pickedIDs: Set<Int> = []
    @State private var phaseStarted = Date()

    var body: some View {
        VStack(spacing: 10) {
            Text(
                motPhase == .memorize ? "Memorize the 3 emerald spheres"
                : motPhase == .moving ? "Keep tracking all 3 as they glide..."
                : "Tap the 3 original spheres!"
            )
            .font(.caption.bold())
            .foregroundStyle(motPhase == .recall ? TSTheme.emerald : .white)
            .padding(.top, 10)

            GeometryReader { geo in
                ZStack {
                    ForEach(spheres) { s in
                        let showHighlight = (motPhase == .memorize && s.isTarget) || pickedIDs.contains(s.id)
                        Button {
                            guard motPhase == .recall, !pickedIDs.contains(s.id) else { return }
                            if s.isTarget {
                                pickedIDs.insert(s.id)
                                if pickedIDs.count == 3 {
                                    onHit(Int(Date().timeIntervalSince(phaseStarted) * 1000))
                                    resetRound()
                                } else {
                                    SoothingAudioEngine.shared.playSoftChime()
                                }
                            } else {
                                onMiss()
                            }
                        } label: {
                            if showHighlight {
                                CrispReticleOrb(color: TSTheme.emerald, diameter: 42, showCrosshair: false)
                            } else {
                                Circle()
                                    .fill(
                                        RadialGradient(
                                            colors: [Color.white.opacity(0.35), TSTheme.indigo.opacity(0.5)],
                                            center: .topLeading,
                                            startRadius: 2,
                                            endRadius: 22
                                        )
                                    )
                                    .frame(width: 40, height: 40)
                                    .overlay(Circle().stroke(.white.opacity(0.4), lineWidth: 1.5))
                            }
                        }
                        .buttonStyle(.plain)
                        .position(x: geo.size.width * s.x, y: geo.size.height * s.y)
                    }
                }
            }
        }
        .task {
            resetRound()
            var last = Date()
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(16))
                let now = Date()
                let dt = CGFloat(min(0.04, now.timeIntervalSince(last)))
                last = now
                let elapsed = now.timeIntervalSince(phaseStarted)

                if motPhase == .memorize && elapsed > 1.8 {
                    motPhase = .moving
                    phaseStarted = now
                } else if motPhase == .moving {
                    for i in spheres.indices {
                        spheres[i].x += spheres[i].vx * dt * CGFloat(speed)
                        spheres[i].y += spheres[i].vy * dt * CGFloat(speed)
                        if spheres[i].x < 0.12 || spheres[i].x > 0.88 { spheres[i].vx *= -1 }
                        if spheres[i].y < 0.12 || spheres[i].y > 0.88 { spheres[i].vy *= -1 }
                        spheres[i].x = max(0.12, min(0.88, spheres[i].x))
                        spheres[i].y = max(0.12, min(0.88, spheres[i].y))
                    }
                    if elapsed > 3.6 {
                        motPhase = .recall
                        phaseStarted = now
                    }
                }
            }
        }
    }

    private func resetRound() {
        pickedIDs = []
        motPhase = .memorize
        phaseStarted = Date()
        spheres = (0..<6).map { i in
            let angle = Double.random(in: 0..<(2 * .pi))
            return MOTSphere(
                id: i,
                x: CGFloat.random(in: 0.18...0.82),
                y: CGFloat.random(in: 0.18...0.82),
                vx: CGFloat(cos(angle) * 0.28),
                vy: CGFloat(sin(angle) * 0.28),
                isTarget: i < 3
            )
        }
    }
}

// ============================================================================
// ARENA 11: RAPID MIRROR MATCH (3x3 Constellation Symmetry)
// ============================================================================

private struct MirrorMatchArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var pattern: [Bool] = []
    @State private var correctIsTop: Bool = true
    @State private var decoy: [Bool] = []
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 18) {
            Text("Pick the exact horizontal mirror reflection")
                .font(.caption.bold())
                .foregroundStyle(.secondary)

            HStack(spacing: 18) {
                VStack(spacing: 8) {
                    Text("ORIGINAL").font(.caption2.bold()).foregroundStyle(TSTheme.emerald)
                    miniGrid(pattern, tint: TSTheme.emerald)
                }

                Image(systemName: "arrow.left.and.right")
                    .font(.title3.bold())
                    .foregroundStyle(.secondary)

                VStack(spacing: 12) {
                    Button { choose(isTop: true) } label: {
                        miniGrid(correctIsTop ? mirrored(pattern) : decoy, tint: TSTheme.cyan)
                    }
                    .buttonStyle(.plain)

                    Button { choose(isTop: false) } label: {
                        miniGrid(correctIsTop ? decoy : mirrored(pattern), tint: TSTheme.cyan)
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .onAppear { nextRound() }
    }

    private func miniGrid(_ cells: [Bool], tint: Color) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.fixed(28), spacing: 5), count: 3), spacing: 5) {
            ForEach(0..<9, id: \.self) { idx in
                let lit = idx < cells.count && cells[idx]
                RoundedRectangle(cornerRadius: 7, style: .continuous)
                    .fill(lit ? tint : Color.white.opacity(0.08))
                    .frame(width: 28, height: 28)
                    .overlay(
                        lit ? StarPolygonShape().fill(.white).frame(width: 14, height: 14) : nil
                    )
            }
        }
        .padding(10)
        .background(Color.white.opacity(0.05))
        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(Color.white.opacity(0.14), lineWidth: 1))
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private func mirrored(_ p: [Bool]) -> [Bool] {
        guard p.count == 9 else { return p }
        var out = Array(repeating: false, count: 9)
        for r in 0..<3 {
            for c in 0..<3 {
                out[r * 3 + (2 - c)] = p[r * 3 + c]
            }
        }
        return out
    }

    private func choose(isTop: Bool) {
        if isTop == correctIsTop {
            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
        } else {
            onMiss()
        }
        nextRound()
    }

    private func nextRound() {
        var base = Array(repeating: false, count: 9)
        // Ensure asymmetric pattern so mirror != original
        let picks = Set((0..<9).shuffled().prefix(4))
        for i in picks { base[i] = true }
        if base == mirrored(base) {
            base[0] = true
            base[2] = false
        }
        var d = mirrored(base)
        let flip = Int.random(in: 0..<9)
        d[flip].toggle()
        pattern = base
        decoy = d
        correctIsTop = Bool.random()
        spawnedAt = Date()
    }
}

// ============================================================================
// ARENA 12: COLOR-WORD REFLEX (STROOP)
// ============================================================================

private struct StroopReflexArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    private let palette: [(name: String, color: Color)] = [
        ("EMERALD", TSTheme.emerald),
        ("CYAN", TSTheme.cyan),
        ("AMBER", TSTheme.amber),
        ("ROSE", TSTheme.rose),
    ]

    @State private var wordIdx = 0
    @State private var inkIdx = 1
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 24) {
            Text("Tap the INK COLOR — ignore the word!")
                .font(.caption.bold())
                .foregroundStyle(.secondary)

            Text(palette[wordIdx].name)
                .font(.system(size: 46, weight: .black, design: .rounded))
                .foregroundStyle(palette[inkIdx].color)
                .padding(.vertical, 20)
                .frame(maxWidth: .infinity)
                .background(Color.white.opacity(0.05))
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                .padding(.horizontal, 20)

            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                ForEach(0..<palette.count, id: \.self) { idx in
                    Button {
                        if idx == inkIdx {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                        } else {
                            onMiss()
                        }
                        nextRound()
                    } label: {
                        Text(palette[idx].name)
                            .font(.subheadline.bold())
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 16)
                            .background(palette[idx].color.opacity(0.22))
                            .foregroundStyle(.white)
                            .overlay(
                                RoundedRectangle(cornerRadius: 16, style: .continuous)
                                    .stroke(palette[idx].color, lineWidth: 1.5)
                            )
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 20)
        }
        .onAppear { nextRound() }
    }

    private func nextRound() {
        wordIdx = Int.random(in: 0..<palette.count)
        var ink = Int.random(in: 0..<palette.count)
        while ink == wordIdx { ink = Int.random(in: 0..<palette.count) }
        inkIdx = ink
        spawnedAt = Date()
    }
}

// ============================================================================
// ARENA 13: RAPID SEQUENCE MATRIX (SCHULTE 1 → 9)
// ============================================================================

private struct SequenceMatrixArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    @State private var numbers: [Int] = Array(1...9).shuffled()
    @State private var expected: Int = 1
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 16) {
            Text("Tap in ascending order · Next: \(expected)")
                .font(.subheadline.bold())
                .foregroundStyle(TSTheme.emerald)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: 3), spacing: 12) {
                ForEach(numbers, id: \.self) { num in
                    let done = num < expected
                    Button {
                        if num == expected {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                            spawnedAt = Date()
                            if expected == 9 {
                                expected = 1
                                numbers = Array(1...9).shuffled()
                            } else {
                                expected += 1
                            }
                        } else if !done {
                            onMiss()
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .fill(done ? TSTheme.emerald.opacity(0.18) : Color.white.opacity(0.08))
                            .overlay(
                                RoundedRectangle(cornerRadius: 16, style: .continuous)
                                    .stroke(done ? TSTheme.emerald.opacity(0.5) : Color.white.opacity(0.18), lineWidth: 1.5)
                            )
                            .aspectRatio(1, contentMode: .fit)
                            .overlay(
                                Text("\(num)")
                                    .font(.title.bold().monospacedDigit())
                                    .foregroundStyle(done ? TSTheme.emerald.opacity(0.5) : .white)
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 26)
        }
    }
}

// ============================================================================
// ARENA 14: ISHIHARA CHROMATIC DOT PLATE (Exact 5×7 Digit Masks & CVD Palettes — Matches Web)
// ============================================================================

private struct IshiharaDotPlateArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    private struct DotSpec {
        let cx: CGFloat
        let cy: CGFloat
        let r: CGFloat
        let color: Color
    }

    private struct PlateData {
        let digit: String
        let axisLabel: String
        let choices: [String]
        let dots: [DotSpec]
    }

    private static let digitMasks: [String: [String]] = [
        "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
        "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
        "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
        "6": [".###.", "#....", "####.", "#...#", "#...#", "#...#", ".###."],
        "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
        "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
        "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    ]

    private static let palettes: [(label: String, bg: [Color], fg: [Color])] = [
        ("Red-Green (Protan Axis)",
         [Color(red: 0.435, green: 0.545, blue: 0.294), Color(red: 0.506, green: 0.608, blue: 0.341), Color(red: 0.373, green: 0.471, blue: 0.255), Color(red: 0.580, green: 0.671, blue: 0.392)],
         [Color(red: 0.886, green: 0.420, blue: 0.322), Color(red: 0.843, green: 0.341, blue: 0.259), Color(red: 0.925, green: 0.510, blue: 0.392), Color(red: 0.812, green: 0.306, blue: 0.255)]),
        ("Green-Red (Deutan Axis)",
         [Color(red: 0.780, green: 0.541, blue: 0.251), Color(red: 0.831, green: 0.608, blue: 0.306), Color(red: 0.710, green: 0.471, blue: 0.212), Color(red: 0.875, green: 0.663, blue: 0.349)],
         [Color(red: 0.278, green: 0.651, blue: 0.435), Color(red: 0.345, green: 0.722, blue: 0.494), Color(red: 0.227, green: 0.573, blue: 0.369), Color(red: 0.408, green: 0.769, blue: 0.553)]),
        ("Blue-Yellow (Tritan Axis)",
         [Color(red: 0.376, green: 0.396, blue: 0.784), Color(red: 0.451, green: 0.471, blue: 0.847), Color(red: 0.322, green: 0.341, blue: 0.714), Color(red: 0.514, green: 0.529, blue: 0.878)],
         [Color(red: 0.416, green: 0.784, blue: 0.635), Color(red: 0.525, green: 0.847, blue: 0.561), Color(red: 0.329, green: 0.718, blue: 0.580), Color(red: 0.631, green: 0.871, blue: 0.498)]),
    ]

    @State private var round = 1
    @State private var plate: PlateData = Self.makePlate(round: 1)
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 18) {
            Text("\(plate.axisLabel) · Spot the hidden numeral")
                .font(.caption.bold())
                .foregroundStyle(.secondary)

            Canvas { ctx, size in
                let scale = min(size.width, size.height) / 220.0
                for d in plate.dots {
                    let r = d.r * scale
                    let rect = CGRect(x: d.cx * scale - r, y: d.cy * scale - r, width: r * 2, height: r * 2)
                    ctx.fill(Path(ellipseIn: rect), with: .color(d.color))
                }
            }
            .frame(width: 224, height: 224)
            .background(Circle().fill(Color.white.opacity(0.04)))
            .overlay(Circle().stroke(Color.white.opacity(0.14), lineWidth: 1.5))

            HStack(spacing: 12) {
                ForEach(plate.choices, id: \.self) { opt in
                    Button {
                        if opt == plate.digit {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                        } else {
                            onMiss()
                        }
                        round += 1
                        plate = Self.makePlate(round: round)
                        spawnedAt = Date()
                    } label: {
                        Text(opt)
                            .font(.title3.bold().monospacedDigit())
                            .frame(width: 58, height: 50)
                            .background(Color.white.opacity(0.09))
                            .foregroundStyle(.white)
                            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Color.white.opacity(0.18), lineWidth: 1))
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }

    private static func makePlate(round: Int) -> PlateData {
        let digits = Array(digitMasks.keys).sorted()
        let digit = digits.randomElement() ?? "7"
        let mask = digitMasks[digit]!
        let pal = palettes[(round - 1) % palettes.count]

        var dots: [DotSpec] = []
        let center: CGFloat = 110
        let maxR: CGFloat = 96
        var gx: CGFloat = -90
        while gx <= 90 {
            var gy: CGFloat = -90
            while gy <= 90 {
                let jx = gx + CGFloat.random(in: -3.75...3.75)
                let jy = gy + CGFloat.random(in: -3.75...3.75)
                if hypot(jx, jy) <= maxR - 6 {
                    let col = Int(floor(((jx + 44) / 88) * 5))
                    let row = Int(floor(((jy + 60) / 120) * 7))
                    let isFg = row >= 0 && row < 7 && col >= 0 && col < 5 && Array(mask[row])[col] == "#"
                    let color = isFg ? pal.fg.randomElement()! : pal.bg.randomElement()!
                    dots.append(DotSpec(cx: center + jx, cy: center + jy, r: CGFloat.random(in: 3.6...6.1), color: color))
                }
                gy += 12
            }
            gx += 12
        }

        var choices: Set<String> = [digit]
        while choices.count < 4 {
            choices.insert(digits.randomElement() ?? "8")
        }
        return PlateData(digit: digit, axisLabel: pal.label, choices: Array(choices).shuffled(), dots: dots)
    }
}

// ============================================================================
// ARENA 15: SUBTLE HUE FINDER (4 Named CVD Contrast Axes — Matches Web)
// ============================================================================

private struct SubtleHueFinderArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    private static let axes: [(name: String, baseHue: Double, sat: Double, bri: Double)] = [
        ("Red-Green Contrast", 18.0 / 360.0, 0.64, 0.72),
        ("Olive-Amber Contrast", 78.0 / 360.0, 0.52, 0.70),
        ("Teal-Cyan Contrast", 174.0 / 360.0, 0.58, 0.68),
        ("Blue-Violet Contrast", 235.0 / 360.0, 0.62, 0.78),
    ]

    @State private var round = 1
    @State private var oddIndex: Int = Int.random(in: 0..<16)
    @State private var direction: Double = 1.0
    @State private var spawnedAt = Date()

    var body: some View {
        let axis = Self.axes[(round - 1) % Self.axes.count]
        let deltaDeg = max(10.0, 30.0 - Double(round) * 2.0)
        let oddHue = (axis.baseHue + (deltaDeg / 360.0) * direction + 1.0).truncatingRemainder(dividingBy: 1.0)
        let oddBri = min(0.88, max(0.50, axis.bri + (direction > 0 ? 0.06 : -0.06)))

        VStack(spacing: 16) {
            Text("\(axis.name) · Tap the subtly shifted tile")
                .font(.caption.bold())
                .foregroundStyle(.secondary)

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 4), spacing: 10) {
                ForEach(0..<16, id: \.self) { idx in
                    let isOdd = idx == oddIndex
                    Button {
                        if isOdd {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                            round += 1
                            oddIndex = Int.random(in: 0..<16)
                            direction = Bool.random() ? 1.0 : -1.0
                            spawnedAt = Date()
                        } else {
                            onMiss()
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .fill(Color(hue: isOdd ? oddHue : axis.baseHue, saturation: axis.sat, brightness: isOdd ? oddBri : axis.bri))
                            .aspectRatio(1, contentMode: .fit)
                            .overlay(
                                RoundedRectangle(cornerRadius: 14, style: .continuous)
                                    .stroke(.white.opacity(0.14), lineWidth: 1)
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 20)
        }
    }
}

// ============================================================================
// ARENA 16: CHROMATIC GRADIENT SORT (7 Swatches, 3 CVD Spans — Matches Web)
// ============================================================================

private struct ChromaticGradientSortArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    private static let spans: [(name: String, h1: Double, s1: Double, b1: Double, h2: Double, s2: Double, b2: Double)] = [
        ("Protan Span (Coral → Olive)", 8, 0.70, 0.80, 96, 0.52, 0.68),
        ("Deutan Span (Amber → Emerald)", 38, 0.76, 0.82, 152, 0.58, 0.70),
        ("Tritan Span (Violet → Cyan)", 262, 0.64, 0.82, 186, 0.68, 0.76),
    ]

    @State private var round = 1
    @State private var order: [Int] = [0, 3, 1, 5, 2, 4, 6]
    @State private var selectedSlot: Int? = nil
    @State private var spawnedAt = Date()

    var body: some View {
        let span = Self.spans[(round - 1) % Self.spans.count]

        VStack(spacing: 20) {
            VStack(spacing: 4) {
                Text(span.name)
                    .font(.caption.bold())
                    .foregroundStyle(TSTheme.amber)
                Text("Tap any two unlocked swatches to build a smooth gradient")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
            .padding(.horizontal)

            HStack(spacing: 6) {
                ForEach(0..<7, id: \.self) { slot in
                    let locked = slot == 0 || slot == 6
                    let t = Double(order[slot]) / 6.0
                    let h = (span.h1 + (span.h2 - span.h1) * t) / 360.0
                    let s = span.s1 + (span.s2 - span.s1) * t
                    let b = span.b1 + (span.b2 - span.b1) * t
                    let isSelected = selectedSlot == slot

                    Button {
                        guard !locked else { return }
                        if let first = selectedSlot {
                            if first != slot {
                                order.swapAt(first, slot)
                                selectedSlot = nil
                                if order == [0, 1, 2, 3, 4, 5, 6] {
                                    onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                                    nextRound()
                                } else {
                                    SoothingAudioEngine.shared.playSoftChime()
                                }
                            } else {
                                selectedSlot = nil
                            }
                        } else {
                            selectedSlot = slot
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .fill(Color(hue: h, saturation: s, brightness: b))
                            .frame(height: 118)
                            .overlay(
                                RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .stroke(isSelected ? .white : .white.opacity(0.18), lineWidth: isSelected ? 3 : 1)
                            )
                            .overlay(
                                locked
                                    ? Image(systemName: "lock.fill").font(.caption2).foregroundStyle(.white.opacity(0.85)).padding(.bottom, 8)
                                    : nil,
                                alignment: .bottom
                            )
                            .scaleEffect(isSelected ? 1.06 : 1.0)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 14)
        }
        .onAppear { shuffleMiddle() }
    }

    private func shuffleMiddle() {
        var mid = [1, 2, 3, 4, 5].shuffled()
        while mid == [1, 2, 3, 4, 5] { mid.shuffle() }
        order = [0] + mid + [6]
        selectedSlot = nil
        spawnedAt = Date()
    }

    private func nextRound() {
        round += 1
        shuffleMiddle()
    }
}

// ============================================================================
// ARENA 17: CHROMATIC CAMOUFLAGE HUNT (Exact 4×3 12-Token Vector Mosaic — Matches Web)
// ============================================================================

private struct CamoPolygonShape: Shape {
    let kind: String // "circle", "diamond", "triangle"

    func path(in rect: CGRect) -> Path {
        switch kind {
        case "diamond":
            var p = Path()
            p.move(to: CGPoint(x: rect.midX, y: rect.minY))
            p.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
            p.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
            p.addLine(to: CGPoint(x: rect.minX, y: rect.midY))
            p.closeSubpath()
            return p
        case "triangle":
            var p = Path()
            p.move(to: CGPoint(x: rect.midX, y: rect.minY))
            p.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
            p.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
            p.closeSubpath()
            return p
        default:
            return Path(ellipseIn: rect)
        }
    }
}

private struct CamouflageHuntArena: View {
    let onHit: (Int) -> Void
    let onMiss: () -> Void

    private struct CamoToken: Identifiable {
        let id = UUID()
        let shapeKind: String
        let shapeLabel: String
        let colorLabel: String
        let fill: Color
    }

    private static let camoColors: [(label: String, fill: Color)] = [
        ("Coral", Color(red: 0.878, green: 0.427, blue: 0.345)),  // #e06d58
        ("Olive", Color(red: 0.486, green: 0.604, blue: 0.306)),  // #7c9a4e
        ("Teal", Color(red: 0.235, green: 0.682, blue: 0.639)),   // #3caea3
        ("Indigo", Color(red: 0.424, green: 0.447, blue: 0.796)), // #6c72cb
    ]

    private static let camoShapes: [(kind: String, label: String)] = [
        ("circle", "Circle"),
        ("diamond", "Diamond"),
        ("triangle", "Triangle"),
    ]

    @State private var tokens: [CamoToken] = []
    @State private var targetIdx: Int = 0
    @State private var spawnedAt = Date()

    var body: some View {
        VStack(spacing: 18) {
            if targetIdx < tokens.count {
                let target = tokens[targetIdx]
                Text("Find the \(target.colorLabel) \(target.shapeLabel)")
                    .font(.subheadline.bold())
                    .foregroundStyle(.white)
                    .padding(.horizontal, 18)
                    .padding(.vertical, 9)
                    .background(TSTheme.indigo.opacity(0.24))
                    .overlay(Capsule().stroke(TSTheme.indigo.opacity(0.55), lineWidth: 1))
                    .clipShape(Capsule())
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 10), count: 4), spacing: 10) {
                ForEach(Array(tokens.enumerated()), id: \.element.id) { idx, tok in
                    Button {
                        if idx == targetIdx {
                            onHit(Int(Date().timeIntervalSince(spawnedAt) * 1000))
                            nextRound()
                        } else {
                            onMiss()
                        }
                    } label: {
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .fill(Color.white.opacity(0.055))
                            .overlay(
                                RoundedRectangle(cornerRadius: 16, style: .continuous)
                                    .stroke(Color.white.opacity(0.1), lineWidth: 1)
                            )
                            .aspectRatio(1, contentMode: .fit)
                            .overlay(
                                CamoPolygonShape(kind: tok.shapeKind)
                                    .fill(tok.fill)
                                    .frame(width: 34, height: 34)
                            )
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 16)
        }
        .onAppear { nextRound() }
    }

    private func nextRound() {
        var all: [CamoToken] = []
        for c in Self.camoColors {
            for s in Self.camoShapes {
                all.append(CamoToken(shapeKind: s.kind, shapeLabel: s.label, colorLabel: c.label, fill: c.fill))
            }
        }
        all.shuffle()
        tokens = all
        targetIdx = Int.random(in: 0..<all.count)
        spawnedAt = Date()
    }
}

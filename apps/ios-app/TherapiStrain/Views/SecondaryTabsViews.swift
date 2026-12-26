import StoreKit
import SwiftUI

// ============================================================================
// 1. WEEKLY THERAPY PLAN + DAILY EYE COMFORT CHECK-IN TAB
// ============================================================================

struct PlanAndComfortTabView: View {
    @Environment(AppState.self) private var appState
    @State private var segment: Int = 0
    @State private var selectedDay: WeekdaySlot = .today
    @State private var showDrillPicker = false
    @State private var launchDayPlan = false

    // Comfort Log form state
    @State private var strainScore: Double = 4
    @State private var drynessScore: Double = 4
    @State private var screenHours: Double = 7.5
    @State private var comfortNotes: String = ""
    @State private var savedBanner: String?

    var body: some View {
        NavigationStack {
            ZStack {
                TSBackgroundView()
                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 18) {
                        Picker("Section", selection: $segment) {
                            Text("Weekly Plan").tag(0)
                            Text("Eye Comfort Log").tag(1)
                        }
                        .pickerStyle(.segmented)

                        if segment == 0 {
                            weeklyPlanContent
                        } else {
                            comfortLogContent
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 24)
                }
            }
            .navigationTitle(segment == 0 ? "Weekly Therapy Plan" : "Eye Comfort Log")
            .navigationBarTitleDisplayMode(.large)
            .navigationDestination(isPresented: $launchDayPlan) {
                GuidedRoutinePlayerView(
                    title: "\(selectedDay.fullName) Eye Yoga Plan",
                    drills: appState.drills(for: selectedDay)
                )
            }
            .sheet(isPresented: $showDrillPicker) {
                DayDrillPickerSheet(day: selectedDay)
            }
            .onAppear {
                if let today = appState.todayComfortLog {
                    strainScore = Double(today.eyeStrainScore)
                    drynessScore = Double(today.drynessScore)
                    screenHours = today.screenHours
                    comfortNotes = today.notes
                }
            }
        }
    }

    private var weeklyPlanContent: some View {
        let dayDrills = appState.drills(for: selectedDay)
        let totalSecs = dayDrills.reduce(0) { $0 + $1.defaultDurationSeconds }

        return VStack(alignment: .leading, spacing: 16) {
            // Day Strip
            HStack(spacing: 6) {
                ForEach(WeekdaySlot.allCases) { day in
                    let active = selectedDay == day
                    let count = appState.drills(for: day).count
                    Button {
                        withAnimation(.spring(response: 0.25)) { selectedDay = day }
                    } label: {
                        VStack(spacing: 4) {
                            Text(day.rawValue)
                                .font(.caption2.bold())
                            Text("\(count)")
                                .font(.caption.bold().monospacedDigit())
                                .frame(width: 24, height: 24)
                                .background(active ? Color.black.opacity(0.22) : Color.white.opacity(0.08))
                                .clipShape(Circle())
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 9)
                        .background(active ? AnyShapeStyle(TSTheme.primaryGradient) : AnyShapeStyle(Color.white.opacity(0.05)))
                        .foregroundStyle(active ? .black : .white)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                }
            }

            // Selected Day Summary & Actions
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(selectedDay.fullName.uppercased())
                            .font(.caption2.bold())
                            .tracking(1.1)
                            .foregroundStyle(TSTheme.emerald)
                        Text("\(dayDrills.count) Drills · ~\(max(1, totalSecs / 60)) min")
                            .font(.title3.bold())
                            .foregroundStyle(.white)
                    }
                    Spacer()
                    Button {
                        showDrillPicker = true
                    } label: {
                        Label("Edit", systemImage: "plus.circle.fill")
                            .font(.caption.bold())
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .background(TSTheme.teal.opacity(0.22))
                            .foregroundStyle(TSTheme.emerald)
                            .clipShape(Capsule())
                    }
                }

                if dayDrills.isEmpty {
                    Text("No drills scheduled for \(selectedDay.fullName). Tap Edit to add dynamic vision or blink drills.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .padding(.vertical, 8)
                } else {
                    ForEach(dayDrills) { drill in
                        HStack(spacing: 12) {
                            Image(systemName: drill.symbolName)
                                .foregroundStyle(drill.accentColor)
                                .frame(width: 34, height: 34)
                                .background(drill.accentColor.opacity(0.16))
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            VStack(alignment: .leading, spacing: 2) {
                                Text(drill.name).font(.subheadline.bold()).foregroundStyle(.white)
                                Text("\(drill.badge) · \(drill.defaultDurationSeconds)s")
                                    .font(.caption2).foregroundStyle(.secondary)
                            }
                            Spacer()
                            Button {
                                appState.toggleDrill(drill.id, on: selectedDay)
                            } label: {
                                Image(systemName: "minus.circle.fill")
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .padding(10)
                        .background(Color.white.opacity(0.04))
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                }

                HStack(spacing: 10) {
                    Button {
                        if !dayDrills.isEmpty {
                            launchDayPlan = true
                        }
                    } label: {
                        Label("Start \(selectedDay.rawValue) Routine", systemImage: "play.fill")
                            .font(.subheadline.bold())
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(TSTheme.primaryGradient)
                            .foregroundStyle(.black)
                            .clipShape(Capsule())
                    }
                    .disabled(dayDrills.isEmpty)

                    Button {
                        appState.applyBalancedWeeklyPreset()
                    } label: {
                        Text("Auto-Fill")
                            .font(.caption.bold())
                            .padding(.horizontal, 14)
                            .padding(.vertical, 12)
                            .background(Color.white.opacity(0.08))
                            .foregroundStyle(.white)
                            .clipShape(Capsule())
                    }
                }
            }
            .padding(18)
            .tsGlassCard(cornerRadius: 24, accent: TSTheme.teal)

            // 4 Curated 7-Day Weekly Plan Templates (matching Web /plan)
            VStack(alignment: .leading, spacing: 10) {
                Text("CURATED 7-DAY TEMPLATES")
                    .font(.caption2.bold())
                    .tracking(1.0)
                    .foregroundStyle(.secondary)

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 10) {
                        ForEach(WeeklyPlanPresetTemplate.templates(isPro: appState.isPro)) { tpl in
                            Button {
                                appState.applyWeeklyTemplate(tpl)
                            } label: {
                                VStack(alignment: .leading, spacing: 5) {
                                    Text(tpl.name)
                                        .font(.caption.bold())
                                        .foregroundStyle(.white)
                                    Text(tpl.tagline)
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                        .lineLimit(2)
                                        .multilineTextAlignment(.leading)
                                    Text("Apply Plan →")
                                        .font(.caption2.bold())
                                        .foregroundStyle(tpl.accent)
                                        .padding(.top, 2)
                                }
                                .frame(width: 190, alignment: .leading)
                                .padding(13)
                                .tsGlassCard(cornerRadius: 18, accent: tpl.accent.opacity(0.6))
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
        }
    }

    private var comfortLogContent: some View {
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 16) {
                Text("TODAY'S EYE COMFORT CHECK-IN")
                    .font(.caption2.bold())
                    .tracking(1.1)
                    .foregroundStyle(TSTheme.emerald)

                sliderRow(title: "Eye Fatigue / Strain", value: $strainScore, range: 1...10, step: 1, unit: "/10", tint: TSTheme.amber)
                sliderRow(title: "Dryness / Blink Comfort", value: $drynessScore, range: 1...10, step: 1, unit: "/10", tint: TSTheme.cyan)
                sliderRow(title: "Estimated Screen Time", value: $screenHours, range: 0...16, step: 0.5, unit: " hrs", tint: TSTheme.violet)

                TextField("Notes (e.g., felt relaxed after 20-20-20 breaks)", text: $comfortNotes)
                    .padding(12)
                    .background(Color.white.opacity(0.06))
                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    .font(.caption)

                Button {
                    appState.saveTodayComfortLog(
                        strain: Int(strainScore),
                        dryness: Int(drynessScore),
                        screenHours: screenHours,
                        notes: comfortNotes
                    )
                    savedBanner = "Today's comfort log saved!"
                } label: {
                    Text(appState.todayComfortLog == nil ? "Save Today's Check-In" : "Update Today's Check-In")
                        .font(.subheadline.bold())
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .background(TSTheme.primaryGradient)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                }

                if let savedBanner {
                    Text(savedBanner)
                        .font(.caption.bold())
                        .foregroundStyle(TSTheme.emerald)
                }
            }
            .padding(18)
            .tsGlassCard(cornerRadius: 24, accent: TSTheme.cyan)

            Text("RECENT COMFORT HISTORY")
                .font(.caption2.bold())
                .tracking(1.0)
                .foregroundStyle(.secondary)

            if appState.comfortLogs.isEmpty {
                Text("Log your daily eye strain and screen time above to spot which routines keep your eyes most comfortable.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .padding(18)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .tsGlassCard(cornerRadius: 20)
            } else {
                ForEach(appState.comfortLogs) { log in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(log.dateKey)
                                .font(.subheadline.bold().monospacedDigit())
                                .foregroundStyle(.white)
                            Spacer()
                            Text(String(format: "%.1f hrs screen", log.screenHours))
                                .font(.caption.bold())
                                .foregroundStyle(TSTheme.violet)
                        }
                        HStack(spacing: 14) {
                            Label("Strain \(log.eyeStrainScore)/10", systemImage: "bolt.heart.fill")
                                .foregroundStyle(TSTheme.amber)
                            Label("Dryness \(log.drynessScore)/10", systemImage: "drop.fill")
                                .foregroundStyle(TSTheme.cyan)
                        }
                        .font(.caption2.bold())
                        if !log.notes.isEmpty {
                            Text(log.notes)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(14)
                    .tsGlassCard(cornerRadius: 18)
                }
            }
        }
    }

    private func sliderRow(
        title: String,
        value: Binding<Double>,
        range: ClosedRange<Double>,
        step: Double,
        unit: String,
        tint: Color
    ) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(title).font(.caption.bold()).foregroundStyle(.white)
                Spacer()
                Text(step == 1 ? "\(Int(value.wrappedValue))\(unit)" : String(format: "%.1f%@", value.wrappedValue, unit))
                    .font(.caption.bold().monospacedDigit())
                    .foregroundStyle(tint)
            }
            Slider(value: value, in: range, step: step)
                .tint(tint)
        }
    }
}

private struct DayDrillPickerSheet: View {
    @Environment(AppState.self) private var appState
    @Environment(\.dismiss) private var dismiss
    let day: WeekdaySlot

    var body: some View {
        NavigationStack {
            List(GameSpec.catalog) { spec in
                let selected = (appState.weeklyPlan[day] ?? []).contains(spec.id)
                let locked = spec.isProOnly && !appState.isPro
                Button {
                    if locked {
                        appState.showPaywallSheet = true
                    } else {
                        appState.toggleDrill(spec.id, on: day)
                    }
                } label: {
                    HStack(spacing: 12) {
                        Image(systemName: spec.symbolName)
                            .foregroundStyle(spec.accentColor)
                            .frame(width: 28)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(spec.name).font(.subheadline.bold()).foregroundStyle(.white)
                            Text("\(spec.badge) · \(spec.defaultDurationSeconds)s")
                                .font(.caption2).foregroundStyle(.secondary)
                        }
                        Spacer()
                        if locked {
                            Text("PRO").font(.caption2.bold()).foregroundStyle(TSTheme.amber)
                        } else {
                            Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                                .foregroundStyle(selected ? TSTheme.emerald : .secondary)
                        }
                    }
                }
            }
            .navigationTitle("\(day.fullName) Drills (Max 5)")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }
}

// ============================================================================
// 2. ACTIVITY & HISTORY TAB
// ============================================================================

struct ActivityTabView: View {
    @Environment(AppState.self) private var appState

    var body: some View {
        NavigationStack {
            ZStack {
                TSBackgroundView()
                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 18) {
                        // 2x2 Summary Grid
                        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                            statCard(title: "Today's Training", value: "\(appState.todaySeconds / 60)m \(appState.todaySeconds % 60)s", accent: TSTheme.emerald, icon: "timer")
                            statCard(title: "Current Streak", value: "\(appState.currentStreakDays) days", accent: TSTheme.amber, icon: "flame.fill")
                            statCard(title: "Avg Accuracy", value: appState.averageAccuracyPct.map { "\($0)%" } ?? "—", accent: TSTheme.cyan, icon: "scope")
                            statCard(title: "Avg Reaction", value: appState.averageReactionMs.map { "\($0) ms" } ?? "—", accent: TSTheme.violet, icon: "bolt.fill")
                        }

                        // Recent Training Sessions
                        Text("RECENT TRAINING SESSIONS (\(appState.recentSessions.count))")
                            .font(.caption2.bold())
                            .tracking(1.1)
                            .foregroundStyle(.secondary)

                        if appState.recentSessions.isEmpty {
                            VStack(spacing: 10) {
                                Image(systemName: "chart.line.uptrend.xyaxis")
                                    .font(.title2)
                                    .foregroundStyle(TSTheme.teal)
                                Text("No sessions recorded yet")
                                    .font(.subheadline.bold())
                                    .foregroundStyle(.white)
                                Text("Complete any visual drill to record accuracy, reaction speed, and daily streaks here.")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .multilineTextAlignment(.center)
                            }
                            .frame(maxWidth: .infinity)
                            .padding(26)
                            .tsGlassCard(cornerRadius: 22)
                        } else {
                            LazyVStack(spacing: 10) {
                                ForEach(appState.recentSessions) { s in
                                    HStack(spacing: 12) {
                                        Circle()
                                            .fill(TSTheme.emerald.opacity(0.16))
                                            .frame(width: 40, height: 40)
                                            .overlay(
                                                Image(systemName: GameSpec.byID(s.modeID)?.symbolName ?? "eye.fill")
                                                    .foregroundStyle(TSTheme.emerald)
                                            )
                                        VStack(alignment: .leading, spacing: 3) {
                                            Text(s.title)
                                                .font(.subheadline.bold())
                                                .foregroundStyle(.white)
                                            Text(s.completedAt.formatted(date: .abbreviated, time: .shortened))
                                                .font(.caption2)
                                                .foregroundStyle(.secondary)
                                        }
                                        Spacer()
                                        VStack(alignment: .trailing, spacing: 3) {
                                            Text("\(s.score) pts · \(s.durationSeconds)s")
                                                .font(.caption.bold().monospacedDigit())
                                                .foregroundStyle(TSTheme.emerald)
                                            if let acc = s.accuracyPct {
                                                Text("\(Int(acc.rounded()))% acc" + (s.avgReactionMs.map { " · \($0)ms" } ?? ""))
                                                    .font(.caption2.monospacedDigit())
                                                    .foregroundStyle(.secondary)
                                            }
                                        }
                                    }
                                    .padding(14)
                                    .tsGlassCard(cornerRadius: 18)
                                }
                            }
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 24)
                }
            }
            .navigationTitle("Activity")
        }
    }

    private func statCard(title: String, value: String, accent: Color, icon: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: icon)
                .foregroundStyle(accent)
                .font(.subheadline)
            Text(value)
                .font(.title3.bold().monospacedDigit())
                .foregroundStyle(.white)
            Text(title)
                .font(.caption2)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(15)
        .tsGlassCard(cornerRadius: 20, accent: accent.opacity(0.6))
    }
}

// ============================================================================
// 3. DETAILS OF VISION (INTERACTIVE EYE ANATOMY + RESEARCH LIBRARY)
// ============================================================================

struct DetailsOfVisionTabView: View {
    @Environment(AppState.self) private var appState
    @State private var selectedPart: EyeAnatomyPart = EyeAnatomyPart.allParts[0]
    @State private var selectedCategory: String = "All"
    @State private var searchQuery: String = ""

    private var filteredArticles: [VisionArticleItem] {
        VisionArticleItem.starterLibrary.filter { item in
            let matchesCat = selectedCategory == "All" || item.category == selectedCategory
            let q = searchQuery.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            let matchesQ = q.isEmpty
                || item.title.lowercased().contains(q)
                || item.summary.lowercased().contains(q)
                || item.citation.lowercased().contains(q)
            return matchesCat && matchesQ
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                TSBackgroundView()
                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 20) {
                        // Interactive Eye Anatomy Explorer
                        VStack(alignment: .leading, spacing: 14) {
                            Text("INTERACTIVE HUMAN EYE ANATOMY")
                                .font(.caption2.bold())
                                .tracking(1.1)
                                .foregroundStyle(TSTheme.emerald)

                            EyeCrossSectionVectorDiagram(selectedID: selectedPart.id) { tapped in
                                withAnimation(.spring(response: 0.25)) {
                                    selectedPart = tapped
                                }
                            }
                            .frame(height: 185)

                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 7) {
                                    ForEach(EyeAnatomyPart.allParts) { part in
                                        let active = selectedPart.id == part.id
                                        Button {
                                            withAnimation(.spring(response: 0.25)) { selectedPart = part }
                                        } label: {
                                            Text(part.name.components(separatedBy: " &").first ?? part.name)
                                                .font(.caption2.bold())
                                                .padding(.horizontal, 11)
                                                .padding(.vertical, 6)
                                                .background(active ? part.accent.opacity(0.28) : Color.white.opacity(0.06))
                                                .foregroundStyle(active ? .white : .secondary)
                                                .overlay(Capsule().stroke(active ? part.accent : Color.clear, lineWidth: 1))
                                                .clipShape(Capsule())
                                        }
                                    }
                                }
                            }

                            VStack(alignment: .leading, spacing: 6) {
                                HStack {
                                    Label(selectedPart.name, systemImage: selectedPart.symbol)
                                        .font(.subheadline.bold())
                                        .foregroundStyle(selectedPart.accent)
                                    Spacer()
                                    Text(selectedPart.roleTag)
                                        .font(.caption2.bold())
                                        .foregroundStyle(.secondary)
                                }
                                Text(selectedPart.summary)
                                    .font(.caption)
                                    .foregroundStyle(.white.opacity(0.88))
                                Text("Eye Yoga Tip: \(selectedPart.wellnessTip)")
                                    .font(.caption2)
                                    .foregroundStyle(TSTheme.emerald)
                            }
                            .padding(14)
                            .background(Color.black.opacity(0.28))
                            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .padding(18)
                        .tsGlassCard(cornerRadius: 24, accent: selectedPart.accent)

                        // Playable In-App Vision Science Videos (6 Animated Lessons)
                        InAppVisionVideosSection()

                        // Research Library Search & Category Chips
                        VStack(alignment: .leading, spacing: 12) {
                            Text("PEER-REVIEWED RESEARCH & GUIDES")
                                .font(.caption2.bold())
                                .tracking(1.1)
                                .foregroundStyle(TSTheme.cyan)

                            HStack(spacing: 8) {
                                Image(systemName: "magnifyingglass").foregroundStyle(.secondary)
                                TextField("Search papers, authors, blink, 20-20-20...", text: $searchQuery)
                                    .font(.caption)
                            }
                            .padding(11)
                            .background(Color.white.opacity(0.06))
                            .clipShape(Capsule())

                            ScrollView(.horizontal, showsIndicators: false) {
                                HStack(spacing: 7) {
                                    ForEach(VisionArticleItem.categories, id: \.self) { cat in
                                        let active = selectedCategory == cat
                                        Button {
                                            selectedCategory = cat
                                        } label: {
                                            Text(cat)
                                                .font(.caption2.bold())
                                                .padding(.horizontal, 12)
                                                .padding(.vertical, 6)
                                                .background(active ? TSTheme.teal.opacity(0.32) : Color.white.opacity(0.06))
                                                .foregroundStyle(active ? .white : .secondary)
                                                .clipShape(Capsule())
                                        }
                                    }
                                }
                            }
                        }

                        // Articles List
                        LazyVStack(spacing: 12) {
                            ForEach(filteredArticles) { article in
                                let locked = article.isProOnly && !appState.isPro
                                VStack(alignment: .leading, spacing: 8) {
                                    HStack {
                                        Text(article.category.uppercased())
                                            .font(.caption2.bold())
                                            .foregroundStyle(TSTheme.emerald)
                                        Spacer()
                                        if article.isProOnly {
                                            Text(locked ? "PRO LOCKED" : "PRO")
                                                .font(.system(size: 9, weight: .black))
                                                .padding(.horizontal, 7)
                                                .padding(.vertical, 2)
                                                .background(TSTheme.amber.opacity(0.2))
                                                .foregroundStyle(TSTheme.amber)
                                                .clipShape(Capsule())
                                        }
                                    }
                                    Text(article.title)
                                        .font(.headline)
                                        .foregroundStyle(.white)
                                    Text(article.summary)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)

                                    if locked {
                                        Button("Unlock Full Pro Research Paper →") {
                                            appState.showPaywallSheet = true
                                        }
                                        .font(.caption.bold())
                                        .foregroundStyle(TSTheme.amber)
                                        .padding(.top, 2)
                                    } else {
                                        VStack(alignment: .leading, spacing: 4) {
                                            ForEach(article.keyTakeaways, id: \.self) { tip in
                                                HStack(alignment: .top, spacing: 6) {
                                                    Text("•").foregroundStyle(TSTheme.emerald)
                                                    Text(tip).font(.caption2).foregroundStyle(.white.opacity(0.84))
                                                }
                                            }
                                        }
                                        .padding(.top, 2)
                                    }

                                    Text("\(article.citation) (\(article.year))")
                                        .font(.caption2)
                                        .foregroundStyle(TSTheme.teal.opacity(0.85))
                                }
                                .padding(16)
                                .tsGlassCard(cornerRadius: 20, accent: article.isProOnly ? TSTheme.amber.opacity(0.5) : nil)
                            }
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 24)
                }
            }
            .navigationTitle("Details of Vision")
        }
    }
}

/// Crisp vector human eye cross-section rendered with native SwiftUI Canvas + tappable glowing hotspots.
private struct EyeCrossSectionVectorDiagram: View {
    let selectedID: String
    let onSelect: (EyeAnatomyPart) -> Void

    private let hotspots: [(id: String, x: CGFloat, y: CGFloat)] = [
        ("tear_film", 0.14, 0.50),
        ("cornea", 0.22, 0.42),
        ("iris", 0.30, 0.36),
        ("lens", 0.38, 0.50),
        ("muscles", 0.55, 0.17),
        ("retina", 0.72, 0.50),
        ("optic_nerve", 0.88, 0.54),
    ]

    var body: some View {
        GeometryReader { geo in
            ZStack {
                Canvas { ctx, size in
                    let cy = size.height * 0.52
                    let globeCenter = CGPoint(x: size.width * 0.53, y: cy)
                    let r = min(size.height * 0.38, size.width * 0.27)

                    // Extraocular muscles top & bottom ribbons
                    var topMuscle = Path()
                    topMuscle.move(to: CGPoint(x: globeCenter.x - r * 0.25, y: cy - r * 0.92))
                    topMuscle.addQuadCurve(
                        to: CGPoint(x: size.width * 0.88, y: cy - r * 0.72),
                        control: CGPoint(x: size.width * 0.68, y: cy - r * 1.15)
                    )
                    ctx.stroke(topMuscle, with: .color(TSTheme.violet.opacity(0.65)), style: StrokeStyle(lineWidth: 7, lineCap: .round))

                    var botMuscle = Path()
                    botMuscle.move(to: CGPoint(x: globeCenter.x - r * 0.25, y: cy + r * 0.92))
                    botMuscle.addQuadCurve(
                        to: CGPoint(x: size.width * 0.88, y: cy + r * 0.72),
                        control: CGPoint(x: size.width * 0.68, y: cy + r * 1.15)
                    )
                    ctx.stroke(botMuscle, with: .color(TSTheme.violet.opacity(0.45)), style: StrokeStyle(lineWidth: 7, lineCap: .round))

                    // Optic nerve stalk
                    var nerve = Path()
                    nerve.move(to: CGPoint(x: globeCenter.x + r * 0.92, y: cy - 8))
                    nerve.addLine(to: CGPoint(x: size.width * 0.93, y: cy + 4))
                    nerve.addLine(to: CGPoint(x: size.width * 0.93, y: cy + 20))
                    nerve.addLine(to: CGPoint(x: globeCenter.x + r * 0.88, y: cy + 12))
                    nerve.closeSubpath()
                    ctx.fill(nerve, with: .color(TSTheme.indigo.opacity(0.5)))

                    // Eyeball globe (sclera + inner retina arc)
                    let globeRect = CGRect(x: globeCenter.x - r, y: globeCenter.y - r, width: r * 2, height: r * 2)
                    ctx.fill(Path(ellipseIn: globeRect), with: .color(Color.white.opacity(0.06)))
                    ctx.stroke(Path(ellipseIn: globeRect), with: .color(Color.white.opacity(0.32)), lineWidth: 2)

                    // Inner retina golden-rose crescent
                    var retinaArc = Path()
                    retinaArc.addArc(center: globeCenter, radius: r * 0.86, startAngle: .degrees(-68), endAngle: .degrees(68), clockwise: false)
                    ctx.stroke(retinaArc, with: .color(TSTheme.rose.opacity(0.85)), style: StrokeStyle(lineWidth: 4, lineCap: .round))

                    // Corneal dome bulging forward on the left
                    var cornea = Path()
                    cornea.addArc(
                        center: CGPoint(x: globeCenter.x - r * 0.72, y: cy),
                        radius: r * 0.56,
                        startAngle: .degrees(118),
                        endAngle: .degrees(242),
                        clockwise: false
                    )
                    ctx.stroke(cornea, with: .color(TSTheme.emerald), style: StrokeStyle(lineWidth: 3.5, lineCap: .round))

                    // Crystalline lens oval
                    let lensRect = CGRect(x: globeCenter.x - r * 0.62, y: cy - r * 0.34, width: r * 0.28, height: r * 0.68)
                    ctx.fill(Path(ellipseIn: lensRect), with: .color(TSTheme.amber.opacity(0.34)))
                    ctx.stroke(Path(ellipseIn: lensRect), with: .color(TSTheme.amber), lineWidth: 1.8)
                }

                // Tappable crisp hotspot dots
                ForEach(hotspots, id: \.id) { spot in
                    if let part = EyeAnatomyPart.allParts.first(where: { $0.id == spot.id }) {
                        let active = selectedID == part.id
                        Button {
                            onSelect(part)
                        } label: {
                            ZStack {
                                if active {
                                    Circle()
                                        .stroke(part.accent.opacity(0.7), lineWidth: 2)
                                        .frame(width: 28, height: 28)
                                }
                                Circle()
                                    .fill(part.accent)
                                    .frame(width: active ? 14 : 11, height: active ? 14 : 11)
                                    .overlay(Circle().stroke(.white, lineWidth: 1.5))
                                    .shadow(color: part.accent.opacity(0.8), radius: 5)
                            }
                        }
                        .position(x: geo.size.width * spot.x, y: geo.size.height * spot.y)
                    }
                }
            }
        }
        .background(Color.black.opacity(0.25))
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}

// ============================================================================
// 4. SETTINGS TAB
// ============================================================================

struct SettingsTabView: View {
    @Environment(AppState.self) private var appState
    @State private var confirmDelete = false
    @State private var statusMessage: String?
    @State private var voiceOn = SoothingAudioEngine.shared.voiceEnabled
    @State private var musicOn = SoothingAudioEngine.shared.musicEnabled

    var body: some View {
        @Bindable var state = appState
        NavigationStack {
            Form {
                Section("Account") {
                    if appState.isSignedIn {
                        LabeledContent("Name", value: appState.displayName)
                        if let email = appState.emailAddress {
                            LabeledContent("Email", value: email)
                        }
                        if let phone = appState.phoneNumber, !phone.isEmpty {
                            LabeledContent("Phone", value: phone)
                        }
                        Button {
                            Task { await appState.syncFromSupabase() }
                        } label: {
                            HStack {
                                Label(
                                    appState.isSyncingCloud ? "Syncing with Cloud..." : "Sync Cloud Data Now",
                                    systemImage: "arrow.triangle.2.circlepath"
                                )
                                Spacer()
                                if let synced = appState.lastSyncedAt {
                                    Text(synced.formatted(date: .omitted, time: .shortened))
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                        .disabled(appState.isSyncingCloud)
                        Button("Compare & Manage Pro Plans") { appState.showPaywallSheet = true }
                        Button("Sign Out", role: .destructive) { appState.signOut() }
                    } else {
                        Button("Sign In / Create Free Account") { appState.showAuthSheet = true }
                    }
                }

                Section("Training & Audio Preferences") {
                    Stepper("Daily Goal: \(state.dailyGoalMinutes) min", value: $state.dailyGoalMinutes, in: 1...30)
                    Picker("Default Speed", selection: $state.preferredSpeed) {
                        ForEach(SpeedPreset.allCases) { preset in
                            Text(preset.label).tag(preset)
                        }
                    }
                    Toggle("Voice Coach (Close / Open Eye Cues)", isOn: $voiceOn)
                        .onChange(of: voiceOn) { _, v in SoothingAudioEngine.shared.voiceEnabled = v }
                    Toggle("Soothing Spa Ambient Music", isOn: $musicOn)
                        .onChange(of: musicOn) { _, v in SoothingAudioEngine.shared.musicEnabled = v }
                }

                Section("General Wellness & Privacy") {
                    Text("TherapiStrain is a general wellness & eye-ergonomics companion for dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits. Not a medical device. All optional ARKit coaching runs 100% on-device with zero video stored or uploaded.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Link("Privacy Policy", destination: AppConfig.privacyPolicyURL)
                    Link("Terms & Wellness Notice", destination: AppConfig.termsURL)
                    Link("Support", destination: AppConfig.supportURL)
                }

                if appState.isSignedIn {
                    Section("Danger Zone") {
                        Button("Delete Account Permanently", role: .destructive) {
                            confirmDelete = true
                        }
                    }
                }

                if let statusMessage {
                    Section {
                        Text(statusMessage).font(.caption).foregroundStyle(TSTheme.emerald)
                    }
                }
            }
            .navigationTitle("Settings")
            .alert("Delete Account Permanently?", isPresented: $confirmDelete) {
                Button("Cancel", role: .cancel) {}
                Button("Delete Permanently", role: .destructive) {
                    Task {
                        do {
                            try await appState.deleteAccountPermanently()
                            statusMessage = "Account permanently deleted."
                        } catch {
                            statusMessage = error.localizedDescription
                        }
                    }
                }
            } message: {
                Text("This permanently erases your TherapiStrain profile, streaks, favorites, and workout history.")
            }
        }
    }
}

// ============================================================================
// 5. PRO COMPARISON, STOREKIT 2 BUY PLANS & GUIDED COACHING RECORDINGS SHEET
// ============================================================================

struct ProPaywallSheetView: View {
    @Environment(AppState.self) private var appState
    @Environment(\.dismiss) private var dismiss

    @State private var selectedPlanID: String = AppConfig.productYearly
    @State private var playingRecordingID: String? = nil
    @State private var recordingStepIndex: Int = 0

    var body: some View {
        NavigationStack {
            ZStack {
                TSBackgroundView()
                ScrollView(showsIndicators: false) {
                    VStack(spacing: 20) {
                        // Hero Header
                        VStack(spacing: 8) {
                            HStack(spacing: 6) {
                                Image(systemName: "crown.fill")
                                    .foregroundStyle(TSTheme.amber)
                                Text(appState.isPro ? "THERAPISTRAIN PRO ACTIVE" : "THERAPISTRAIN PRO PLANS")
                                    .font(.caption2.bold())
                                    .tracking(1.1)
                                    .foregroundStyle(TSTheme.amber)
                            }
                            .padding(.horizontal, 12)
                            .padding(.vertical, 6)
                            .background(TSTheme.amber.opacity(0.16))
                            .clipShape(Capsule())

                            Text(appState.isPro ? "All Pro Features Unlocked" : "Upgrade to TherapiStrain Pro")
                                .font(.title2.bold())
                                .foregroundStyle(.white)

                            Text("Unlock all 7 Pro dynamic & color-contrast drills, Pro Reflex 1.7× speed, guided coaching audio recordings, Pro vision videos, and full peer-reviewed research.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .multilineTextAlignment(.center)
                        }

                        if let msg = appState.storeKit.statusMessage {
                            Text(msg)
                                .font(.caption.bold())
                                .foregroundStyle(TSTheme.emerald)
                                .multilineTextAlignment(.center)
                                .padding(12)
                                .frame(maxWidth: .infinity)
                                .background(TSTheme.emerald.opacity(0.14))
                                .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(TSTheme.emerald.opacity(0.4), lineWidth: 1))
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }

                        // 3 Interactive Pro Pricing Cards with Live Buy Buttons
                        VStack(spacing: 12) {
                            ForEach(ProPlanOption.tiers) { tier in
                                let isCurrent = appState.storeKit.activePlanID == tier.id || appState.cloudActivePlanTier == tier.id
                                let isSelected = selectedPlanID == tier.id
                                let priceStr = appState.storeKit.displayPrice(for: tier)

                                VStack(alignment: .leading, spacing: 12) {
                                    HStack(alignment: .top) {
                                        VStack(alignment: .leading, spacing: 3) {
                                            if let badge = tier.badge {
                                                Text(badge)
                                                    .font(.system(size: 9, weight: .black))
                                                    .tracking(0.6)
                                                    .padding(.horizontal, 8)
                                                    .padding(.vertical, 3)
                                                    .background(tier.isPopular ? TSTheme.proGradient : TSTheme.primaryGradient)
                                                    .foregroundStyle(.black)
                                                    .clipShape(Capsule())
                                            }
                                            Text(tier.name)
                                                .font(.headline.bold())
                                                .foregroundStyle(.white)
                                            Text(tier.sublabel)
                                                .font(.caption2)
                                                .foregroundStyle(.secondary)
                                        }
                                        Spacer()
                                        VStack(alignment: .trailing, spacing: 1) {
                                            Text(priceStr)
                                                .font(.title2.bold().monospacedDigit())
                                                .foregroundStyle(tier.isPopular ? TSTheme.amber : TSTheme.emerald)
                                            Text(tier.cadence)
                                                .font(.caption2)
                                                .foregroundStyle(.secondary)
                                        }
                                    }

                                    VStack(alignment: .leading, spacing: 5) {
                                        ForEach(tier.highlights, id: \.self) { bullet in
                                            HStack(alignment: .top, spacing: 6) {
                                                Image(systemName: "checkmark.circle.fill")
                                                    .font(.caption2)
                                                    .foregroundStyle(TSTheme.emerald)
                                                    .padding(.top, 2)
                                                Text(bullet)
                                                    .font(.caption2)
                                                    .foregroundStyle(.white.opacity(0.86))
                                            }
                                        }
                                    }

                                    Button {
                                        selectedPlanID = tier.id
                                        Task {
                                            await appState.storeKit.purchasePlan(tier)
                                        }
                                    } label: {
                                        HStack(spacing: 6) {
                                            if appState.storeKit.isPurchasing && isSelected {
                                                ProgressView().tint(.black)
                                            }
                                            Text(
                                                isCurrent
                                                    ? "Current Active Plan ✓"
                                                    : "Unlock \(tier.name) (\(priceStr))"
                                            )
                                            .font(.subheadline.bold())
                                        }
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 12)
                                        .background(
                                            isCurrent
                                                ? AnyShapeStyle(Color.white.opacity(0.14))
                                                : AnyShapeStyle(tier.isPopular ? TSTheme.proGradient : TSTheme.primaryGradient)
                                        )
                                        .foregroundStyle(isCurrent ? TSTheme.emerald : .black)
                                        .clipShape(Capsule())
                                    }
                                    .disabled(appState.storeKit.isPurchasing || isCurrent)
                                }
                                .padding(16)
                                .tsGlassCard(
                                    cornerRadius: 22,
                                    accent: tier.isPopular ? TSTheme.amber : (isCurrent ? TSTheme.emerald : TSTheme.teal.opacity(0.5))
                                )
                            }
                        }

                        // Restore Purchases + Debug Reset (Simulator only)
                        HStack(spacing: 16) {
                            Button("Restore Purchases") {
                                Task { await appState.storeKit.restorePurchases() }
                            }
                            .font(.footnote.bold())
                            .foregroundStyle(TSTheme.teal)

                            #if DEBUG
                            if appState.isPro {
                                Button("Test Free Tier") {
                                    appState.storeKit.resetDebugPro()
                                }
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                            }
                            #endif
                        }

                        // Pro Guided Coaching Audio Recordings (Matches Web /pro)
                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                Text("GUIDED COACHING RECORDINGS")
                                    .font(.caption2.bold())
                                    .tracking(1.1)
                                    .foregroundStyle(TSTheme.emerald)
                                Spacer()
                                Text(appState.isPro ? "Unlocked" : "Pro Feature")
                                    .font(.caption2.bold())
                                    .foregroundStyle(appState.isPro ? TSTheme.emerald : TSTheme.amber)
                            }

                            ForEach(CoachingRecordingItem.library) { rec in
                                let isPlaying = playingRecordingID == rec.id
                                VStack(alignment: .leading, spacing: 8) {
                                    HStack(spacing: 12) {
                                        Button {
                                            toggleRecording(rec)
                                        } label: {
                                            Circle()
                                                .fill(appState.isPro ? TSTheme.emerald.opacity(0.2) : TSTheme.amber.opacity(0.16))
                                                .frame(width: 42, height: 42)
                                                .overlay(
                                                    Image(systemName: !appState.isPro ? "lock.fill" : (isPlaying ? "stop.fill" : "play.fill"))
                                                        .foregroundStyle(appState.isPro ? TSTheme.emerald : TSTheme.amber)
                                                )
                                        }
                                        .buttonStyle(.plain)

                                        VStack(alignment: .leading, spacing: 3) {
                                            Text(rec.title)
                                                .font(.subheadline.bold())
                                                .foregroundStyle(.white)
                                            Text("\(rec.category) · \(rec.durationLabel)")
                                                .font(.caption2)
                                                .foregroundStyle(.secondary)
                                        }
                                        Spacer()
                                    }

                                    Text(rec.summary)
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)

                                    if isPlaying, recordingStepIndex < rec.scriptSteps.count {
                                        VStack(alignment: .leading, spacing: 6) {
                                            ProgressView(value: Double(recordingStepIndex + 1), total: Double(rec.scriptSteps.count))
                                                .tint(TSTheme.emerald)
                                            Text("Coach: \"\(rec.scriptSteps[recordingStepIndex])\"")
                                                .font(.caption2.italic())
                                                .foregroundStyle(TSTheme.emerald)
                                        }
                                        .padding(10)
                                        .background(Color.black.opacity(0.3))
                                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                    }
                                }
                                .padding(14)
                                .tsGlassCard(cornerRadius: 18, accent: isPlaying ? TSTheme.emerald : nil)
                            }
                        }

                        // Full 8-Row Free vs Pro Comparison Table
                        VStack(spacing: 0) {
                            HStack {
                                Text("FEATURE COMPARISON").font(.caption2.bold()).foregroundStyle(.secondary)
                                Spacer()
                                Text("FREE").font(.caption2.bold()).foregroundStyle(.secondary).frame(width: 70)
                                Text("PRO").font(.caption2.bold()).foregroundStyle(TSTheme.amber).frame(width: 96)
                            }
                            .padding(.horizontal, 14)
                            .padding(.vertical, 10)
                            .background(Color.white.opacity(0.06))

                            ForEach(ProComparisonItem.rows) { row in
                                Divider().overlay(Color.white.opacity(0.06))
                                HStack {
                                    Text(row.feature)
                                        .font(.caption)
                                        .foregroundStyle(.white)
                                    Spacer()
                                    Text(row.freeValue)
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                        .frame(width: 70)
                                    Text(row.proValue)
                                        .font(.caption2.bold())
                                        .foregroundStyle(TSTheme.emerald)
                                        .frame(width: 96)
                                }
                                .padding(.horizontal, 14)
                                .padding(.vertical, 9)
                            }
                        }
                        .tsGlassCard(cornerRadius: 20, accent: TSTheme.amber.opacity(0.45))

                        HStack(spacing: 18) {
                            Link("Privacy Policy", destination: AppConfig.privacyPolicyURL)
                            Link("Terms & Wellness Notice", destination: AppConfig.termsURL)
                        }
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                        .padding(.top, 4)
                    }
                    .padding(18)
                }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") {
                        stopRecording()
                        dismiss()
                    }
                }
            }
            .task {
                async let storeLoad: Void = appState.storeKit.loadProducts()
                async let cloudSync: Void = appState.syncFromSupabase()
                _ = await (storeLoad, cloudSync)
            }
            .onDisappear {
                stopRecording()
            }
        }
    }

    private func toggleRecording(_ rec: CoachingRecordingItem) {
        guard appState.isPro else { return }
        if playingRecordingID == rec.id {
            stopRecording()
            return
        }
        stopRecording()
        playingRecordingID = rec.id
        recordingStepIndex = 0
        SoothingAudioEngine.shared.startAmbient(for: .ergonomics)

        Task {
            for idx in rec.scriptSteps.indices {
                guard playingRecordingID == rec.id else { return }
                recordingStepIndex = idx
                SoothingAudioEngine.shared.speakCalm(rec.scriptSteps[idx])
                try? await Task.sleep(for: .seconds(7))
            }
            if playingRecordingID == rec.id {
                stopRecording()
            }
        }
    }

    private func stopRecording() {
        playingRecordingID = nil
        SoothingAudioEngine.shared.stopVoice()
        SoothingAudioEngine.shared.stopAmbient()
    }
}

// ============================================================================
// IN-APP PLAYABLE VISION SCIENCE VIDEOS (6 Animated Vector Lessons)
// ============================================================================

struct InAppVisionVideosSection: View {
    @Environment(AppState.self) private var appState
    @State private var selectedLesson: VisionVideoLesson = VisionVideoLesson.library[0]
    @State private var isPlaying = false
    @State private var chapterIdx = 0
    @State private var voiceNarration = true

    var body: some View {
        let locked = selectedLesson.isProOnly && !appState.isPro
        let chapter = selectedLesson.chapters[min(chapterIdx, selectedLesson.chapters.count - 1)]

        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("PLAYABLE IN-APP VISION VIDEOS (6)")
                    .font(.caption2.bold())
                    .tracking(1.1)
                    .foregroundStyle(TSTheme.emerald)
                Spacer()
                Button {
                    voiceNarration.toggle()
                    if !voiceNarration { SoothingAudioEngine.shared.stopVoice() }
                } label: {
                    Label(voiceNarration ? "Voice On" : "Muted", systemImage: voiceNarration ? "speaker.wave.2.fill" : "speaker.slash.fill")
                        .font(.caption2.bold())
                        .foregroundStyle(voiceNarration ? TSTheme.emerald : .secondary)
                }
            }

            // Video Selector Pills
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(VisionVideoLesson.library) { lesson in
                        let active = selectedLesson.id == lesson.id
                        Button {
                            stopVideo()
                            selectedLesson = lesson
                            chapterIdx = 0
                        } label: {
                            HStack(spacing: 5) {
                                if lesson.isProOnly && !appState.isPro {
                                    Image(systemName: "lock.fill").font(.system(size: 9))
                                } else {
                                    Image(systemName: "play.circle.fill").font(.caption2)
                                }
                                Text(lesson.category)
                                    .font(.caption2.bold())
                            }
                            .padding(.horizontal, 11)
                            .padding(.vertical, 7)
                            .background(active ? lesson.accent.opacity(0.28) : Color.white.opacity(0.06))
                            .foregroundStyle(active ? .white : (lesson.isProOnly && !appState.isPro ? TSTheme.amber : .secondary))
                            .overlay(Capsule().stroke(active ? lesson.accent : Color.clear, lineWidth: 1))
                            .clipShape(Capsule())
                        }
                    }
                }
            }

            // Animated Retina Vector Stage
            ZStack {
                if locked {
                    VStack(spacing: 10) {
                        Image(systemName: "crown.fill")
                            .font(.title)
                            .foregroundStyle(TSTheme.amber)
                        Text(selectedLesson.title)
                            .font(.subheadline.bold())
                            .foregroundStyle(.white)
                            .multilineTextAlignment(.center)
                        Button("Unlock Pro Vision Video →") {
                            appState.showPaywallSheet = true
                        }
                        .font(.caption.bold())
                        .padding(.horizontal, 16)
                        .padding(.vertical, 9)
                        .background(TSTheme.proGradient)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                    }
                    .padding(20)
                } else {
                    TimelineView(.animation(minimumInterval: 1.0 / 30.0)) { timeline in
                        let t = isPlaying ? timeline.date.timeIntervalSinceReferenceDate : Double(chapterIdx) * 1.4
                        VisionLessonVectorStage(lessonID: selectedLesson.id, accent: selectedLesson.accent, phase: t)
                    }
                }
            }
            .frame(height: 156)
            .frame(maxWidth: .infinity)
            .background(Color.black.opacity(0.32))
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))

            if !locked {
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(selectedLesson.title)
                                .font(.subheadline.bold())
                                .foregroundStyle(.white)
                            Text(chapter.heading)
                                .font(.caption2.bold())
                                .foregroundStyle(selectedLesson.accent)
                        }
                        Spacer()
                        Button {
                            if isPlaying {
                                stopVideo()
                            } else {
                                playVideo()
                            }
                        } label: {
                            Label(isPlaying ? "Pause" : "Play", systemImage: isPlaying ? "pause.fill" : "play.fill")
                                .font(.caption.bold())
                                .padding(.horizontal, 14)
                                .padding(.vertical, 8)
                                .background(TSTheme.primaryGradient)
                                .foregroundStyle(.black)
                                .clipShape(Capsule())
                        }
                    }

                    Text(chapter.caption)
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.86))

                    // 4 Chapter Dots / Scrubbers
                    HStack(spacing: 6) {
                        ForEach(0..<selectedLesson.chapters.count, id: \.self) { i in
                            Button {
                                chapterIdx = i
                                if isPlaying && voiceNarration {
                                    SoothingAudioEngine.shared.speakCalm(selectedLesson.chapters[i].caption)
                                }
                            } label: {
                                Capsule()
                                    .fill(i == chapterIdx ? selectedLesson.accent : Color.white.opacity(0.16))
                                    .frame(height: 5)
                            }
                        }
                    }
                }
            }
        }
        .padding(18)
        .tsGlassCard(cornerRadius: 24, accent: selectedLesson.accent.opacity(0.7))
        .onDisappear { stopVideo() }
    }

    private func playVideo() {
        isPlaying = true
        let lesson = selectedLesson
        Task {
            for idx in chapterIdx..<lesson.chapters.count {
                guard isPlaying && selectedLesson.id == lesson.id else { return }
                chapterIdx = idx
                if voiceNarration {
                    SoothingAudioEngine.shared.speakCalm(lesson.chapters[idx].caption)
                }
                try? await Task.sleep(for: .seconds(6))
            }
            if selectedLesson.id == lesson.id {
                isPlaying = false
            }
        }
    }

    private func stopVideo() {
        isPlaying = false
        SoothingAudioEngine.shared.stopVoice()
    }
}

private struct VisionLessonVectorStage: View {
    let lessonID: String
    let accent: Color
    let phase: Double

    var body: some View {
        Canvas { ctx, size in
            let cx = size.width * 0.5
            let cy = size.height * 0.5

            switch lessonID {
            case "light_journey":
                // Animated photon rays refracting through cornea & lens to fovea
                let globeR = size.height * 0.36
                let globeC = CGPoint(x: size.width * 0.62, y: cy)
                ctx.stroke(Path(ellipseIn: CGRect(x: globeC.x - globeR, y: globeC.y - globeR, width: globeR * 2, height: globeR * 2)), with: .color(.white.opacity(0.28)), lineWidth: 2)
                for offset in [-26.0, 0.0, 26.0] {
                    var ray = Path()
                    ray.move(to: CGPoint(x: 20, y: cy + offset))
                    ray.addLine(to: CGPoint(x: globeC.x - globeR * 0.55, y: cy + offset * 0.7))
                    ray.addLine(to: CGPoint(x: globeC.x + globeR * 0.92, y: cy))
                    ctx.stroke(ray, with: .color(accent.opacity(0.65)), lineWidth: 2)

                    let progress = (phase * 0.55).truncatingRemainder(dividingBy: 1.0)
                    let px = 20 + (globeC.x + globeR * 0.92 - 20) * progress
                    let py = (cy + offset) * (1 - progress) + cy * progress
                    ctx.fill(Path(ellipseIn: CGRect(x: px - 4, y: py - 4, width: 8, height: 8)), with: .color(.white))
                }

            case "ciliary_20_20_20":
                // Breathing lens flattening as gaze shifts 20+ ft away
                let relax = 0.5 + 0.5 * sin(phase * 1.4)
                let lensW = 24 + (1 - relax) * 18
                let lensH = 74 + relax * 18
                let lensRect = CGRect(x: cx - lensW / 2, y: cy - lensH / 2, width: lensW, height: lensH)
                ctx.fill(Path(ellipseIn: lensRect), with: .color(accent.opacity(0.32)))
                ctx.stroke(Path(ellipseIn: lensRect), with: .color(accent), lineWidth: 2.5)
                let haloR = 38 + relax * 28
                ctx.stroke(Path(ellipseIn: CGRect(x: cx - haloR, y: cy - haloR, width: haloR * 2, height: haloR * 2)), with: .color(accent.opacity(0.35)), style: StrokeStyle(lineWidth: 2, dash: [5, 6]))

            case "tear_film_blink":
                // Smooth eyelid closing and spreading luminous teal tear wave
                let open = max(0.08, 0.54 + 0.46 * sin(phase * 1.8))
                let eyeRect = CGRect(x: cx - 72, y: cy - 36, width: 144, height: 72)
                let almond = EyeAlmondShape(openness: open).path(in: eyeRect)
                ctx.fill(almond, with: .color(TSTheme.cyan.opacity(0.24)))
                ctx.stroke(almond, with: .color(accent), lineWidth: 2.5)
                if open > 0.25 {
                    ctx.fill(Path(ellipseIn: CGRect(x: cx - 16, y: cy - 16, width: 32, height: 32)), with: .color(TSTheme.teal))
                    ctx.fill(Path(ellipseIn: CGRect(x: cx - 7, y: cy - 7, width: 14, height: 14)), with: .color(.black))
                }

            case "color_cones":
                // L (red), M (green), S (blue) chromatic waveform curves
                let cols: [Color] = [TSTheme.rose, TSTheme.emerald, TSTheme.cyan]
                for (i, col) in cols.enumerated() {
                    var wave = Path()
                    for x in stride(from: 20.0, through: Double(size.width - 20), by: 4) {
                        let norm = (x - 20) / Double(size.width - 40)
                        let y = cy + sin(norm * 8 + phase * 1.6 + Double(i) * 1.4) * 32
                        if x == 20 { wave.move(to: CGPoint(x: x, y: y)) } else { wave.addLine(to: CGPoint(x: x, y: y)) }
                    }
                    ctx.stroke(wave, with: .color(col.opacity(0.85)), lineWidth: 2.8)
                }

            default:
                // Smooth pursuit / binocular dual-orbit convergence animation
                let rx = size.width * 0.30
                let ry = size.height * 0.28
                var track = Path()
                for i in 0...80 {
                    let a = Double(i) / 80.0 * 2 * .pi
                    let p = CGPoint(x: cx + CGFloat(sin(a)) * rx, y: cy + CGFloat(sin(a * 2)) * ry)
                    if i == 0 { track.move(to: p) } else { track.addLine(to: p) }
                }
                ctx.stroke(track, with: .color(.white.opacity(0.18)), style: StrokeStyle(lineWidth: 1.5, dash: [4, 6]))
                let ox = cx + CGFloat(sin(phase * 1.5)) * rx
                let oy = cy + CGFloat(sin(phase * 3.0)) * ry
                ctx.fill(Path(ellipseIn: CGRect(x: ox - 11, y: oy - 11, width: 22, height: 22)), with: .color(accent))
                if lessonID == "binocular_fusion" {
                    let ox2 = cx - CGFloat(sin(phase * 1.5)) * rx
                    let oy2 = cy - CGFloat(sin(phase * 3.0)) * ry
                    ctx.fill(Path(ellipseIn: CGRect(x: ox2 - 11, y: oy2 - 11, width: 22, height: 22)), with: .color(TSTheme.cyan))
                }
            }
        }
    }
}

// ============================================================================
// 6. EMAIL + PASSWORD AUTH SHEET (PHONE OPTIONAL)
// ============================================================================

struct PhoneAuthSheetView: View {
    @Environment(AppState.self) private var appState
    @Environment(\.dismiss) private var dismiss

    @State private var isSignUp = false
    @State private var displayName = ""
    @State private var email = ""
    @State private var password = ""
    @State private var optionalPhone = ""
    @State private var loading = false
    @State private var errorMessage: String?
    @State private var infoMessage: String?

    var body: some View {
        NavigationStack {
            Form {
                if let reason = appState.authPromptReason {
                    Section {
                        Text(reason).font(.caption).foregroundStyle(TSTheme.emerald)
                    }
                }

                Section {
                    Picker("Mode", selection: $isSignUp) {
                        Text("Sign In").tag(false)
                        Text("Create Account").tag(true)
                    }
                    .pickerStyle(.segmented)
                    .onChange(of: isSignUp) { _, _ in
                        errorMessage = nil
                        infoMessage = nil
                    }

                    if isSignUp {
                        TextField("Full Name", text: $displayName)
                    }

                    TextField("Email Address (you@example.com)", text: $email)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()

                    SecureField(
                        isSignUp ? "Password (min 8 characters)" : "Password",
                        text: $password
                    )

                    if isSignUp {
                        TextField("Phone Number (Optional)", text: $optionalPhone)
                            .keyboardType(.phonePad)
                    }
                }

                if let errorMessage {
                    Section {
                        Text(errorMessage).font(.caption).foregroundStyle(.red)
                    }
                }

                if let infoMessage {
                    Section {
                        Text(infoMessage).font(.caption).foregroundStyle(TSTheme.emerald)
                    }
                }

                Section {
                    Button(
                        loading
                            ? "Please wait..."
                            : (isSignUp ? "Create Free Account" : "Sign In")
                    ) {
                        Task { await submit() }
                    }
                    .disabled(
                        loading ||
                        email.trimmingCharacters(in: .whitespaces).isEmpty ||
                        password.isEmpty
                    )
                }
            }
            .navigationTitle(isSignUp ? "Create Free Account" : "Sign In")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
        }
    }

    private func submit() async {
        loading = true
        errorMessage = nil
        infoMessage = nil
        defer { loading = false }

        let cleanEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)
        do {
            if isSignUp {
                guard displayName.trimmingCharacters(in: .whitespaces).count >= 2 else {
                    errorMessage = "Please enter your name (at least 2 characters)."
                    return
                }
                guard password.count >= 8 else {
                    errorMessage = "Password must be at least 8 characters."
                    return
                }
                let signedInNow = try await appState.signUpWithEmailPassword(
                    name: displayName,
                    email: cleanEmail,
                    password: password,
                    optionalPhone: optionalPhone.isEmpty ? nil : optionalPhone
                )
                if signedInNow {
                    dismiss()
                } else {
                    infoMessage = "Account created! Check \(cleanEmail) to confirm your email, then sign in."
                }
            } else {
                try await appState.signInWithEmailPassword(
                    email: cleanEmail,
                    password: password
                )
                dismiss()
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

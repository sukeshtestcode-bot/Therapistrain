import SwiftUI

struct WorkoutsHomeView: View {
    @Environment(AppState.self) private var appState
    var onOpenSettings: () -> Void = {}

    @State private var selectedTab: WorkoutTab = .regular
    @State private var showDailyRoutine = false
    @State private var searchText = ""

    private var filteredGames: [GameSpec] {
        let base: [GameSpec]
        switch selectedTab {
        case .regular:
            base = GameSpec.catalog.filter { !$0.isProOnly && $0.category == .visualGame }
        case .pro:
            base = GameSpec.catalog.filter { $0.isProOnly }
        case .color:
            base = GameSpec.catalog.filter { $0.category == .colorVision }
        case .recovery:
            base = GameSpec.catalog.filter { $0.category == .ergonomics }
        case .favorites:
            guard appState.isSignedIn else { return [] }
            base = appState.favoriteGameIDs.compactMap { GameSpec.byID($0) }
        }

        let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !q.isEmpty else { return base }
        return base.filter {
            $0.name.lowercased().contains(q)
                || $0.tagline.lowercased().contains(q)
                || $0.badge.lowercased().contains(q)
        }
    }

    private func tabCount(_ tab: WorkoutTab) -> Int {
        switch tab {
        case .regular: return GameSpec.catalog.filter { !$0.isProOnly && $0.category == .visualGame }.count
        case .pro: return GameSpec.catalog.filter { $0.isProOnly }.count
        case .color: return GameSpec.catalog.filter { $0.category == .colorVision }.count
        case .recovery: return GameSpec.catalog.filter { $0.category == .ergonomics }.count
        case .favorites: return appState.isSignedIn ? appState.favoriteGameIDs.count : 0
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                TSBackgroundView()

                ScrollView(showsIndicators: false) {
                    VStack(alignment: .leading, spacing: 18) {
                        topHeaderBar
                        heroProgressCard
                        quickSpeedStrip
                        categoryTabsStrip
                        sectionSubheader
                        gamesListSection
                    }
                    .padding(.horizontal, 16)
                    .padding(.top, 10)
                    .padding(.bottom, 28)
                }
            }
            .navigationDestination(isPresented: $showDailyRoutine) {
                GuidedRoutinePlayerView(
                    title: "3-Minute Daily Eye Yoga",
                    drills: GameSpec.dailyWorkoutIDs.compactMap { GameSpec.byID($0) }
                )
            }
        }
    }

    // MARK: - Top Header (Single Animated Logo + Profile Dropdown Menu)

    private var topHeaderBar: some View {
        HStack(alignment: .center, spacing: 10) {
            TherapiStrainLogoView(animateEye: true, showSubtitle: true)
            Spacer()

            if appState.isSignedIn {
                Menu {
                    Section(appState.emailAddress ?? appState.displayName) {
                        Button {
                            onOpenSettings()
                        } label: {
                            Label("Settings & Preferences", systemImage: "gearshape")
                        }
                        Button {
                            appState.showPaywallSheet = true
                        } label: {
                            Label(appState.isPro ? "TherapiStrain Pro Active" : "Compare Pro Plans", systemImage: "crown.fill")
                        }
                    }
                    Divider()
                    Button(role: .destructive) {
                        appState.signOut()
                    } label: {
                        Label("Sign Out", systemImage: "rectangle.portrait.and.arrow.right")
                    }
                } label: {
                    HStack(spacing: 6) {
                        Circle()
                            .fill(TSTheme.primaryGradient)
                            .frame(width: 24, height: 24)
                            .overlay(
                                Text(String(appState.displayName.prefix(1)).uppercased())
                                    .font(.caption2.bold())
                                    .foregroundStyle(.black)
                            )
                        Text(appState.displayName.components(separatedBy: " ").first ?? appState.displayName)
                            .font(.caption.bold())
                            .foregroundStyle(.white)
                            .lineLimit(1)
                        Image(systemName: "chevron.down")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(.secondary)
                    }
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .tsGlassCard(cornerRadius: 20, accent: appState.isPro ? TSTheme.amber : TSTheme.teal)
                }
            } else {
                Button {
                    appState.authPromptReason = nil
                    appState.showAuthSheet = true
                } label: {
                    HStack(spacing: 5) {
                        Image(systemName: "person.crop.circle.badge.plus")
                            .font(.caption)
                        Text("Sign In")
                            .font(.caption.bold())
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(TSTheme.primaryGradient)
                    .foregroundStyle(.black)
                    .clipShape(Capsule())
                }
            }
        }
    }

    // MARK: - Hero Progress Ring & 3-Min Daily Workout Card

    private var heroProgressCard: some View {
        VStack(spacing: 16) {
            HStack(spacing: 18) {
                // Razor-sharp Retina vector progress ring with soft glow
                ZStack {
                    Circle()
                        .stroke(Color.white.opacity(0.08), lineWidth: 9)

                    Circle()
                        .trim(from: 0, to: max(0.03, appState.dailyGoalProgress))
                        .stroke(
                            AngularGradient(
                                colors: [TSTheme.emerald, TSTheme.teal, TSTheme.cyan, TSTheme.emerald],
                                center: .center
                            ),
                            style: StrokeStyle(lineWidth: 9, lineCap: .round)
                        )
                        .rotationEffect(.degrees(-90))
                        .shadow(color: TSTheme.emerald.opacity(0.45), radius: 6)
                        .animation(.easeOut(duration: 0.45), value: appState.dailyGoalProgress)

                    VStack(spacing: 1) {
                        Text("\(Int(appState.dailyGoalProgress * 100))%")
                            .font(.system(size: 19, weight: .bold, design: .rounded).monospacedDigit())
                            .foregroundStyle(.white)
                        Text("Goal")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                }
                .frame(width: 86, height: 86)

                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        Text("TODAY'S PROGRESS")
                            .font(.caption2.bold())
                            .tracking(1.0)
                            .foregroundStyle(TSTheme.emerald)
                        if appState.isPro {
                            Text("PRO")
                                .font(.system(size: 9, weight: .black))
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(TSTheme.proGradient)
                                .foregroundStyle(.black)
                                .clipShape(Capsule())
                        }
                    }

                    Text("\(appState.todaySeconds / 60)m \(appState.todaySeconds % 60)s")
                        .font(.system(size: 26, weight: .bold, design: .rounded).monospacedDigit())
                        .foregroundStyle(.white)

                    HStack(spacing: 12) {
                        Label("\(appState.currentStreakDays)d streak", systemImage: "flame.fill")
                            .foregroundStyle(TSTheme.amber)
                        Label("\(appState.dailyGoalMinutes)m goal", systemImage: "target")
                            .foregroundStyle(.secondary)
                    }
                    .font(.caption2.bold())
                }

                Spacer(minLength: 0)
            }

            HStack(spacing: 10) {
                Button {
                    if !appState.isSignedIn {
                        appState.authPromptReason = "Play Teleportation Saccades free as a guest, or sign in for the full 3-Minute Guided Daily Workout."
                        appState.showAuthSheet = true
                    } else {
                        showDailyRoutine = true
                    }
                } label: {
                    HStack(spacing: 8) {
                        Image(systemName: "play.fill")
                            .font(.caption.bold())
                        Text("Start 3-Min Daily Workout")
                            .font(.subheadline.bold())
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(TSTheme.primaryGradient)
                    .foregroundStyle(.black)
                    .clipShape(Capsule())
                }

                Button {
                    appState.showPaywallSheet = true
                } label: {
                    HStack(spacing: 4) {
                        Image(systemName: "crown.fill")
                            .font(.caption)
                        Text(appState.isPro ? "Pro Hub" : "Buy Pro")
                            .font(.caption.bold())
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 12)
                    .background(TSTheme.amber.opacity(0.16))
                    .foregroundStyle(TSTheme.amber)
                    .overlay(Capsule().stroke(TSTheme.amber.opacity(0.4), lineWidth: 1))
                    .clipShape(Capsule())
                }
            }
        }
        .padding(18)
        .tsGlassCard(cornerRadius: 24, accent: TSTheme.teal)
    }

    // MARK: - Speed Preset Quick Strip

    private var quickSpeedStrip: some View {
        HStack(spacing: 8) {
            Label("Speed", systemImage: "gauge.with.needle.fill")
                .font(.caption2.bold())
                .foregroundStyle(.secondary)

            ScrollView(.horizontal, showsIndicators: false) {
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
                            HStack(spacing: 3) {
                                if locked {
                                    Image(systemName: "lock.fill").font(.system(size: 8))
                                }
                                Text(preset.shortLabel)
                                    .font(.caption2.bold().monospacedDigit())
                            }
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(active ? TSTheme.teal.opacity(0.32) : Color.white.opacity(0.06))
                            .foregroundStyle(active ? .white : (locked ? TSTheme.amber : .secondary))
                            .overlay(
                                Capsule().stroke(
                                    active ? TSTheme.emerald.opacity(0.75) : Color.white.opacity(0.08),
                                    lineWidth: 1
                                )
                            )
                            .clipShape(Capsule())
                        }
                    }
                }
            }
        }
    }

    // MARK: - 5 Workout Category Tabs

    private var categoryTabsStrip: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(WorkoutTab.allCases) { tab in
                    let active = selectedTab == tab
                    Button {
                        withAnimation(.spring(response: 0.28, dampingFraction: 0.85)) {
                            selectedTab = tab
                        }
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: tab.symbol)
                                .font(.caption2.bold())
                                .foregroundStyle(
                                    tab == .favorites ? TSTheme.rose :
                                    tab == .pro ? TSTheme.amber :
                                    (active ? .black : TSTheme.emerald)
                                )
                            Text(tab.rawValue)
                                .font(.caption.bold())
                            Text("\(tabCount(tab))")
                                .font(.system(size: 10, weight: .bold).monospacedDigit())
                                .padding(.horizontal, 5)
                                .padding(.vertical, 1.5)
                                .background(active ? Color.black.opacity(0.2) : Color.white.opacity(0.09))
                                .clipShape(Capsule())
                        }
                        .padding(.horizontal, 13)
                        .padding(.vertical, 9)
                        .background(
                            active
                                ? AnyShapeStyle(tab == .pro ? TSTheme.proGradient : TSTheme.primaryGradient)
                                : AnyShapeStyle(Color.white.opacity(0.06))
                        )
                        .foregroundStyle(active ? .black : .white.opacity(0.82))
                        .clipShape(Capsule())
                    }
                }
            }
        }
    }

    private var sectionSubheader: some View {
        HStack {
            Text(sectionTitle)
                .font(.footnote.bold())
                .foregroundStyle(.white.opacity(0.9))
            Spacer()
            if !appState.isSignedIn && selectedTab == .regular {
                Text("1 Free Guest Drill")
                    .font(.caption2.bold())
                    .foregroundStyle(TSTheme.emerald)
            }
        }
    }

    private var sectionTitle: String {
        switch selectedTab {
        case .regular: return "Dynamic Visual Training (12 Drills)"
        case .pro: return "Pro Exclusive Vision & Color Suite (7 Drills)"
        case .color: return "Color Vision & Chromatic Contrast (5 Drills)"
        case .recovery: return "Calm Screen Recovery & Blink Ergonomics"
        case .favorites: return "Your Pinned Favorite Drills"
        }
    }

    // MARK: - Games List / Favorites Gate

    @ViewBuilder
    private var gamesListSection: some View {
        if selectedTab == .favorites && !appState.isSignedIn {
            VStack(spacing: 14) {
                Circle()
                    .fill(TSTheme.rose.opacity(0.18))
                    .frame(width: 58, height: 58)
                    .overlay(
                        Image(systemName: "heart.fill")
                            .font(.title2)
                            .foregroundStyle(TSTheme.rose)
                    )
                Text("Sign in to save Favorites")
                    .font(.headline)
                    .foregroundStyle(.white)
                Text("Pin your favorite dynamic vision, color contrast, and screen recovery drills so they stay one tap away.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                Button {
                    appState.authPromptReason = "Sign in or create a free account to unlock your Favorites tab."
                    appState.showAuthSheet = true
                } label: {
                    Text("Sign In / Create Free Account")
                        .font(.subheadline.bold())
                        .padding(.horizontal, 22)
                        .padding(.vertical, 11)
                        .background(TSTheme.primaryGradient)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                }
            }
            .frame(maxWidth: .infinity)
            .padding(26)
            .tsGlassCard(cornerRadius: 24, accent: TSTheme.rose)
        } else if filteredGames.isEmpty {
            VStack(spacing: 10) {
                Image(systemName: "heart")
                    .font(.title2)
                    .foregroundStyle(.secondary)
                Text("No favorites yet")
                    .font(.subheadline.bold())
                    .foregroundStyle(.white)
                Text("Tap the heart icon on any drill card to pin it here.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity)
            .padding(26)
            .tsGlassCard(cornerRadius: 22)
        } else {
            VStack(spacing: 12) {
                if selectedTab == .pro && !appState.isPro {
                    Button {
                        appState.showPaywallSheet = true
                    } label: {
                        HStack(spacing: 12) {
                            Image(systemName: "crown.fill")
                                .font(.title2)
                                .foregroundStyle(TSTheme.amber)
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Unlock TherapiStrain Pro")
                                    .font(.subheadline.bold())
                                    .foregroundStyle(.white)
                                Text("All 7 Pro drills, 1.7× speed, coaching audio & research")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            Text("Buy Pro →")
                                .font(.caption.bold())
                                .padding(.horizontal, 12)
                                .padding(.vertical, 7)
                                .background(TSTheme.proGradient)
                                .foregroundStyle(.black)
                                .clipShape(Capsule())
                        }
                        .padding(14)
                        .tsGlassCard(cornerRadius: 20, accent: TSTheme.amber)
                    }
                    .buttonStyle(.plain)
                }

                LazyVStack(spacing: 11) {
                    ForEach(filteredGames) { game in
                        gameRow(game)
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func gameRow(_ game: GameSpec) -> some View {
        let lockedByLogin = !appState.isSignedIn && !game.isGuestFree
        let lockedByPro = game.isProOnly && !appState.isPro

        Group {
            if lockedByLogin {
                Button {
                    appState.authPromptReason = "Play Teleportation Saccades free as a guest, or sign in to unlock \(game.name) and 20+ more drills."
                    appState.showAuthSheet = true
                } label: {
                    cardContent(game, statusText: "Sign In", isLocked: true)
                }
            } else if lockedByPro {
                Button {
                    appState.showPaywallSheet = true
                } label: {
                    cardContent(game, statusText: "PRO", isLocked: true)
                }
            } else {
                NavigationLink {
                    DrillPlayerView(spec: game)
                } label: {
                    cardContent(game, statusText: "\(game.defaultDurationSeconds)s", isLocked: false)
                }
            }
        }
        .buttonStyle(.plain)
    }

    private func cardContent(_ game: GameSpec, statusText: String, isLocked: Bool) -> some View {
        let accent = game.isProOnly ? TSTheme.amber : game.accentColor
        return HStack(spacing: 14) {
            ZStack {
                RoundedRectangle(cornerRadius: 15, style: .continuous)
                    .fill(accent.opacity(0.16))
                    .overlay(
                        RoundedRectangle(cornerRadius: 15, style: .continuous)
                            .stroke(accent.opacity(0.35), lineWidth: 1)
                    )
                Image(systemName: game.symbolName)
                    .font(.system(size: 19, weight: .semibold))
                    .foregroundStyle(accent)
            }
            .frame(width: 48, height: 48)

            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    Text(game.name)
                        .font(.subheadline.bold())
                        .foregroundStyle(.white)
                        .lineLimit(1)

                    if game.isGuestFree && !appState.isSignedIn {
                        Text("FREE")
                            .font(.system(size: 9, weight: .black))
                            .padding(.horizontal, 6)
                            .padding(.vertical, 2)
                            .background(TSTheme.emerald.opacity(0.22))
                            .foregroundStyle(TSTheme.emerald)
                            .clipShape(Capsule())
                    }
                }

                Text(game.tagline)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)

                HStack(spacing: 6) {
                    Text(game.badge.uppercased())
                        .font(.system(size: 9, weight: .bold))
                        .tracking(0.6)
                        .foregroundStyle(accent.opacity(0.95))

                    Text("·")
                        .foregroundStyle(.secondary)

                    Text(statusText)
                        .font(.system(size: 10, weight: .bold).monospacedDigit())
                        .foregroundStyle(isLocked ? accent : .secondary)
                }
            }

            Spacer(minLength: 4)

            Button {
                appState.toggleFavorite(for: game)
            } label: {
                Image(systemName: appState.isFavorite(game.id) ? "heart.fill" : "heart")
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(appState.isFavorite(game.id) ? TSTheme.rose : .white.opacity(0.38))
                    .frame(width: 36, height: 36)
                    .background(Color.white.opacity(0.05))
                    .clipShape(Circle())
            }
        }
        .padding(13)
        .tsGlassCard(cornerRadius: 20, accent: isLocked ? nil : accent.opacity(0.6))
    }
}

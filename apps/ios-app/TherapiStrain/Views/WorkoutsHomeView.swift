import SwiftUI

struct WorkoutsHomeView: View {
    @Environment(AppState.self) private var appState
    @State private var selectedTab: WorkoutTab = .regular

    private var filteredGames: [GameSpec] {
        switch selectedTab {
        case .regular:
            return GameSpec.catalog.filter { !$0.isProOnly && $0.category == .visualGame }
        case .pro:
            return GameSpec.catalog.filter { $0.isProOnly }
        case .color:
            return GameSpec.catalog.filter { $0.category == .colorVision }
        case .recovery:
            return GameSpec.catalog.filter { $0.category == .ergonomics }
        case .favorites:
            guard appState.isSignedIn else { return [] }
            return appState.favoriteGameIDs.compactMap { id in
                GameSpec.catalog.first { $0.id == id }
            }
        }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    // Header with single animated main logo
                    HStack {
                        TherapiStrainLogoView(animateEye: true, showSubtitle: true)
                        Spacer()
                        Button {
                            if appState.isSignedIn {
                                appState.showPaywallSheet = true
                            } else {
                                appState.authPromptReason = nil
                                appState.showAuthSheet = true
                            }
                        } label: {
                            Text(appState.isSignedIn ? (appState.isPro ? "PRO" : "★ Go Pro") : "Sign In")
                                .font(.caption.bold())
                                .padding(.horizontal, 12)
                                .padding(.vertical, 7)
                                .background(appState.isPro ? Color.mint.opacity(0.2) : Color.teal.opacity(0.22))
                                .foregroundStyle(appState.isPro ? .mint : .teal)
                                .clipShape(Capsule())
                        }
                    }

                    // Today's Progress Ring + Streak Hero Card
                    HStack(spacing: 18) {
                        ZStack {
                            Circle()
                                .stroke(Color.white.opacity(0.1), lineWidth: 8)
                            Circle()
                                .trim(from: 0, to: appState.dailyGoalProgress)
                                .stroke(
                                    LinearGradient(colors: [.mint, .teal, .cyan], startPoint: .topLeading, endPoint: .bottomTrailing),
                                    style: StrokeStyle(lineWidth: 8, lineCap: .round)
                                )
                                .rotationEffect(.degrees(-90))
                            VStack(spacing: 1) {
                                Text("\(Int(appState.dailyGoalProgress * 100))%")
                                    .font(.headline.bold().monospacedDigit())
                                    .foregroundStyle(.white)
                                Text("Goal")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .frame(width: 82, height: 82)

                        VStack(alignment: .leading, spacing: 6) {
                            Text("TODAY'S PROGRESS")
                                .font(.caption2.bold())
                                .foregroundStyle(.teal)
                            Text("\(appState.todaySeconds / 60)m \(appState.todaySeconds % 60)s")
                                .font(.title3.bold().monospacedDigit())
                                .foregroundStyle(.white)
                            Text("Streak: \(appState.currentStreakDays)d · Best: \(appState.longestStreakDays)d")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                    }
                    .padding(18)
                    .background(Color.white.opacity(0.05))
                    .overlay(RoundedRectangle(cornerRadius: 22).stroke(Color.white.opacity(0.08)))
                    .clipShape(RoundedRectangle(cornerRadius: 22))

                    // 5-Tab Picker: Regular, Pro, Color, Recovery, Favorites
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(WorkoutTab.allCases) { tab in
                                Button {
                                    selectedTab = tab
                                } label: {
                                    HStack(spacing: 5) {
                                        if tab == .favorites {
                                            Image(systemName: "heart.fill").font(.caption2)
                                        }
                                        Text(tab.rawValue)
                                            .font(.caption.bold())
                                    }
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 9)
                                    .background(selectedTab == tab ? Color.teal.opacity(0.28) : Color.white.opacity(0.06))
                                    .foregroundStyle(selectedTab == tab ? .white : .secondary)
                                    .clipShape(Capsule())
                                }
                            }
                        }
                    }

                    // Games Grid or Favorites Sign-In Gate
                    if selectedTab == .favorites && !appState.isSignedIn {
                        VStack(spacing: 12) {
                            Image(systemName: "heart.fill")
                                .font(.title)
                                .foregroundStyle(.pink)
                            Text("Sign in or sign up to save Favorites")
                                .font(.headline)
                                .foregroundStyle(.white)
                            Text("Pin your favorite dynamic vision, color contrast, and screen recovery drills here.")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .multilineTextAlignment(.center)
                            Button("Sign In / Create Account") {
                                appState.authPromptReason = "Sign in or create a free account to unlock your Favorites tab."
                                appState.showAuthSheet = true
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(.teal)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(24)
                        .background(Color.white.opacity(0.04))
                        .clipShape(RoundedRectangle(cornerRadius: 22))
                    } else if filteredGames.isEmpty {
                        Text("Tap the ♥ button on any drill to pin it to Favorites.")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity)
                            .padding(24)
                            .background(Color.white.opacity(0.04))
                            .clipShape(RoundedRectangle(cornerRadius: 20))
                    } else {
                        LazyVStack(spacing: 12) {
                            ForEach(filteredGames) { game in
                                gameRow(game)
                            }
                        }
                    }
                }
                .padding()
            }
            .background(Color(red: 0.02, green: 0.04, blue: 0.08).ignoresSafeArea())
        }
    }

    @ViewBuilder
    private func gameRow(_ game: GameSpec) -> some View {
        let lockedByLogin = !appState.isSignedIn && !game.isGuestFree
        let lockedByPro = game.isProOnly && !appState.isPro

        Group {
            if lockedByLogin {
                Button {
                    appState.authPromptReason = "Play Teleportation Saccades free as a guest, or sign in to unlock \(game.name)."
                    appState.showAuthSheet = true
                } label: { cardContent(game, statusText: "Sign In") }
            } else if lockedByPro {
                Button {
                    appState.showPaywallSheet = true
                } label: { cardContent(game, statusText: "Pro") }
            } else {
                NavigationLink {
                    DrillPlayerView(spec: game)
                } label: {
                    cardContent(game, statusText: "\(game.defaultDurationSeconds)s")
                }
            }
        }
        .buttonStyle(.plain)
    }

    private func cardContent(_ game: GameSpec, statusText: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: game.symbolName)
                .font(.title3)
                .foregroundStyle(game.isProOnly ? .yellow : .mint)
                .frame(width: 44, height: 44)
                .background((game.isProOnly ? Color.yellow : Color.teal).opacity(0.16))
                .clipShape(RoundedRectangle(cornerRadius: 14))

            VStack(alignment: .leading, spacing: 3) {
                HStack(spacing: 6) {
                    Text(game.name)
                        .font(.subheadline.bold())
                        .foregroundStyle(.white)
                    Text(statusText)
                        .font(.caption2.bold())
                        .padding(.horizontal, 7)
                        .padding(.vertical, 2)
                        .background(Color.white.opacity(0.08))
                        .foregroundStyle(game.isProOnly ? .yellow : .teal)
                        .clipShape(Capsule())
                }
                Text(game.tagline)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }

            Spacer()

            Button {
                appState.toggleFavorite(for: game)
            } label: {
                Image(systemName: appState.isFavorite(game.id) ? "heart.fill" : "heart")
                    .foregroundStyle(appState.isFavorite(game.id) ? .pink : .secondary)
                    .padding(8)
            }
        }
        .padding(14)
        .background(Color.white.opacity(0.05))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(Color.white.opacity(0.08)))
        .clipShape(RoundedRectangle(cornerRadius: 18))
    }
}

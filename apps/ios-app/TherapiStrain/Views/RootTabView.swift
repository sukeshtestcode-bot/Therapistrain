import SwiftUI

/// Shared atmospheric dark-glass backdrop used across all 5 tabs.
struct TSBackgroundView: View {
    var body: some View {
        ZStack {
            LinearGradient(
                colors: [TSTheme.bgTop, TSTheme.bgBottom],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            Circle()
                .fill(TSTheme.teal.opacity(0.14))
                .frame(width: 340, height: 340)
                .blur(radius: 95)
                .offset(x: -130, y: -280)
                .allowsHitTesting(false)

            Circle()
                .fill(TSTheme.indigo.opacity(0.12))
                .frame(width: 300, height: 300)
                .blur(radius: 90)
                .offset(x: 150, y: 260)
                .allowsHitTesting(false)
        }
    }
}

/// Crisp dark-glass card surface modifier with smooth top-edge specular border.
struct TSGlassCardModifier: ViewModifier {
    var cornerRadius: CGFloat = 22
    var accent: Color? = nil

    func body(content: Content) -> some View {
        content
            .background(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .fill(TSTheme.cardElevated.opacity(0.72))
            )
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(
                        LinearGradient(
                            colors: [
                                (accent ?? .white).opacity(accent == nil ? 0.16 : 0.35),
                                Color.white.opacity(0.04),
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 1
                    )
            )
    }
}

extension View {
    func tsGlassCard(cornerRadius: CGFloat = 22, accent: Color? = nil) -> some View {
        modifier(TSGlassCardModifier(cornerRadius: cornerRadius, accent: accent))
    }
}

struct RootTabView: View {
    @Environment(AppState.self) private var appState
    @State private var selectedRootTab: Int = 0

    var body: some View {
        @Bindable var state = appState

        TabView(selection: $selectedRootTab) {
            WorkoutsHomeView(onOpenSettings: { selectedRootTab = 4 })
                .tabItem { Label("Workouts", systemImage: "eye.circle.fill") }
                .tag(0)

            PlanAndComfortTabView()
                .tabItem { Label("Plan", systemImage: "calendar.badge.checkmark") }
                .tag(1)

            ActivityTabView()
                .tabItem { Label("Activity", systemImage: "chart.bar.fill") }
                .tag(2)

            DetailsOfVisionTabView()
                .tabItem { Label("Vision", systemImage: "book.pages.fill") }
                .tag(3)

            SettingsTabView()
                .tabItem { Label("Settings", systemImage: "gearshape.fill") }
                .tag(4)
        }
        .tint(TSTheme.emerald)
        .sheet(isPresented: $state.showAuthSheet) {
            PhoneAuthSheetView()
        }
        .sheet(isPresented: $state.showPaywallSheet) {
            ProPaywallSheetView()
        }
        .fullScreenCover(isPresented: Binding(
            get: { !appState.acceptedWellnessDisclaimer },
            set: { if !$0 { appState.acceptedWellnessDisclaimer = true } }
        )) {
            WellnessDisclaimerView {
                appState.acceptedWellnessDisclaimer = true
            }
        }
    }
}

private struct WellnessDisclaimerView: View {
    let onAccept: () -> Void

    var body: some View {
        ZStack {
            TSBackgroundView()
            VStack(alignment: .leading, spacing: 22) {
                Spacer()
                TherapiStrainLogoView(animateEye: true, showSubtitle: true)
                Text("FIRST-LAUNCH WELLNESS NOTICE")
                    .font(.caption.bold())
                    .tracking(1.2)
                    .foregroundStyle(TSTheme.emerald)

                Text("TherapiStrain is a general wellness and eye-ergonomics companion designed to support dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits.")
                    .font(.body)
                    .foregroundStyle(.white)
                    .lineSpacing(3)

                VStack(alignment: .leading, spacing: 8) {
                    Label("Not a medical device — does not diagnose, treat, cure, or alter optical prescriptions.", systemImage: "checkmark.shield.fill")
                    Label("100% On-Device Privacy — optional ARKit coaching never saves or uploads camera video.", systemImage: "lock.shield.fill")
                }
                .font(.footnote)
                .foregroundStyle(.secondary)
                .padding(16)
                .tsGlassCard(cornerRadius: 18)

                Spacer()

                Button {
                    onAccept()
                } label: {
                    Text("I Understand — Start TherapiStrain")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 16)
                        .background(TSTheme.primaryGradient)
                        .foregroundStyle(.black)
                        .clipShape(Capsule())
                }
            }
            .padding(28)
        }
    }
}

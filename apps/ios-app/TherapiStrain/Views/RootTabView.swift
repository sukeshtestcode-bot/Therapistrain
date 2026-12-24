import SwiftUI

struct RootTabView: View {
    @Environment(AppState.self) private var appState

    var body: some View {
        @Bindable var state = appState

        TabView {
            WorkoutsHomeView()
                .tabItem { Label("Workouts", systemImage: "eye.circle.fill") }

            ActivityTabView()
                .tabItem { Label("Activity", systemImage: "chart.bar.fill") }

            DetailsOfVisionTabView()
                .tabItem { Label("Vision", systemImage: "book.pages.fill") }

            SettingsTabView()
                .tabItem { Label("Settings", systemImage: "gearshape.fill") }
        }
        .tint(.teal)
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
        VStack(alignment: .leading, spacing: 20) {
            Spacer()
            TherapiStrainLogoView(animateEye: true, showSubtitle: true)
            Text("First-Launch Wellness Notice")
                .font(.caption.bold())
                .foregroundStyle(.teal)
            Text("TherapiStrain is a general wellness and eye-ergonomics companion designed to support dynamic vision training, visual comfort, eye fatigue relief, reaction speed, and healthy blink habits.")
                .font(.body)
                .foregroundStyle(.white)
            Text("Important: TherapiStrain is not a medical device and is not intended to diagnose, treat, cure, or prevent any eye disease or alter your optical prescription. All optional ARKit coaching runs 100% on-device — no camera video or images are ever saved or uploaded.")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .padding()
                .background(Color.white.opacity(0.06))
                .clipShape(RoundedRectangle(cornerRadius: 16))
            Spacer()
            Button {
                onAccept()
            } label: {
                Text("I Understand — Start TherapiStrain")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 15)
                    .background(LinearGradient(colors: [.mint, .teal], startPoint: .leading, endPoint: .trailing))
                    .foregroundStyle(.black)
                    .clipShape(Capsule())
            }
        }
        .padding(28)
        .background(Color(red: 0.02, green: 0.04, blue: 0.08).ignoresSafeArea())
    }
}

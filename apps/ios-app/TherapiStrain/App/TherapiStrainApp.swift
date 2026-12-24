import SwiftUI

@main
struct TherapiStrainApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @State private var appState = AppState()

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environment(appState)
                .preferredColorScheme(.dark)
                .task {
                    async let storeTask: Void = appState.storeKit.loadProducts()
                    async let authTask: Void = appState.restoreSessionAndSync()
                    _ = await (storeTask, authTask)
                }
                .onChange(of: scenePhase) { _, newPhase in
                    if newPhase == .active && appState.isSignedIn {
                        Task { await appState.syncFromSupabase() }
                    }
                }
        }
    }
}

import SwiftUI

@main
struct TherapiStrainApp: App {
    @State private var appState = AppState()

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environment(appState)
                .preferredColorScheme(.dark)
                .task {
                    await appState.storeKit.loadProducts()
                }
        }
    }
}

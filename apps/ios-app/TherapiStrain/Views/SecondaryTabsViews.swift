import StoreKit
import SwiftUI

struct ActivityTabView: View {
    @Environment(AppState.self) private var appState

    var body: some View {
        NavigationStack {
            List {
                Section("Summary") {
                    LabeledContent("Today's Training", value: "\(appState.todaySeconds / 60)m \(appState.todaySeconds % 60)s")
                    LabeledContent("Current Streak", value: "\(appState.currentStreakDays) days")
                    LabeledContent("Total Sessions", value: "\(appState.recentSessions.count)")
                }

                Section("Recent Training Sessions") {
                    if appState.recentSessions.isEmpty {
                        Text("Complete a drill to log your training telemetry here.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(appState.recentSessions) { s in
                            HStack {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(s.title).font(.subheadline.bold())
                                    Text(s.completedAt.formatted(date: .abbreviated, time: .shortened))
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                Text("\(s.durationSeconds)s · \(s.score) pts")
                                    .font(.caption.monospacedDigit())
                                    .foregroundStyle(.mint)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Activity")
        }
    }
}

struct DetailsOfVisionTabView: View {
    @Environment(AppState.self) private var appState

    var body: some View {
        NavigationStack {
            List(VisionArticleItem.starterLibrary) { article in
                VStack(alignment: .leading, spacing: 6) {
                    HStack {
                        Text(article.category.uppercased())
                            .font(.caption2.bold())
                            .foregroundStyle(.teal)
                        Spacer()
                        if article.isProOnly && !appState.isPro {
                            Text("PRO")
                                .font(.caption2.bold())
                                .foregroundStyle(.yellow)
                        }
                    }
                    Text(article.title).font(.headline)
                    Text(article.summary).font(.caption).foregroundStyle(.secondary)
                    Text(article.citation).font(.caption2).foregroundStyle(.teal.opacity(0.8))
                }
                .padding(.vertical, 4)
            }
            .navigationTitle("Details of Vision")
        }
    }
}

struct SettingsTabView: View {
    @Environment(AppState.self) private var appState
    @State private var confirmDelete = false
    @State private var statusMessage: String?

    var body: some View {
        @Bindable var state = appState
        NavigationStack {
            Form {
                Section("Account") {
                    if appState.isSignedIn {
                        LabeledContent("Signed In", value: appState.displayName)
                        Button("Manage Pro Subscription") { appState.showPaywallSheet = true }
                        Button("Sign Out", role: .destructive) { appState.signOut() }
                    } else {
                        Button("Sign In / Create Free Account") { appState.showAuthSheet = true }
                    }
                }

                Section("Training Preferences") {
                    Stepper("Daily Goal: \(state.dailyGoalMinutes) min", value: $state.dailyGoalMinutes, in: 1...30)
                    Picker("Default Speed", selection: $state.preferredSpeed) {
                        ForEach(SpeedPreset.allCases) { preset in
                            Text(preset.label).tag(preset)
                        }
                    }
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
                        Text(statusMessage).font(.caption).foregroundStyle(.teal)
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

struct ProPaywallSheetView: View {
    @Environment(AppState.self) private var appState
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            VStack(spacing: 18) {
                Text("TherapiStrain Pro")
                    .font(.title.bold())
                    .foregroundStyle(.white)
                Text("Unlock all Pro binocular, cognitive, and color-contrast drills, Pro Reflex 1.7x speed, and the complete Details of Vision research library.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)

                if appState.storeKit.products.isEmpty {
                    Text("Configure pro_quarterly, pro_yearly, and pro_lifetime in App Store Connect to enable live StoreKit 2 pricing.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .padding()
                        .background(Color.white.opacity(0.05))
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                } else {
                    ForEach(appState.storeKit.products, id: \.id) { product in
                        Button {
                            Task {
                                if await appState.storeKit.purchase(product) {
                                    dismiss()
                                }
                            }
                        } label: {
                            HStack {
                                VStack(alignment: .leading) {
                                    Text(product.displayName).font(.headline)
                                    Text(product.description).font(.caption).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Text(product.displayPrice).font(.headline).foregroundStyle(.mint)
                            }
                            .padding()
                            .background(Color.white.opacity(0.06))
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                        }
                        .buttonStyle(.plain)
                        .disabled(appState.storeKit.isPurchasing)
                    }
                }

                Button("Restore Purchases") {
                    Task { await appState.storeKit.restorePurchases() }
                }
                .font(.footnote.bold())
                .foregroundStyle(.teal)

                if let msg = appState.storeKit.statusMessage {
                    Text(msg).font(.caption).foregroundStyle(.mint).multilineTextAlignment(.center)
                }

                Spacer()
                HStack(spacing: 16) {
                    Link("Privacy Policy", destination: AppConfig.privacyPolicyURL)
                    Link("Terms", destination: AppConfig.termsURL)
                }
                .font(.caption2)
                .foregroundStyle(.secondary)
            }
            .padding(24)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
        }
    }
}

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
                        Text(reason).font(.caption).foregroundStyle(.teal)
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
                        Text(infoMessage).font(.caption).foregroundStyle(.mint)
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

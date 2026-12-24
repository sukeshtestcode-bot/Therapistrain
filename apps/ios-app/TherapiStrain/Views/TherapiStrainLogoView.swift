import SwiftUI

/// Signature TherapiStrain wordmark where ONLY the single main header logo's
/// central eye-dot floats up/down, rolls smoothly, and blinks prominently.
struct TherapiStrainLogoView: View {
    var animateEye: Bool = true
    var showSubtitle: Bool = true

    @State private var floatUp = false
    @State private var pupilOffset: CGSize = .zero
    @State private var lidClosed = false

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack(alignment: .bottom, spacing: 0) {
                Text("Therap")
                    .font(.system(size: 24, weight: .black, design: .rounded))
                    .foregroundStyle(.white)

                // Dotless ı with animated emerald-teal eye forming the dot of "i"
                VStack(spacing: -2) {
                    EyeDotSymbol(pupilOffset: pupilOffset, lidClosed: lidClosed)
                        .offset(y: animateEye && floatUp ? -3.5 : 1.5)
                        .animation(
                            animateEye
                                ? .easeInOut(duration: 1.6).repeatForever(autoreverses: true)
                                : .default,
                            value: floatUp
                        )
                    Text("ı")
                        .font(.system(size: 24, weight: .black, design: .rounded))
                        .foregroundStyle(
                            LinearGradient(
                                colors: [Color.mint, Color.teal, Color.cyan],
                                startPoint: .top,
                                endPoint: .bottom
                            )
                        )
                }

                Text("Strain")
                    .font(.system(size: 24, weight: .black, design: .rounded))
                    .foregroundStyle(
                        LinearGradient(
                            colors: [Color.mint, Color.teal, Color.cyan],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
            }

            if showSubtitle {
                Text(AppConfig.tagline.uppercased())
                    .font(.system(size: 9, weight: .bold, design: .rounded))
                    .tracking(1.6)
                    .foregroundStyle(Color.teal.opacity(0.85))
            }
        }
        .task(id: animateEye) {
            guard animateEye else { return }
            floatUp = true
            let rollSteps: [CGSize] = [
                CGSize(width: 4, height: -2),
                CGSize(width: 5, height: 1),
                CGSize(width: 0, height: 3),
                CGSize(width: -5, height: 1),
                CGSize(width: -4, height: -2),
                CGSize(width: 0, height: -3),
            ]
            var step = 0
            while !Task.isCancelled {
                withAnimation(.easeInOut(duration: 0.75)) {
                    pupilOffset = rollSteps[step % rollSteps.count]
                }
                step += 1
                if step % 4 == 0 {
                    withAnimation(.easeIn(duration: 0.12)) { lidClosed = true }
                    try? await Task.sleep(for: .milliseconds(160))
                    withAnimation(.easeOut(duration: 0.18)) { lidClosed = false }
                }
                try? await Task.sleep(for: .milliseconds(850))
            }
        }
    }
}

private struct EyeDotSymbol: View {
    let pupilOffset: CGSize
    let lidClosed: Bool

    var body: some View {
        ZStack {
            Capsule()
                .fill(Color(red: 0.88, green: 0.99, blue: 0.96))
                .frame(width: 20, height: lidClosed ? 2.5 : 11)
                .overlay(
                    Capsule()
                        .stroke(Color.teal, lineWidth: 1.5)
                )

            if !lidClosed {
                Circle()
                    .fill(
                        RadialGradient(
                            colors: [Color.teal, Color.mint, Color.cyan],
                            center: .center,
                            startRadius: 0.5,
                            endRadius: 5
                        )
                    )
                    .frame(width: 7.5, height: 7.5)
                    .overlay(
                        Circle()
                            .fill(Color.black)
                            .frame(width: 3.4, height: 3.4)
                    )
                    .overlay(
                        Circle()
                            .fill(Color.white.opacity(0.9))
                            .frame(width: 1.5, height: 1.5)
                            .offset(x: -1.4, y: -1.4)
                    )
                    .offset(pupilOffset)
            }
        }
        .frame(width: 22, height: 13)
        .clipped()
    }
}

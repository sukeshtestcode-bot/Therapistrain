import SwiftUI

/// Smooth vector almond eye aperture (vesica piscis) — eliminates jagged or cramped capsule clipping.
struct EyeAlmondShape: Shape {
    /// 1.0 = fully open eye, 0.06 = gently closed eyelid
    var openness: Double = 1.0

    var animatableData: Double {
        get { openness }
        set { openness = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let clamped = max(0.06, min(1.0, openness))
        let midY = rect.midY
        let halfH = (rect.height * 0.5) * clamped
        let left = CGPoint(x: rect.minX, y: midY)
        let right = CGPoint(x: rect.maxX, y: midY)

        var path = Path()
        path.move(to: left)
        path.addCurve(
            to: right,
            control1: CGPoint(x: rect.minX + rect.width * 0.26, y: midY - halfH * 1.42),
            control2: CGPoint(x: rect.minX + rect.width * 0.74, y: midY - halfH * 1.42)
        )
        path.addCurve(
            to: left,
            control1: CGPoint(x: rect.minX + rect.width * 0.74, y: midY + halfH * 1.42),
            control2: CGPoint(x: rect.minX + rect.width * 0.26, y: midY + halfH * 1.42)
        )
        path.closeSubpath()
        return path
    }
}

/// Signature TherapiStrain wordmark where ONLY the single main header logo's
/// central eye-dot floats smoothly up/down, rolls cleanly in 360°, and blinks naturally.
struct TherapiStrainLogoView: View {
    var animateEye: Bool = true
    var showSubtitle: Bool = true

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(alignment: .firstTextBaseline, spacing: 0) {
                Text("Therap")
                    .font(.system(size: 25, weight: .black, design: .rounded))
                    .foregroundStyle(.white)

                // Dotless ı with tight kerning so "p" and "S" sit naturally close,
                // while the animated almond eye floats cleanly centered overhead.
                Text("ı")
                    .font(.system(size: 25, weight: .black, design: .rounded))
                    .foregroundStyle(TSTheme.primaryGradient)
                    .padding(.horizontal, 1.5)
                    .overlay(alignment: .top) {
                        if animateEye {
                            TimelineView(.animation(minimumInterval: 1.0 / 60.0)) { timeline in
                                let t = timeline.date.timeIntervalSinceReferenceDate
                                let floatY = sin(t * 2.1) * 2.6
                                let rollAngle = t * 1.85
                                let pupilX = cos(rollAngle) * 4.0
                                let pupilY = sin(rollAngle) * 1.9

                                // Smooth periodic blink every 3.4s
                                let blinkCycle = t.truncatingRemainder(dividingBy: 3.4)
                                let openness: Double = {
                                    if blinkCycle > 3.12 && blinkCycle < 3.24 {
                                        return max(0.07, 1.0 - (blinkCycle - 3.12) / 0.12)
                                    } else if blinkCycle >= 3.24 && blinkCycle < 3.36 {
                                        return max(0.07, (blinkCycle - 3.24) / 0.12)
                                    }
                                    return 1.0
                                }()

                                VectorEyeSymbol(
                                    pupilOffset: CGSize(width: pupilX, height: pupilY),
                                    openness: openness,
                                    width: 22,
                                    height: 13
                                )
                                .offset(y: -9.5 + floatY)
                            }
                        } else {
                            VectorEyeSymbol(
                                pupilOffset: .zero,
                                openness: 1.0,
                                width: 22,
                                height: 13
                            )
                            .offset(y: -9.5)
                        }
                    }

                Text("Strain")
                    .font(.system(size: 25, weight: .black, design: .rounded))
                    .foregroundStyle(TSTheme.primaryGradient)
            }
            .padding(.top, 11)

            if showSubtitle {
                Text(AppConfig.tagline.uppercased())
                    .font(.system(size: 9.5, weight: .bold, design: .rounded))
                    .tracking(1.65)
                    .foregroundStyle(TSTheme.teal.opacity(0.9))
            }
        }
    }
}

struct VectorEyeSymbol: View {
    let pupilOffset: CGSize
    let openness: Double
    var width: CGFloat = 24
    var height: CGFloat = 14

    var body: some View {
        let shape = EyeAlmondShape(openness: openness)
        ZStack {
            // Soft outer aura
            shape
                .fill(TSTheme.emerald.opacity(0.24))
                .blur(radius: 3.5)

            // Crisp luminous sclera
            shape
                .fill(
                    RadialGradient(
                        colors: [
                            Color.white,
                            Color(red: 0.86, green: 0.99, blue: 0.96),
                            Color(red: 0.72, green: 0.94, blue: 0.92),
                        ],
                        center: .center,
                        startRadius: 1,
                        endRadius: width * 0.55
                    )
                )

            // Layered Retina-crisp iris & pupil clipped cleanly to the almond eyelid aperture
            if openness > 0.18 {
                let irisSize = height * 0.70
                ZStack {
                    Circle()
                        .fill(
                            RadialGradient(
                                colors: [TSTheme.cyan, TSTheme.teal, Color(red: 0.04, green: 0.36, blue: 0.42)],
                                center: .center,
                                startRadius: 1,
                                endRadius: irisSize * 0.55
                            )
                        )
                        .frame(width: irisSize, height: irisSize)
                        .overlay(
                            Circle()
                                .stroke(TSTheme.emerald.opacity(0.7), lineWidth: 0.8)
                        )

                    Circle()
                        .fill(Color(red: 0.02, green: 0.05, blue: 0.10))
                        .frame(width: irisSize * 0.48, height: irisSize * 0.48)

                    // Primary & secondary specular catchlights
                    Circle()
                        .fill(Color.white.opacity(0.95))
                        .frame(width: irisSize * 0.22, height: irisSize * 0.22)
                        .offset(x: -irisSize * 0.18, y: -irisSize * 0.18)

                    Circle()
                        .fill(Color.white.opacity(0.55))
                        .frame(width: irisSize * 0.11, height: irisSize * 0.11)
                        .offset(x: irisSize * 0.16, y: irisSize * 0.16)
                }
                .offset(pupilOffset)
                .clipShape(shape)
            }

            // Crisp vector eyelid border
            shape
                .stroke(
                    LinearGradient(
                        colors: [TSTheme.emerald, TSTheme.cyan],
                        startPoint: .leading,
                        endPoint: .trailing
                    ),
                    lineWidth: 1.5
                )
        }
        .frame(width: width, height: height)
        .drawingGroup()
    }
}

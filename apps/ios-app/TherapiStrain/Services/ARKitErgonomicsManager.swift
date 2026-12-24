import Foundation
import Observation
#if canImport(ARKit)
import ARKit
#endif

/// Strictly 100% on-device ARKit viewing-distance and blink-completeness coach.
/// Guardrails (AGENTS.md):
/// - NEVER saves, caches, or uploads camera frames or video buffers.
/// - Hard-capped at 5 minutes (300 seconds) continuous operation to prevent thermal throttling.
/// - Exports ONLY numeric summary metrics (average viewing distance cm, blink count).
@MainActor
@Observable
final class ARKitErgonomicsManager: NSObject {
    static let maxContinuousSeconds = 300

    private(set) var isSupported: Bool = false
    private(set) var isRunning: Bool = false
    private(set) var currentDistanceCm: Double?
    private(set) var blinkCount: Int = 0
    private(set) var statusMessage: String = "On-device coaching ready"

    private var distanceSamples: [Double] = []
    private var wasEyeClosed = false
    private var capTask: Task<Void, Never>?

    #if canImport(ARKit)
    private var session: ARSession?
    #endif

    override init() {
        super.init()
        #if canImport(ARKit)
        self.isSupported = ARFaceTrackingConfiguration.isSupported
        #else
        self.isSupported = false
        #endif
    }

    var averageDistanceCm: Double? {
        guard !distanceSamples.isEmpty else { return nil }
        return distanceSamples.reduce(0, +) / Double(distanceSamples.count)
    }

    func start() {
        guard isSupported, !isRunning else { return }
        #if canImport(ARKit)
        let config = ARFaceTrackingConfiguration()
        config.isLightEstimationEnabled = false
        let arSession = ARSession()
        arSession.delegate = self
        arSession.run(config, options: [.resetTracking, .removeExistingAnchors])
        self.session = arSession
        self.isRunning = true
        self.distanceSamples = []
        self.blinkCount = 0
        self.statusMessage = "100% on-device coaching active (zero video stored)"

        capTask?.cancel()
        capTask = Task { [weak self] in
            try? await Task.sleep(for: .seconds(Self.maxContinuousSeconds))
            await MainActor.run {
                self?.stop(reason: "Auto-paused at 5-minute thermal comfort cap")
            }
        }
        #endif
    }

    func stop(reason: String = "On-device coaching paused") {
        capTask?.cancel()
        capTask = nil
        #if canImport(ARKit)
        session?.pause()
        session = nil
        #endif
        isRunning = false
        statusMessage = reason
    }
}

#if canImport(ARKit)
extension ARKitErgonomicsManager: ARSessionDelegate {
    nonisolated func session(_ session: ARSession, didUpdate anchors: [ARAnchor]) {
        guard let face = anchors.compactMap({ $0 as? ARFaceAnchor }).first else { return }
        let t = face.transform.columns.3
        let distanceMeters = Double(sqrt(t.x * t.x + t.y * t.y + t.z * t.z))
        let distanceCm = (distanceMeters * 100.0).rounded()
        let leftBlink = face.blendShapes[.eyeBlinkLeft]?.doubleValue ?? 0
        let rightBlink = face.blendShapes[.eyeBlinkRight]?.doubleValue ?? 0
        let avgBlink = (leftBlink + rightBlink) / 2.0

        Task { @MainActor [weak self] in
            guard let self, self.isRunning else { return }
            self.currentDistanceCm = distanceCm
            self.distanceSamples.append(distanceCm)
            if avgBlink > 0.72 && !self.wasEyeClosed {
                self.wasEyeClosed = true
            } else if avgBlink < 0.25 && self.wasEyeClosed {
                self.wasEyeClosed = false
                self.blinkCount += 1
            }
        }
    }
}
#endif

import UIKit

/// Taptic Engine feedback for the web UI. "tick" = selection (sliders, dials), "click" = light impact (buttons), "heavy" = heavy impact (play, alarm).
/// Generators are kept alive and re-prepared after each use so feedback fires with minimal latency.
final class Haptics {
    static let shared = Haptics()
    private let selection = UISelectionFeedbackGenerator()
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let notify = UINotificationFeedbackGenerator()
    var enabled = true

    func prepare() { selection.prepare(); light.prepare(); heavy.prepare() }

    func fire(_ kind: String) {
        guard enabled else { return }
        DispatchQueue.main.async {
            switch kind {
            case "tick": self.selection.selectionChanged(); self.selection.prepare()
            case "heavy": self.heavy.impactOccurred(); self.heavy.prepare()
            case "success": self.notify.notificationOccurred(.success)
            case "error": self.notify.notificationOccurred(.error)
            default: self.light.impactOccurred(); self.light.prepare()
            }
        }
    }
}

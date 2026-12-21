import UIKit
import Capacitor

/// The bridge view controller, with the app's own plugins registered and the web view
/// set up to feel like an app: no bounce, no link previews, no pinch zoom.
class AppViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(StorefrontPlugin())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        guard let webView = webView else { return }
        webView.scrollView.bounces = false
        webView.scrollView.alwaysBounceVertical = false
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 11/255, green: 31/255, blue: 58/255, alpha: 1)
    }
}

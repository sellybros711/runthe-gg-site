import Foundation
import Capacitor
import StoreKit

/// Answers which App Store storefront this device uses, so the web layer can decide
/// whether to show the "open the website" buttons. It reads the storefront only.
/// There is no purchase code here and none anywhere in the app.
///
/// JS: Capacitor.Plugins.Storefront.get() -> { countryCode: "USA" } (ISO 3166-1 alpha-3),
/// or { countryCode: null } when the storefront cannot be read (the web layer then hides
/// every purchase button).
@objc(StorefrontPlugin)
public class StorefrontPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "StorefrontPlugin"
    public let jsName = "Storefront"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise)
    ]

    @objc func get(_ call: CAPPluginCall) {
        Task {
            let code = await Storefront.current?.countryCode
            call.resolve(["countryCode": code as Any])
        }
    }
}

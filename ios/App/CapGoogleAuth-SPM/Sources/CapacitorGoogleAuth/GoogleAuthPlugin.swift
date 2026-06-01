import Foundation
import Capacitor
import GoogleSignIn

@objc(GoogleAuthPlugin)
public class GoogleAuthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GoogleAuthPlugin"
    public let jsName = "GoogleAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "initialize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "refresh", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signOut", returnType: CAPPluginReturnPromise)
    ]

    private var signInCall: CAPPluginCall?
    private var googleSignInConfiguration: GIDConfiguration?
    private var forceAuthCode = false
    private var additionalScopes: [String] = []

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    public override func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleOpenUrl(_:)),
            name: Notification.Name(Notification.Name.capacitorOpenURL.rawValue),
            object: nil
        )
    }

    @objc
    public func initialize(_ call: CAPPluginCall) {
        guard let clientId = call.getString("clientId") ?? getConfiguredClientId() else {
            call.reject("No Google client ID found")
            return
        }

        let configuredScopes = call.getArray("scopes", String.self)
            ?? (getConfigValue("scopes") as? [String] ?? [])
        let defaultGrantedScopes = ["email", "profile", "openid"]
        additionalScopes = configuredScopes.filter { !defaultGrantedScopes.contains($0) }

        forceAuthCode = call.getBool("grantOfflineAccess")
            ?? (getConfigValue("forceCodeForRefreshToken") as? Bool ?? false)

        let serverClientId = getConfig().getString("serverClientId")
        googleSignInConfiguration = GIDConfiguration(clientID: clientId, serverClientID: serverClientId)

        call.resolve()
    }

    @objc
    public func signIn(_ call: CAPPluginCall) {
        signInCall = call

        if googleSignInConfiguration == nil {
            guard let clientId = getConfiguredClientId() else {
                call.reject("GoogleAuth not initialized and no client ID found")
                return
            }
            let serverClientId = getConfig().getString("serverClientId")
            googleSignInConfiguration = GIDConfiguration(clientID: clientId, serverClientID: serverClientId)
        }

        guard let configuration = googleSignInConfiguration else {
            call.reject("GoogleAuth configuration is unavailable")
            return
        }

        DispatchQueue.main.async {
            if GIDSignIn.sharedInstance.hasPreviousSignIn() && !self.forceAuthCode {
                GIDSignIn.sharedInstance.restorePreviousSignIn { user, error in
                    if let error {
                        self.signInCall?.reject(error.localizedDescription, "restore_failed", error)
                        return
                    }
                    guard let user else {
                        self.signInCall?.reject("Google user was nil after restore")
                        return
                    }
                    self.resolveSignInCall(with: user)
                }
            } else {
                guard let presentingVc = self.bridge?.viewController else {
                    self.signInCall?.reject("Missing presenting view controller")
                    return
                }

                GIDSignIn.sharedInstance.signIn(
                    with: configuration,
                    presenting: presentingVc,
                    hint: nil,
                    additionalScopes: self.additionalScopes
                ) { user, error in
                    if let error {
                        self.signInCall?.reject(error.localizedDescription, "sign_in_failed", error)
                        return
                    }
                    guard let user else {
                        self.signInCall?.reject("Google sign-in returned no user")
                        return
                    }
                    self.resolveSignInCall(with: user)
                }
            }
        }
    }

    @objc
    public func refresh(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let currentUser = GIDSignIn.sharedInstance.currentUser else {
                call.reject("User not logged in")
                return
            }

            currentUser.authentication.do { authentication, error in
                if let error {
                    call.reject(error.localizedDescription, "refresh_failed", error)
                    return
                }
                guard let authentication else {
                    call.reject("Missing authentication data")
                    return
                }

                call.resolve([
                    "accessToken": authentication.accessToken,
                    "idToken": authentication.idToken ?? NSNull(),
                    "refreshToken": authentication.refreshToken
                ])
            }
        }
    }

    @objc
    public func signOut(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            GIDSignIn.sharedInstance.signOut()
            call.resolve()
        }
    }

    @objc
    func handleOpenUrl(_ notification: Notification) {
        guard
            let object = notification.object as? [String: Any],
            let url = object["url"] as? URL
        else {
            return
        }

        _ = GIDSignIn.sharedInstance.handle(url)
    }

    private func getConfiguredClientId() -> String? {
        if let iosClientId = getConfig().getString("iosClientId"), !iosClientId.isEmpty {
            return iosClientId
        }
        if let clientId = getConfig().getString("clientId"), !clientId.isEmpty {
            return clientId
        }

        if
            let path = Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist"),
            let dict = NSDictionary(contentsOfFile: path) as? [String: Any],
            let clientId = dict["CLIENT_ID"] as? String,
            !clientId.isEmpty
        {
            return clientId
        }

        return nil
    }

    private func resolveSignInCall(with user: GIDGoogleUser) {
        let authenticationData: [String: Any] = [
            "accessToken": user.authentication.accessToken,
            "idToken": user.authentication.idToken ?? NSNull(),
            "refreshToken": user.authentication.refreshToken
        ]

        var payload: [String: Any] = [
            "authentication": authenticationData,
            "serverAuthCode": user.serverAuthCode ?? NSNull(),
            "email": user.profile?.email ?? NSNull(),
            "familyName": user.profile?.familyName ?? NSNull(),
            "givenName": user.profile?.givenName ?? NSNull(),
            "id": user.userID ?? NSNull(),
            "name": user.profile?.name ?? NSNull()
        ]

        if let imageUrl = user.profile?.imageURL(withDimension: 100)?.absoluteString {
            payload["imageUrl"] = imageUrl
        }

        signInCall?.resolve(payload)
    }
}

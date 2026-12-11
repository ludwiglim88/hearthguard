import SwiftUI
import WebKit

/// Hosts the Hearthguard web game in a WKWebView.
/// Game files are bundled in the app's Resources/Game folder and served
/// through the custom `hearthguard://` scheme, so the game runs fully offline.
struct GameView: NSViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeNSView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(GameSchemeHandler(), forURLScheme: GameSchemeHandler.scheme)
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")

        // Mirror the game's save (localStorage) to Application Support so it
        // survives even if WebKit clears website data for the custom scheme.
        let store = SaveStore.shared
        let restore = WKUserScript(source: store.bootstrapScript(),
                                   injectionTime: .atDocumentStart,
                                   forMainFrameOnly: true)
        config.userContentController.addUserScript(restore)
        config.userContentController.add(context.coordinator, name: "hgStore")

        let web = WKWebView(frame: .zero, configuration: config)
        web.setValue(false, forKey: "drawsBackground")
        web.allowsMagnification = false
        web.allowsBackForwardNavigationGestures = false
        web.navigationDelegate = context.coordinator
        if #available(macOS 13.3, *) { web.isInspectable = true }

        context.coordinator.webView = web
        web.load(URLRequest(url: GameSchemeHandler.startURL))
        return web
    }

    func updateNSView(_ nsView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        weak var webView: WKWebView?
        private var observer: NSObjectProtocol?

        override init() {
            super.init()
            observer = NotificationCenter.default.addObserver(forName: .hgReload, object: nil, queue: .main) { [weak self] _ in
                self?.webView?.load(URLRequest(url: GameSchemeHandler.startURL))
            }
        }

        deinit { if let observer { NotificationCenter.default.removeObserver(observer) } }

        // Open web links (e.g. in help text) in the default browser instead of inside the game.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let url = action.request.url,
               let scheme = url.scheme?.lowercased(),
               scheme == "http" || scheme == "https" || scheme == "mailto",
               action.navigationType == .linkActivated || action.targetFrame == nil {
                NSWorkspace.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "hgStore", let body = message.body as? [String: Any],
                  let key = body["k"] as? String else { return }
            SaveStore.shared.set(key, value: body["v"] as? String)
        }
    }
}

/// Serves files from the bundled Game folder for hearthguard://game/...
final class GameSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "hearthguard"
    static let startURL = URL(string: "\(scheme)://game/index.html")!

    private let root: URL = Bundle.main.resourceURL!.appendingPathComponent("Game", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL

        guard file.path.hasPrefix(root.standardizedFileURL.path),
              let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let headers = [
            "Content-Type": Self.mimeType(for: file.pathExtension),
            "Content-Length": String(data.count),
            "Cache-Control": "no-cache",
        ]
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    private static func mimeType(for ext: String) -> String {
        switch ext.lowercased() {
        case "html", "htm": return "text/html; charset=utf-8"
        case "js": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json": return "application/json"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "svg": return "image/svg+xml"
        case "mp3": return "audio/mpeg"
        case "wav": return "audio/wav"
        case "woff2": return "font/woff2"
        default: return "application/octet-stream"
        }
    }
}

/// Keeps a copy of the game's localStorage keys in Application Support.
final class SaveStore {
    static let shared = SaveStore()
    private var values: [String: String] = [:]
    private let fileURL: URL
    private var pending: DispatchWorkItem?

    private init() {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Hearthguard", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        fileURL = dir.appendingPathComponent("save.json")
        if let data = try? Data(contentsOf: fileURL),
           let dict = try? JSONSerialization.jsonObject(with: data) as? [String: String] {
            values = dict
        }
    }

    func set(_ key: String, value: String?) {
        values[key] = value
        pending?.cancel()
        let work = DispatchWorkItem { [values, fileURL] in
            if let data = try? JSONSerialization.data(withJSONObject: values) {
                try? data.write(to: fileURL, options: .atomic)
            }
        }
        pending = work
        DispatchQueue.global(qos: .utility).asyncAfter(deadline: .now() + 0.4, execute: work)
    }

    /// Restores saved keys that WebKit lost, then mirrors future writes back to the app.
    func bootstrapScript() -> String {
        let json = (try? JSONSerialization.data(withJSONObject: values))
            .flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        return """
        (function(){
          var saved = \(json);
          try { for (var k in saved) { if (localStorage.getItem(k) === null) localStorage.setItem(k, saved[k]); } } catch (e) {}
          var P = Storage.prototype, set = P.setItem, rem = P.removeItem, clr = P.clear;
          function post(k, v) { try { window.webkit.messageHandlers.hgStore.postMessage({k: String(k), v: v}); } catch (e) {} }
          P.setItem = function (k, v) { set.call(this, k, v); if (this === window.localStorage) post(k, String(v)); };
          P.removeItem = function (k) { rem.call(this, k); if (this === window.localStorage) post(k, null); };
          P.clear = function () { if (this === window.localStorage) { for (var i = 0; i < this.length; i++) post(this.key(i), null); } clr.call(this); };
        })();
        """
    }
}

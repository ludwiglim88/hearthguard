import SwiftUI

extension Notification.Name {
    static let hgReload = Notification.Name("hgReload")
}

@main
struct HearthguardApp: App {
    var body: some Scene {
        Window("Hearthguard", id: "main") {
            GameView()
                .frame(minWidth: 480, minHeight: 360)
                .ignoresSafeArea()
                .background(Color.black)
        }
        .defaultSize(width: 1280, height: 820)
        .commands {
            CommandGroup(replacing: .newItem) {}
            CommandMenu("Game") {
                Button("Reload Game") {
                    NotificationCenter.default.post(name: .hgReload, object: nil)
                }
                .keyboardShortcut("r")
            }
        }
    }
}

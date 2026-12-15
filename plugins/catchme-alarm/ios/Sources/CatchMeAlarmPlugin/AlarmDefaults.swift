import Foundation

// AlarmKit can invoke an intent before the web view or app delegate is ready.
// Resolve old keys on first access in every entry point, including intents.
final class AlarmDefaults {
    static let shared = AlarmDefaults(.standard)
    private let store: UserDefaults
    private let lock = NSLock()

    init(_ store: UserDefaults) { self.store = store }

    static func isRing(_ id: String) -> Bool {
        id.hasPrefix("catchme-ring-") || id.hasPrefix("futureme-")
    }

    private func legacy(_ key: String) -> String {
        key.replacingOccurrences(of: "catchme-", with: "futureme-", options: .anchored)
    }

    private func read<T>(_ key: String) -> T? {
        lock.lock()
        defer { lock.unlock() }
        if let value = store.object(forKey: key) as? T { return value }
        guard let old = store.object(forKey: legacy(key)) as? T else { return nil }
        store.set(old, forKey: key)
        return old
    }

    func data(forKey key: String) -> Data? { read(key) }
    func string(forKey key: String) -> String? { read(key) }
    func stringArray(forKey key: String) -> [String]? { read(key) }
    func array(forKey key: String) -> [Any]? { read(key) }

    func set(_ value: Any, forKey key: String) {
        lock.lock()
        defer { lock.unlock() }
        store.set(value, forKey: key)
        store.set(value, forKey: legacy(key))
    }

    func removeObject(forKey key: String) {
        lock.lock()
        defer { lock.unlock() }
        store.removeObject(forKey: legacy(key))
        store.removeObject(forKey: key)
    }
}

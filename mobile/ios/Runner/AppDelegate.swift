import Flutter
import Security
import UIKit

enum KeychainStoreError: LocalizedError {
  case invalidData
  case unhandledStatus(OSStatus)

  var errorDescription: String? {
    switch self {
    case .invalidData:
      return "Unable to encode or decode Keychain payload as UTF-8."
    case .unhandledStatus(let status):
      if let msg = SecCopyErrorMessageString(status, nil) as String? {
        return "Keychain error (\(status)): \(msg)"
      }
      return "Keychain error (\(status))."
    }
  }
}

/// Thread-safe Apple Keychain storage backing `SecureStorageService` on iOS,
/// matching the Android Keystore AES-GCM MethodChannel contract.
final class KeychainStore {
  let service: String
  private let lock = NSLock()

  init(service: String = "com.hrxtech.hrxCrm.secureStorage") {
    self.service = service
  }

  func write(key: String, value: String) throws {
    guard !key.isEmpty, let data = value.data(using: .utf8) else {
      throw KeychainStoreError.invalidData
    }

    lock.lock()
    defer { lock.unlock() }

    let baseQuery: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
    ]

    let updateAttributes: [String: Any] = [
      kSecValueData as String: data,
      kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]

    let updateStatus = SecItemUpdate(baseQuery as CFDictionary, updateAttributes as CFDictionary)
    if updateStatus == errSecSuccess {
      return
    }

    if updateStatus != errSecItemNotFound {
      throw KeychainStoreError.unhandledStatus(updateStatus)
    }

    var addQuery = baseQuery
    addQuery[kSecValueData as String] = data
    addQuery[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly

    let addStatus = SecItemAdd(addQuery as CFDictionary, nil)
    guard addStatus == errSecSuccess else {
      throw KeychainStoreError.unhandledStatus(addStatus)
    }
  }

  func read(key: String) throws -> String? {
    guard !key.isEmpty else { return nil }

    lock.lock()
    defer { lock.unlock() }

    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
      kSecReturnData as String: kCFBooleanTrue as Any,
      kSecMatchLimit as String: kSecMatchLimitOne,
    ]

    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)
    if status == errSecItemNotFound {
      return nil
    }
    guard status == errSecSuccess else {
      throw KeychainStoreError.unhandledStatus(status)
    }
    guard let data = item as? Data, let value = String(data: data, encoding: .utf8) else {
      throw KeychainStoreError.invalidData
    }
    return value
  }

  func delete(key: String) throws {
    guard !key.isEmpty else { return }

    lock.lock()
    defer { lock.unlock() }

    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
    ]

    let status = SecItemDelete(query as CFDictionary)
    guard status == errSecSuccess || status == errSecItemNotFound else {
      throw KeychainStoreError.unhandledStatus(status)
    }
  }

  func clearAll() throws {
    lock.lock()
    defer { lock.unlock() }

    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
    ]

    let status = SecItemDelete(query as CFDictionary)
    guard status == errSecSuccess || status == errSecItemNotFound else {
      throw KeychainStoreError.unhandledStatus(status)
    }
  }
}

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  private static let secureChannelName = "com.hrxtech.hrx_crm/secure_storage"
  private static let freshInstallFlagKey = "hrx_crm_ios_keychain_initialized_v1"

  private let keychainStore = KeychainStore()
  private var secureStorageChannel: FlutterMethodChannel?

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    clearKeychainIfFreshInstall()
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)

    let channel = FlutterMethodChannel(
      name: Self.secureChannelName,
      binaryMessenger: engineBridge.applicationRegistrar.messenger()
    )
    channel.setMethodCallHandler { [weak self] call, result in
      guard let self = self else {
        result(FlutterError(code: "SECURE_STORAGE_ERROR", message: "AppDelegate released.", details: nil))
        return
      }
      self.handleSecureStorageCall(call, result: result)
    }
    secureStorageChannel = channel
  }

  private func clearKeychainIfFreshInstall() {
    let defaults = UserDefaults.standard
    if !defaults.bool(forKey: Self.freshInstallFlagKey) {
      try? keychainStore.clearAll()
      defaults.set(true, forKey: Self.freshInstallFlagKey)
    }
  }

  private func handleSecureStorageCall(_ call: FlutterMethodCall, result: @escaping FlutterResult) {
    let args = call.arguments as? [String: Any]
    let key = args?["key"] as? String ?? ""

    do {
      switch call.method {
      case "write":
        let value = args?["value"] as? String ?? ""
        try keychainStore.write(key: key, value: value)
        result(true)
      case "read":
        let stored = try keychainStore.read(key: key)
        result(stored)
      case "delete":
        try keychainStore.delete(key: key)
        result(true)
      default:
        result(FlutterMethodNotImplemented)
      }
    } catch {
      result(
        FlutterError(
          code: "SECURE_STORAGE_ERROR",
          message: error.localizedDescription,
          details: nil
        )
      )
    }
  }
}

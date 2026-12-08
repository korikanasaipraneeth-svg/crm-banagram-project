import Flutter
import Security
import UIKit
import XCTest
@testable import Runner

final class RunnerTests: XCTestCase {
  private var store: KeychainStore!

  override func setUpWithError() throws {
    try super.setUpWithError()
    store = KeychainStore(service: "com.hrxtech.hrxCrm.unitTests.\(UUID().uuidString)")
  }

  override func tearDownWithError() throws {
    try? store?.clearAll()
    store = nil
    try super.tearDownWithError()
  }

  func testAppDelegateSupportsImplicitFlutterEngineAndSceneLifecycle() {
    let delegate = AppDelegate()
    XCTAssertTrue((delegate as Any) is FlutterImplicitEngineDelegate)
    XCTAssertNotNil(SceneDelegate())
  }

  func testKeychainWriteReadOverwriteAndDelete() throws {
    let key = "hrx_crm_auth_session_v1"
    let firstPayload = #"{"token":"jwt-ios-1","user":{"role":"Sales Executive"}}"#
    let updatedPayload = #"{"token":"jwt-ios-2","user":{"role":"Platform Admin"}}"#

    do {
      XCTAssertNil(try store.read(key: key))

      try store.write(key: key, value: firstPayload)
      XCTAssertEqual(try store.read(key: key), firstPayload)

      try store.write(key: key, value: updatedPayload)
      XCTAssertEqual(try store.read(key: key), updatedPayload)

      try store.delete(key: key)
      XCTAssertNil(try store.read(key: key))
    } catch KeychainStoreError.unhandledStatus(let status) where status == errSecMissingEntitlement {
      throw XCTSkip("Keychain entitlement (-34018) unavailable in unsigned simulator test host.")
    }
  }

  func testKeychainRejectsEmptyKeyOnWrite() {
    XCTAssertThrowsError(try store.write(key: "", value: "secret")) { error in
      guard case KeychainStoreError.invalidData = error else {
        XCTFail("Expected KeychainStoreError.invalidData, got \(error)")
        return
      }
    }
  }
}

import Foundation
import CryptoKit
import Security

/// Generates the private credential on the actual person's device.
/// The private key does not leave the Secure Enclave.
/// Its persistent representation is stored only on that device in the Keychain.
public struct SecureEnclaveIdentitySigner {
    private let service = "np.worldorder.sovereigncore19"
    private let account = "p256-signing-private-key-v1"

    public init() {}

    public func publicKeyBase64() throws -> String {
        try loadOrCreate().publicKey.x963Representation.base64EncodedString()
    }

    public func sign(_ payload: Data) throws -> Data {
        try loadOrCreate().signature(for: payload).derRepresentation
    }

    private func loadOrCreate() throws -> SecureEnclave.P256.Signing.PrivateKey {
        guard SecureEnclave.isAvailable else { throw SovereignError.secureEnclaveUnavailable }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var record: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &record)
        if status == errSecSuccess {
            guard let stored = record as? Data else {
                throw SovereignError.keychainFailure(Int(status))
            }
            return try SecureEnclave.P256.Signing.PrivateKey(dataRepresentation: stored)
        }
        guard status == errSecItemNotFound else {
            throw SovereignError.keychainFailure(Int(status))
        }

        var secError: Unmanaged<CFError>?
        guard let access = SecAccessControlCreateWithFlags(
            nil,
            kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
            [.privateKeyUsage, .userPresence],
            &secError
        ) else { throw SovereignError.secureEnclaveUnavailable }

        let newKey = try SecureEnclave.P256.Signing.PrivateKey(accessControl: access)
        let save: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
            kSecAttrSynchronizable as String: kCFBooleanFalse as Any,
            kSecValueData as String: newKey.dataRepresentation
        ]
        let saveStatus = SecItemAdd(save as CFDictionary, nil)
        guard saveStatus == errSecSuccess else {
            throw SovereignError.keychainFailure(Int(saveStatus))
        }
        return newKey
    }
}

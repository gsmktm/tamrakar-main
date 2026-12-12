import Foundation
import CryptoKit
import Security

/// Actor-isolated offline authorization. No account server, passwords or telemetry.
public actor AccessController {
    private struct ChallengeRecord {
        let principalID: String
        let payload: Data
        let expiresAt: Date
    }

    private struct SessionRecord {
        let principalID: String
        let expiresAt: Date
    }

    private let approvedKeys: [String: P256.Signing.PublicKey]
    private var challenges: [UUID: ChallengeRecord] = [:]
    private var sessions: [UUID: SessionRecord] = [:]

    /// Fails closed when any of the three keys is absent, invalid, or duplicated.
    public init(identities: [AuthorizedIdentity]) throws {
        let required = Set(SovereignRole.allCases.map(\.rawValue))
        guard identities.count == 3, Set(identities.map(\.id)) == required else {
            throw SovereignError.invalidRoster
        }

        var keys: [String: P256.Signing.PublicKey] = [:]
        var fingerprints: Set<Data> = []
        for identity in identities {
            guard let bytes = Data(base64Encoded: identity.publicKeyBase64),
                  let key = try? P256.Signing.PublicKey(x963Representation: bytes),
                  fingerprints.insert(key.x963Representation).inserted else {
                throw SovereignError.invalidRoster
            }
            keys[identity.id] = key
        }
        approvedKeys = keys
    }

    /// Public keys are not secrets, but only matching private keys can unlock.
    public func principalID(forPublicKeyBase64 encoded: String) -> String? {
        guard let bytes = Data(base64Encoded: encoded) else { return nil }
        return approvedKeys.first(where: { $0.value.x963Representation == bytes })?.key
    }

    /// Returns a one-use nonce scoped to the exact principal and challenge ID.
    public func beginChallenge(for principalID: String) throws -> AuthenticationChallenge {
        guard approvedKeys[principalID] != nil else { throw SovereignError.unregisteredDevice }

        var nonce = [UInt8](repeating: 0, count: 32)
        guard SecRandomCopyBytes(kSecRandomDefault, nonce.count, &nonce) == errSecSuccess else {
            throw SovereignError.randomGenerationFailed
        }
        let challengeID = UUID()
        let payloadText = "SOVEREIGN-CORE-19|v1|\(principalID)|\(challengeID.uuidString)|\(Data(nonce).base64EncodedString())"
        let payload = Data(payloadText.utf8)
        challenges[challengeID] = ChallengeRecord(
            principalID: principalID,
            payload: payload,
            expiresAt: Date().addingTimeInterval(60)
        )
        return AuthenticationChallenge(id: challengeID, payload: payload)
    }

    /// P-256/ECDSA with per-device Secure Enclave signing; rejects replay.
    public func completeChallenge(id: UUID, signatureDER: Data) throws -> UUID {
        guard let challenge = challenges.removeValue(forKey: id),
              challenge.expiresAt > Date(),
              let key = approvedKeys[challenge.principalID] else {
            throw SovereignError.invalidChallenge
        }
        guard let signature = try? P256.Signing.ECDSASignature(derRepresentation: signatureDER),
              key.isValidSignature(signature, for: challenge.payload) else {
            throw SovereignError.invalidSignature
        }
        let token = UUID()
        sessions[token] = SessionRecord(
            principalID: challenge.principalID,
            expiresAt: Date().addingTimeInterval(300)
        )
        return token
    }

    @discardableResult
    public func validateSession(_ token: UUID) throws -> String {
        guard let session = sessions[token], session.expiresAt > Date() else {
            sessions.removeValue(forKey: token)
            throw SovereignError.expiredOrUnauthorized
        }
        return session.principalID
    }

    public func revokeSession(_ token: UUID) {
        sessions.removeValue(forKey: token)
    }
}

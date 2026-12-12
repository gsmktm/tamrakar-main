import XCTest
import CryptoKit
@testable import SovereignCore

final class AccessControllerTests: XCTestCase {
    private func makeKeys() -> [P256.Signing.PrivateKey] {
        (0..<3).map { _ in P256.Signing.PrivateKey() }
    }

    private func roster(_ keys: [P256.Signing.PrivateKey]) -> [AuthorizedIdentity] {
        zip(SovereignRole.allCases, keys).map {
            AuthorizedIdentity(id: $0.0.rawValue,
                               publicKeyBase64: $0.1.publicKey.x963Representation.base64EncodedString())
        }
    }

    func testAuthorizedOneTimeChallenge() async throws {
        let keys = makeKeys()
        let gate = try AccessController(identities: roster(keys))
        let challenge = try await gate.beginChallenge(for: "owner")
        let signature = try keys[0].signature(for: challenge.payload)
        let session = try await gate.completeChallenge(id: challenge.id,
                                                        signatureDER: signature.derRepresentation)
        let identity = try await gate.validateSession(session)
        XCTAssertEqual(identity, "owner")
        do {
            _ = try await gate.completeChallenge(id: challenge.id,
                                                  signatureDER: signature.derRepresentation)
            XCTFail("Replayed signature must fail")
        } catch SovereignError.invalidChallenge {
            // Expected one-time-use behavior.
        }
    }

    func testWrongSignerRejected() async throws {
        let keys = makeKeys()
        let gate = try AccessController(identities: roster(keys))
        let challenge = try await gate.beginChallenge(for: "owner")
        let signature = try keys[1].signature(for: challenge.payload)
        do {
            _ = try await gate.completeChallenge(id: challenge.id,
                                                  signatureDER: signature.derRepresentation)
            XCTFail("Wrong device's private key must fail")
        } catch SovereignError.invalidSignature {
            // Expected.
        }
    }

    func testMissingKeysFailClosed() throws {
        let identities = SovereignRole.allCases.map {
            AuthorizedIdentity(id: $0.rawValue, publicKeyBase64: "")
        }
        XCTAssertThrowsError(try AccessController(identities: identities))
    }
}

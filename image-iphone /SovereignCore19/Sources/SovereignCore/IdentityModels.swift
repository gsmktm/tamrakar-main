import Foundation

/// Conceptual roles only. This is not a claim of identity or permission.
public enum SovereignRole: String, Codable, CaseIterable, Sendable {
    case primaryAdministrator = "owner"
    case royalPrincipal = "king_gyanendra"
    case technicalPrincipal = "openai_delegate"
}

public struct AuthorizedIdentity: Codable, Sendable {
    public let id: String
    public let publicKeyBase64: String

    public init(id: String, publicKeyBase64: String) {
        self.id = id
        self.publicKeyBase64 = publicKeyBase64
    }
}

struct IdentityRoster: Codable {
    let identities: [AuthorizedIdentity]
}

public struct AuthenticationChallenge: Sendable {
    public let id: UUID
    public let payload: Data

    init(id: UUID, payload: Data) {
        self.id = id
        self.payload = payload
    }
}

public enum SovereignError: Error, LocalizedError, Sendable {
    case invalidRoster
    case unregisteredDevice
    case invalidChallenge
    case invalidSignature
    case expiredOrUnauthorized
    case randomGenerationFailed
    case secureEnclaveUnavailable
    case keychainFailure(Int)
    case modelUnavailable
    case invalidPrompt

    public var errorDescription: String? {
        switch self {
        case .invalidRoster:
            return "Access disabled: install three distinct, verified public keys in AuthorizedPrincipals.json."
        case .unregisteredDevice:
            return "This device is not in the approved public-key roster."
        case .invalidChallenge:
            return "Authentication challenge is invalid, expired, or already used."
        case .invalidSignature:
            return "The digital signature did not match the approved key."
        case .expiredOrUnauthorized:
            return "Session expired or access was not authorized. Unlock again."
        case .randomGenerationFailed:
            return "Secure random number generation failed."
        case .secureEnclaveUnavailable:
            return "Secure Enclave is unavailable on this device."
        case .keychainFailure(let code):
            return "Secure credential storage failed (OSStatus \(code))."
        case .modelUnavailable:
            return "The on-device Apple language model is unavailable on this device or region."
        case .invalidPrompt:
            return "Prompt must contain between 1 and 3,000 characters."
        }
    }
}

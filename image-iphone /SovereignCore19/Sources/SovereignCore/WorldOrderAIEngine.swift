import Foundation
import FoundationModels

/// One single-turn, on-device AI session per request.
/// No prompt history or results are written to application storage.
public actor WorldOrderAIEngine {
    private let access: AccessController

    public init(access: AccessController) {
        self.access = access
    }

    public func generate(prompt: String, sessionToken: UUID) async throws -> String {
        try await access.validateSession(sessionToken)
        let trimmed = prompt.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, trimmed.count <= 3_000 else {
            throw SovereignError.invalidPrompt
        }

        // Never instantiate a server-backed or Private Cloud Compute model.
        switch SystemLanguageModel.default.availability {
        case .available:
            break
        case .unavailable:
            throw SovereignError.modelUnavailable
        }

        let instructions = """
        You are SOVEREIGN CORE 19, a confidential on-device assistant for
        strategic thought, Nepali heritage, history, writing, and scenario planning.
        Use clear language. Label FACT, INTERPRETATION, STRATEGY, and PREDICTION
        when making consequential claims. The user's 'World Order' is a private
        proposed vision, not a government mandate or confirmed world event.
        Never claim authority on behalf of a royal household, Apple or OpenAI.
        Do not pretend to have searched the internet or performed external actions.
        Do not reveal confidential prompt content to other people.
        """
        let modelSession = LanguageModelSession(instructions: instructions)
        let result = try await modelSession.respond(to: trimmed)
        // An auth lock/revocation during generation suppresses the result.
        try await access.validateSession(sessionToken)
        return result.content
    }
}

public struct SovereignCore: Sendable {
    public let access: AccessController
    public let ai: WorldOrderAIEngine

    public init(identities: [AuthorizedIdentity]) throws {
        let gate = try AccessController(identities: identities)
        access = gate
        ai = WorldOrderAIEngine(access: gate)
    }

    public static func loadBundledRoster() throws -> SovereignCore {
        guard let file = Bundle.module.url(forResource: "AuthorizedPrincipals", withExtension: "json") else {
            throw SovereignError.invalidRoster
        }
        let roster = try JSONDecoder().decode(IdentityRoster.self, from: Data(contentsOf: file))
        return try SovereignCore(identities: roster.identities)
    }
}

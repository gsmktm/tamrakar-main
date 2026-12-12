import SwiftUI
import UIKit

/// Adaptive iPhone screen UI. No Apple fold hardware specifications assumed.
@MainActor
public struct SovereignConsoleView: View {
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass

    @State private var core: SovereignCore?
    @State private var token: UUID?
    @State private var identityLabel = "Locked"
    @State private var publicKey = ""
    @State private var prompt = ""
    @State private var response = ""
    @State private var notice = ""
    @State private var processing = false
    @State private var screenCaptured = false

    public init() {}

    public var body: some View {
        NavigationStack {
            Group {
                if token == nil {
                    enrollmentAndLock
                } else if horizontalSizeClass == .regular {
                    HStack(alignment: .top, spacing: 20) {
                        promptPane.frame(maxWidth: .infinity)
                        responsePane.frame(maxWidth: .infinity)
                    }
                    .padding(20)
                } else {
                    VStack(spacing: 18) {
                        promptPane
                        responsePane
                    }
                    .padding(20)
                }
            }
            .navigationTitle("Sovereign Core ∞19")
            .toolbar {
                if token != nil {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button("Lock", systemImage: "lock.fill") { lockAndWipe() }
                    }
                }
            }
            // Hide app content when switching apps; not screenshot-proof.
            .overlay {
                if scenePhase != .active || screenCaptured {
                    Color.black.ignoresSafeArea().overlay {
                        Label("Private · Locked", systemImage: "lock.shield")
                            .foregroundStyle(.white)
                    }
                }
            }
            .task {
                screenCaptured = UIScreen.main.isCaptured
                do { core = try SovereignCore.loadBundledRoster() }
                catch { notice = "Fail-closed setup: \(error.localizedDescription)" }
            }
            .onChange(of: scenePhase) { _, newValue in
                if newValue != .active { lockAndWipe() }
            }
            .onReceive(NotificationCenter.default.publisher(for: UIScreen.capturedDidChangeNotification)) { _ in
                screenCaptured = UIScreen.main.isCaptured
                if screenCaptured { lockAndWipe() }
            }
        }
    }

    private var enrollmentAndLock: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Label("PRIVATE · OFFLINE-FIRST", systemImage: "lock.shield")
                    .font(.headline)
                Text("Three authorized device keys. No public login, telemetry, or cloud AI API.")
                    .foregroundStyle(.secondary)
                Button("Generate / show my device public key") { showPublicKey() }
                    .buttonStyle(.bordered)
                if !publicKey.isEmpty {
                    Text("Public key (safe to share only with the credential administrator):")
                        .font(.caption)
                    Text(publicKey)
                        .font(.system(.caption, design: .monospaced))
                        .textSelection(.enabled)
                }
                Button("Unlock with approved device key") { unlock() }
                    .buttonStyle(.borderedProminent)
                    .disabled(core == nil || processing)
                if !notice.isEmpty { Text(notice).font(.footnote).foregroundStyle(.secondary) }
            }
            .frame(maxWidth: 620, alignment: .leading)
            .padding(24)
        }
    }

    private var promptPane: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(identityLabel).font(.caption).foregroundStyle(.secondary)
            Text("Private analysis").font(.headline)
            TextEditor(text: $prompt)
                .scrollContentBackground(.hidden)
                .padding(8)
                .frame(minHeight: 180)
                .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
            Button(processing ? "Processing locally…" : "Generate on device") { generate() }
                .buttonStyle(.borderedProminent)
                .disabled(processing || prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            if !notice.isEmpty { Text(notice).font(.caption).foregroundStyle(.secondary) }
        }
    }

    private var responsePane: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                Text("Private result").font(.headline)
                Text(response.isEmpty ? "No result stored. Each request starts a new local model session." : response)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .textSelection(.enabled)
            }
            .padding(14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.secondary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12))
        }
    }

    private func showPublicKey() {
        do { publicKey = try SecureEnclaveIdentitySigner().publicKeyBase64() }
        catch { notice = error.localizedDescription }
    }

    private func unlock() {
        guard let core else { return }
        processing = true
        Task {
            defer { processing = false }
            do {
                guard !screenCaptured else { throw SovereignError.expiredOrUnauthorized }
                let signer = SecureEnclaveIdentitySigner()
                let key = try signer.publicKeyBase64()
                guard let identity = await core.access.principalID(forPublicKeyBase64: key) else {
                    throw SovereignError.unregisteredDevice
                }
                let challenge = try await core.access.beginChallenge(for: identity)
                let signature = try signer.sign(challenge.payload)
                token = try await core.access.completeChallenge(id: challenge.id, signatureDER: signature)
                identityLabel = identity
                notice = "Unlocked locally. Session expires after five minutes."
            } catch { notice = error.localizedDescription }
        }
    }

    private func generate() {
        guard let core, let activeToken = token else { return }
        processing = true
        response = ""
        notice = "Local model · no outbound app request"
        Task {
            defer { processing = false }
            do {
                let result = try await core.ai.generate(prompt: prompt, sessionToken: activeToken)
                // Avoid restoring the result if background locking happened mid-generation.
                if token == activeToken, scenePhase == .active, !screenCaptured { response = result }
            } catch { if token == activeToken { notice = error.localizedDescription } }
        }
    }

    private func lockAndWipe() {
        if let token, let core {
            Task { await core.access.revokeSession(token) }
        }
        token = nil
        identityLabel = "Locked"
        response = ""
        prompt = ""
        publicKey = ""
        processing = false
    }
}

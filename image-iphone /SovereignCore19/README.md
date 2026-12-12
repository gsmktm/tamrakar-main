# SOVEREIGN CORE ∞19

**Private concept software module for an imagined “iPhone 19 Fold — World Order Edition”.**
This is independent Swift source code, **not** an Apple device, an OpenAI model deployment,
or an affiliation with a royal household, Apple, or OpenAI.

## What you get

- One Swift Package, `SovereignCore`, designed for an iOS 26+ compatible Apple Intelligence iPhone.
- Offline-first text generation using `SystemLanguageModel.default` and **only** `LanguageModelSession` from Apple's on-device Foundation Models framework.
- Three fixed identity slots: `owner`, `king_gyanendra`, `openai_delegate`.
- Offline P-256 challenge-response authentication. Each participant's private signing key is created and held by **their own device's Secure Enclave**, with user-presence approval.
- A one-minute, one-use challenge and five-minute memory-only login session.
- No application web endpoints, analytics SDK, account server, prompt history database, or cloud model fallback.
- SwiftUI UI that adapts to narrow/wide displays, clears input/output on backgrounding, and attempts to shield detected screen recordings/mirroring.

## Important: safe by default

`Sources/SovereignCore/Resources/AuthorizedPrincipals.json` contains **empty public-key fields**. Therefore all model access is *disabled*. Names or titles are not credentials. Do not fill these slots with anyone else's keys without verified consent.

## Enrollment and setup (performed on each authorized person's own device)

1. Open this Swift Package as a local package in Xcode on a Mac. Build an iOS host app with `SovereignConsoleView()` as its root view. This package is **not** itself a signed `.ipa` application.
2. Run the host on an eligible physical iPhone. Choose **Generate / show my device public key**. The keypair is generated using Apple's Secure Enclave on that phone; **do not move or send the private key**.
3. Obtain a separate verified public key and consent from each of the three intended principals. A label such as `king_gyanendra` or `openai_delegate` is **not identity verification**.
4. The person maintaining the trusted build places the three **distinct Base64-encoded P-256 X9.63 public keys** into the JSON roster and builds/releases the authorized app. Distribution, signing, verification, and access approval are external manual processes, not handled by this module.
5. Each enrolled device uses **Unlock with approved device key** to sign a fresh local challenge. Signing invokes Secure Enclave's user-presence requirement. Unapproved devices are denied.
6. After opening, the module runs a fresh on-device AI session for each prompt and does not persist the prompt or response as app data.

### Sample host app

```swift
import SwiftUI
import SovereignCore

@main
struct SovereignDemoApp: App {
    var body: some Scene {
        WindowGroup { SovereignConsoleView() }
    }
}
```

A host app should provide an `NSFaceIDUsageDescription` explaining why device authentication is needed and should turn off iCloud app-data backup for any future vault it adds. No sensitive values should be embedded in source control.

## Threat model and limits

This module is *private by design*, **not invisible or impossible to observe**. A compromised/jailbroken device, physical surveillance, screenshots/photographs, OS diagnostics, developer instrumentation, keyboard extensions, screen-sharing tools, and platform-level operations are outside the protection guaranteed by this source. Device/region support and the model's initial download are prerequisites; the operating system may communicate for its own purposes even when this app has no network code. User-approved screen captures can reveal visible content. Background-cover and capture-detection behavior are best effort, not screenshot-prevention guarantees.

The bundled JSON contains public keys, which are not secret. A modified copy of an app or compromised build chain can bypass application logic. Real three-person-only deployment requires verified enrollment, hardened signed distribution, independent audit, managed device hygiene, and appropriate revocation/rotation procedures. There is no central revocation service here; replacing the trusted build/roster is required for changes. Neither His Majesty King Gyanendra nor anyone at OpenAI has been enrolled or contacted.

No action in government, diplomacy, finance, communications, or external services is implemented. The name **World Order** denotes the creator's envisioned analysis theme, not actual political authority.

## Status

Source-code prototype only. Syntax can be checked without Apple frameworks; actual compile, Secure Enclave authentication, on-device AI availability, privacy, and runtime security must be tested on supported Apple hardware with Xcode and an independent review. **Nothing has been deployed, published, or sent to any third party.**

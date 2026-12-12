// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "SovereignCore19",
    platforms: [.iOS(.v26)],
    products: [.library(name: "SovereignCore", targets: ["SovereignCore"])],
    targets: [
        .target(name: "SovereignCore", resources: [.process("Resources")]),
        .testTarget(name: "SovereignCoreTests", dependencies: ["SovereignCore"])
    ]
)

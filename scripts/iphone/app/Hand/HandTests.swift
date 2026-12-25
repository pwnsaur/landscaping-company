import XCTest

/// The finger on the phone: takes jobs from the Mac, does them in Safari and says when each is done.
final class HandTests: XCTestCase {
    /// Xcode's tests aren't made to run for hours. The Mac starts a new one when this ends.
    let shift: TimeInterval = 55 * 60
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let jobFile = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        .appendingPathComponent("job.json")
    var lastId = -1

    /// The Mac puts jobs into this app's own folder over the cable, so no network permission is needed.
    func nextJob() -> [String: Any]? {
        guard let data = try? Data(contentsOf: jobFile),
              let job = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let id = (job["id"] as? NSNumber)?.intValue, id != lastId else { return nil }
        lastId = id
        return job
    }

    /// Answers go out as printed lines, which Xcode passes on to the Mac.
    func say(_ answer: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: answer) else { return }
        print("HAND " + data.base64EncodedString())
        fflush(stdout)
    }

    func testHand() throws {
        continueAfterFailure = true
        safari.activate()
        _ = nextJob() // one left over from last time
        say(["ready": true])

        let end = Date().addingTimeInterval(shift)
        while Date() < end {
            guard let job = nextJob(), let what = job["do"] as? String else { usleep(30_000); continue }
            var answer: [String: Any] = ["id": job["id"] ?? 0]
            switch what {
            case "play":
                let paths = job["paths"] as? [[[NSNumber]]] ?? []
                if let problem = HandPlay(paths, turned) { answer["error"] = problem }
            case "type": safari.typeText(job["text"] as? String ?? "")
            case "home": XCUIDevice.shared.press(.home)
            case "activate": safari.activate()
            case "rotate": XCUIDevice.shared.orientation = orientation(job["to"] as? String)
            case "tree": answer["tree"] = safari.debugDescription
            default: answer["error"] = "The finger doesn't know \(what)"
            }
            say(answer)
        }
    }

    func orientation(_ name: String?) -> UIDeviceOrientation {
        switch name {
        case "left": return .landscapeLeft
        case "right": return .landscapeRight
        default: return .portrait
        }
    }

    /// The same as `UIInterfaceOrientation`, which counts left and right the other way round.
    var turned: Int {
        switch XCUIDevice.shared.orientation {
        case .landscapeLeft: return 3
        case .landscapeRight: return 4
        default: return 1
        }
    }
}

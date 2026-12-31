package dev.heydeepak.site.pages

import androidx.compose.runtime.Composable
import com.varabyte.kobweb.core.Page
import dev.heydeepak.site.*
import dev.heydeepak.site.components.*
import org.jetbrains.compose.web.dom.Text

private val workHead = PageHead(
    title = "Work · $HERO_NAME",
    description = "Six client SDKs at VideoSDK, four of them on one shared core, AI agents that build and wait for a yes, and Buddy, a personal assistant.",
    url = "https://heydeepak.dev$WORK_PATH",
    image = "https://heydeepak.dev/og.png",
)

private val opening = Opening(
    "galaxy",
    "Six SDKs, a team of agents, and me. Ask me about any of it.",
    doors = listOf("sdks", "buddy", "before"),
)

private val points = listOf(
    Point("sdks", "What does Deepak lead?", "Six SDKs at ${Profile.COMPANY}. They bring live video and voice into other apps.", "job role title now current maintain maintains company"),
    Point("core", "How do four SDKs share one core?", "Deepak led the move, and all four came out on the same day.", "voice agents architecture shared"),
    Point("android", "And Android itself?", "A new API in Kotlin only, and 22 releases in 11 months.", "java version versions"),
    Point("camera", "What about the camera effects?", "Auto-framing, low light and style, on the phone’s GPU. Deepak wrote all of it.", "video webrtc filters crash bug metal opengl gpu"),
    Point("agents", "How does the team work with AI agents?", "A person approves the plan. Only then the agents build.", "claude factory plugin automation review"),
    Point("buddy", "And who are you?", "Buddy. You talk to me on the phone, and I run a team of agents on Deepak’s computer.", "assistant app phone"),
    Point("before", "Where was Deepak before?", "At Ubuy, with 3 million+ shoppers, and at The Streamliners, with 10+ Android apps.", "education university college degree study experience career history past company"),
    Point("own", "What else is there?", "Murmur, which understands speech on the device, and FaangX, which taught developers Kotlin.", "side projects hobby teaching awards prizes"),
    Point("tools", "Which tools?", "Kotlin first. Then everything for video, voice and agents.", "tech stack skills languages technologies know"),
    Point("reach", "How do I reach Deepak?", "Write an email. A person answers.", "contact email address hire linkedin github cv"),
)

/** The Buddy screens that show the work, not the private parts of a day. */
private val shownScreens = listOf("chat.webp", "approval.webp", "wiki.webp")

/** heydeepak.dev/work: the resume as questions. Facts only from Content.kt, which says what the resume says. */
@Page
@Composable
fun WorkPage() = AskPage(
    head = workHead,
    opening = opening,
    points = points,
    here = WORK_PATH,
    title = { Lines("What Deepak", "builds.") },
    meta = { Text("${Profile.LEVEL}, ${Profile.TITLE}") },
    mapSays = "${points.size} questions, and my short answers. Pick one, or read them all.",
    end = {
        BuddySays("That’s the work. Do you want to see how it feels?")
        Choices {
            MainDoor("/#factory", "Approve a plan yourself")
            Door(Posts.selfRepair.path, "Read about one night")
        }
    },
) {
    Answer("sdks") {
        Say("${clientSdks.dropLast(1).joinToString(", ")} and ${clientSdks.last()}. The job is to plan the work, review and merge the pull requests, run the releases, and step in when an enterprise customer is stuck.")
        Say("${Profile.LEVEL} and ${Profile.TITLE}, since May 2025.")
    }
    Answer("core") {
        Say("One core does the work underneath for Android, iOS, Flutter and React Native, and each of them keeps its own API on top.")
        Facts(*sharedCoreReleases.map { Fact(it.name, "${it.version}, October 2026") }.toTypedArray())
        Say("AI voice agents work through the same core. Deepak added them there, and to the Android SDK.")
        Say("Made with ${listOfTools("work/shared-core")}.")
    }
    Answer("android") {
        Say("The 1.x to 2.x SDK in production was Java. Deepak owned the next major version, 3.x: an API in Kotlin only, with 227 files and 13.6k lines of Java interop removed.")
        Say("With it came API checks, docs made with Dokka, and the release flow to Maven Central.")
        Ways(Way("Every version on Maven Central", caseStudies.firstNotNullOf { it.proof }.href))
    }
    Answer("camera") {
        Say("OpenGL ES on Android and Metal on iOS, from the first line to the release in Android 3.0.")
        Say("Two more things from the same corner. The WebRTC library got its own name inside, so VideoSDK runs beside another WebRTC SDK in one app. And a deadlock that froze all remote video is gone.")
    }
    Answer("agents") {
        Say("${Factory.APPROVAL} ${Factory.ROLES}")
        Say("Deepak built this for the SDK team, as a ${Factory.WHAT}. It’s private, so there’s no public link. But on the home page you can approve a plan yourself.")
        Ways(Way("Approve a plan", "/#factory"))
    }
    Answer("buddy") {
        Say("Buddy answers simple things itself, and gives the real work to specialist agents on Deepak’s own computer. Risky steps can wait for a tap on the phone. And it keeps a wiki, so it remembers what was decided and why.")
        Pictures(
            "The real app, with sample data: ask for a fix, approve it on the phone, and what Buddy remembers.",
            buddyShots.filter { it.file in shownScreens }.map { Picture("/buddy/${it.file}", it.alt, it.width, it.height) },
        )
        Ways(Way("Hey Buddy, the app", "/heybuddy/"), Way("Buddy on GitHub", buddyProject.url), Way("The night it repaired itself", Posts.selfRepair.path))
    }
    Answer("before") {
        Facts(*careerLog.filterNot { it.isCurrent }.map { job -> Fact(job.org, (listOf("${job.role}, ${job.period}.") + job.points).joinToString(" ")) }.toTypedArray())
    }
    Answer("own") {
        Facts(*sideProjects.map { Fact(it.name, it.description) }.toTypedArray())
        Ways(*sideProjects.map { Way(it.urlLabel, it.url) }.toTypedArray())
        Say("And some prizes and programs on the way: ${recognition.joinToString(", ")}.")
    }
    Answer("tools") {
        Facts(*stackGroups.map { Fact(it.key, it.items.joinToString(", ")) }.toTypedArray())
    }
    Answer("reach") {
        Say("The resume has the rest, on one page.")
        Ways(
            Way("Write to Deepak", "mailto:${Profile.EMAIL}"), Way("Resume", Profile.RESUME), Way("LinkedIn", Profile.LINKEDIN),
            Way("GitHub", Profile.GITHUB), Way("Medium", Profile.MEDIUM),
        )
    }
}

private fun listOfTools(path: String): String {
    val tools = caseStudies.first { it.path == path }.chips
    return "${tools.dropLast(1).joinToString(", ")} and ${tools.last()}"
}

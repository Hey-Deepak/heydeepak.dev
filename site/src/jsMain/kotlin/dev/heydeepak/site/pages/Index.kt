package dev.heydeepak.site.pages

import androidx.compose.runtime.Composable
import com.varabyte.kobweb.core.Page
import dev.heydeepak.site.*
import dev.heydeepak.site.components.*
import org.jetbrains.compose.web.dom.*

/** The old home page's hash links (`/#ship`) go to the terminal; `#contact` is a scene here too. */
private val terminalLinks = SiteSection.entries.map { it.id }.filter { it != CONTACT_ID }

private const val PLAN = "plan"
private const val BUILT = "built"

/** heydeepak.dev: Buddy introduces Deepak, scene by scene. film/home.js plays it; without the script it reads from top to bottom. */
@Page
@Composable
fun HomePage() {
    FilmPage(FilmScript.HOME)
    SiteHeader()
    FilmCanvas()
    Main(attrs = { id("main"); classes("story-line"); attr("data-terminal", terminalLinks.joinToString(" ")) }) {
        Scene("hello", "face", "Hi. I’m Buddy, one of them. And who are you?", isFirst = true, title = { Lines(HERO_NAME, "builds teams", "of AI agents.") }) {
            Choices {
                Visitor("core", "hiring", "I’m hiring")
                Visitor("factory", "product", "I build a product")
                Visitor("night", "looking", "Just looking")
                AskMe()
            }
        }
        Scene(
            "core", "galaxy",
            "Android, iOS, Flutter, React Native, JavaScript and React, at ${Profile.COMPANY}. Deepak led the move of the four mobile ones onto one core, and they shipped on the same day.",
            title = { Lines("Six SDKs.", "Four already", "share one core.") },
        ) {
            Choices {
                NextScene("factory", "How do the agents work?")
                Door(WORK_PATH, "All the work")
                AskMe()
            }
        }
        Scene(
            "factory", "plan",
            "Look, everything stopped. The plan is ready, and the agents wait for a person. Today that’s you.",
            title = { Lines("Nothing is built", "before a person", "says yes.") },
        ) {
            ChoicesWhen(PLAN) {
                Action("approve", "Approve the plan", isMain = true)
                Action("back", "Send it back")
            }
            ChoicesWhen(BUILT) {
                NextScene("night", "What happens at night?")
                AskMe()
            }
        }
        Scene(
            "night", "moon",
            "Deepak went to bed, and I made ${OneNight.TRIES} tries at ${OneNight.REPAIRS} repairs. A second agent checked every change. It can’t edit anything. It can only say yes or no.",
            title = { Lines("One night,", "I repaired", "myself.") },
        ) {
            Choices {
                Door("#no", "And what did it say?")
                AskMe()
            }
        }
        Scene(
            "no", "no",
            "And ${OneNight.LIVE} repairs went live. Deepak would rather have ${OneNight.REFUSED} times no than one bad install.",
            title = {
                Text("It said no")
                Br()
                B(attrs = { classes("count"); attr("data-times", "${OneNight.REFUSED}") }) { Text("${OneNight.REFUSED}") }
                Text(" times.")
            },
        ) {
            Choices {
                NextScene(CONTACT_ID, "How do I reach Deepak?")
                Door(Posts.selfRepair.path, "Read about that night")
                AskMe()
            }
        }
        Scene(CONTACT_ID, "human", "I only know a few answers. Deepak knows the rest.", title = { Lines("Now talk", "to the human.") }) {
            Choices {
                MainDoor("mailto:${Profile.EMAIL}", "Write to Deepak")
                ExternalLink(Profile.RESUME) { Text("Resume") }
                ExternalLink(Profile.LINKEDIN) { Text("LinkedIn") }
                ExternalLink(Profile.GITHUB) { Text("GitHub") }
            }
            P(attrs = { classes("small") }) {
                Text("Last updated $LAST_UPDATED. Do you like to type? ")
                A(href = "/terminal") { Text("There’s a terminal too") }
                Text(".")
            }
        }
    }
    BuddyFigure()
    Div(attrs = { classes("tags"); attr("aria-hidden", "true") })
}

@Composable
private fun Scene(id: String, picture: String, says: String, title: @Composable () -> Unit, isFirst: Boolean = false, choices: @Composable () -> Unit) {
    Section(attrs = {
        id(id)
        classes("scene")
        if (isFirst) classes("on")
        attr("data-picture", picture)
        if (picture == "galaxy") galaxyArms { name, value -> attr(name, value) }
    }) {
        if (isFirst) H1(attrs = { classes("title") }) { title() } else H2(attrs = { classes("title") }) { title() }
        Div(attrs = { classes("talk") }) {
            P(attrs = { classes("you") })
            BuddySays(says)
            choices()
        }
    }
}

/** An answer to "who are you?": it decides which scene comes next, and which ones after that. */
@Composable
private fun Visitor(scene: String, who: String, label: String) = A(href = "#$scene", attrs = { attr("data-who", who) }) { Text(label) }

/** Leads to the scene the visitor hasn't seen yet; [scene] is only the way for a browser without scripts. */
@Composable
private fun NextScene(scene: String, label: String) = A(href = "#$scene", attrs = { attr("data-next", "") }) { Text(label) }

/** The factory's buttons before ([PLAN]) and after ([BUILT]) the visitor says yes. */
@Composable
private fun ChoicesWhen(state: String, choices: @Composable () -> Unit) = Div(attrs = {
    classes("ask")
    attr("data-when", state)
    if (state == BUILT) attr("hidden", "")
}) { choices() }

@Composable
private fun Action(name: String, label: String, isMain: Boolean = false) = Button(attrs = {
    attr("type", "button")
    attr("data-do", name)
    if (isMain) classes("main-door")
}) { Text(label) }

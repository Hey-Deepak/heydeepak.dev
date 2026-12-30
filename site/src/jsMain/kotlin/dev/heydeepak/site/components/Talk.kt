package dev.heydeepak.site.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import dev.heydeepak.site.*
import org.jetbrains.compose.web.attributes.ButtonType
import org.jetbrains.compose.web.attributes.type
import org.jetbrains.compose.web.dom.*

// The parts of the film pages. Everything a page says is in its HTML; the scripts in public/film/ add the film,
// Buddy's moves and the field to ask in.

private const val MAIN_ID = "main"
private const val BUDDY_LOOKS = "Buddy, a small robot with an amber helmet and teal eyes"
const val WORK_PATH = "/work"
const val CONTACT_ID = "contact"

@Composable
fun SiteHeader(here: String? = null) {
    A(href = "#$MAIN_ID", attrs = { classes("skip") }) { Text("Skip to the text") }
    Header(attrs = { classes("top") }) {
        A(href = "/") { Text("Deepak") }
        Nav(attrs = { attr("aria-label", "Pages") }) {
            listOf("Work" to WORK_PATH, "Articles" to Posts.PATH, "Contact" to "/#$CONTACT_ID").forEach { (label, href) ->
                A(href = href, attrs = { if (href == here) attr("aria-current", "page") }) { Text(label) }
            }
        }
    }
}

/** Where the script draws Buddy. Only the first one on a page is read aloud. */
@Composable
fun BuddyFigure(isFirst: Boolean = true) = Canvas(attrs = {
    classes("buddy")
    attr("width", "24")
    attr("height", "22")
    if (isFirst) {
        attr("role", "img")
        attr("aria-label", BUDDY_LOOKS)
    } else attr("aria-hidden", "true")
})

@Composable
fun FilmCanvas() = Canvas(attrs = { classes("film"); attr("aria-hidden", "true") })

@Composable
fun BuddySays(text: String) = P(attrs = { classes("say") }) { Text(text) }

/** A heading that breaks where it should. */
@Composable
fun Lines(vararg lines: String) = lines.forEachIndexed { index, line ->
    if (index > 0) Br()
    Text(line)
}

@Composable
fun Choices(content: @Composable () -> Unit) = Div(attrs = { classes("ask") }) { content() }

/** Becomes a field when it's pressed. */
@Composable
fun AskMe() = Button(attrs = { type(ButtonType.Button); classes("listen") }) { Text("Ask me") }

@Composable
fun MainDoor(href: String, label: String) = A(href = href, attrs = { classes("main-door") }) { Text(label) }

@Composable
fun Door(href: String, label: String) = A(href = href) { Text(label) }

/** The galaxy's arms are the client SDKs; the ones on the shared core burn. */
fun galaxyArms(set: (String, String) -> Unit) {
    set("data-arms", clientSdks.joinToString(","))
    set("data-burning", "$ON_SHARED_CORE")
}

/** The first screen: the film with the title and what Buddy says about the page. */
@Composable
fun Hero(opening: Opening, title: @Composable () -> Unit, meta: (@Composable () -> Unit)? = null, choices: @Composable () -> Unit) {
    Section(attrs = {
        classes("hero")
        attr("data-picture", opening.picture)
        if (opening.picture == "galaxy") galaxyArms { name, value -> attr(name, value) }
    }) {
        FilmCanvas()
        Div(attrs = { classes("head") }) {
            H1(attrs = { classes("title") }) { title() }
            meta?.let { P(attrs = { classes("meta") }) { it() } }
        }
        Div(attrs = { classes("speaks") }) {
            BuddyFigure()
            Div(attrs = { classes("talk") }) {
                BuddySays(opening.says)
                Choices(choices)
            }
        }
    }
}

private val LocalPoints = staticCompositionLocalOf<List<Point>> { emptyList() }

/**
 * A page you can ask: its short version, a map of the [points] with Buddy's one-line answers, then an [Answer] for each.
 * [end] is what Buddy says after the last one.
 */
@Composable
fun AskPage(
    head: PageHead,
    opening: Opening,
    points: List<Point>,
    here: String,
    title: @Composable () -> Unit,
    meta: @Composable () -> Unit,
    mapSays: String,
    end: @Composable () -> Unit,
    answers: @Composable () -> Unit,
) {
    FilmPage(FilmScript.PAGE, head)
    SiteHeader(here)
    Main(attrs = { id(MAIN_ID); classes("asks") }) {
        Hero(opening, title, meta) {
            opening.doors.forEach { id -> Door("#$id", points.first { it.id == id }.question) }
            AskMe()
        }
        QuestionMap(points, mapSays)
        Div(attrs = { classes("read") }) {
            Rail(points)
            Article { CompositionLocalProvider(LocalPoints provides points) { answers() } }
        }
        Section(attrs = { classes("end") }) { end() }
    }
}

/** The whole page in one look: every question with its short answer, and the road between them. */
@Composable
private fun QuestionMap(points: List<Point>, says: String) = Nav(attrs = { id("map"); classes("map"); attr("aria-label", "Map of this page") }) {
    BuddySays(says)
    Div(attrs = { classes("route") }) {
        Canvas(attrs = { classes("road"); attr("aria-hidden", "true") })
        BuddyFigure(isFirst = false)
        Ol {
            points.forEach { point ->
                Li { A(href = "#${point.id}") { B { Text(point.question) }; Text(" "); Span { Text(point.short) } } }
            }
        }
    }
}

/** The questions again, beside the text; on a phone they open from the bar at the bottom. */
@Composable
private fun Rail(points: List<Point>) = Nav(attrs = { classes("rail"); attr("aria-label", "Questions") }) {
    BuddyFigure(isFirst = false)
    Ol { points.forEach { point -> Li { A(href = "#${point.id}") { Text(point.question) } } } }
}

/** The answer to the question [id], which must be one of the page's points: Buddy's line first, then the [story]. */
@Composable
fun Answer(id: String, story: @Composable () -> Unit) {
    val point = LocalPoints.current.first { it.id == id }
    Section(attrs = { id(id); classes("point"); attr("data-also", point.also) }) {
        H2 { Text(point.question) }
        P(attrs = { classes("say", "short") }) { Text(point.short) }
        story()
    }
}

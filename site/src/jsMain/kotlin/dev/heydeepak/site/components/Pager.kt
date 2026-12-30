package dev.heydeepak.site.components

import androidx.compose.runtime.*
import dev.heydeepak.site.*
import kotlinx.browser.document
import kotlinx.browser.window
import org.jetbrains.compose.web.dom.*
import org.w3c.dom.HTMLElement
import org.w3c.dom.events.Event
import org.w3c.dom.events.KeyboardEvent
import kotlin.math.roundToInt

private const val MAIN_ID = "main"
private const val QUIT_KEY = "q"
private const val DONE = 100

/** An article: opened in `less`, set for reading. */
@Composable
fun PostPage(post: Post, body: @Composable () -> Unit) {
    Pager(post.head, "~/articles/${post.file}", post.file, back = Posts.PATH, backLabel = "all articles") {
        Article(attrs = { classes("post") }) {
            PagerPrompt("less ${post.file}")
            H1(attrs = { classes("post-title") }) { Text(post.title) }
            P(attrs = { classes("post-meta") }) {
                PostDate(post)
                Text("$DOT_SEP${post.minutes} min read$DOT_SEP$HERO_NAME")
            }
            body()
        }
        Footer(attrs = { classes("post-end") }) {
            P {
                Text("Questions, or a better idea? ")
                A(href = "mailto:${Profile.EMAIL}") { Text("Write to me") }
                Text(". New articles also arrive by ")
                A(href = Posts.FEED) { Text("RSS") }
                Text(".")
            }
        }
    }
}

/**
 * The page around it: a title bar, the text, and the pager's own last line, which shows how far you are.
 * `q` goes [back], as in `less`; the same line is a link for everyone who has no keyboard.
 */
@Composable
fun Pager(head: PageHead, title: String, file: String, back: String, backLabel: String, content: @Composable () -> Unit) {
    var percent by remember { mutableStateOf<Int?>(null) }
    DisposableEffect(head.url) {
        val restore = applyPageHead(head)
        val onScroll: (Event) -> Unit = { percent = readPercent() }
        val onKey: (Event) -> Unit = { event ->
            val key = event as KeyboardEvent
            if (key.key == QUIT_KEY && !key.ctrlKey && !key.metaKey && !key.altKey) window.location.href = back
        }
        if (!isExporting()) percent = readPercent()
        window.addEventListener("scroll", onScroll)
        window.addEventListener("resize", onScroll)
        window.addEventListener("keydown", onKey)
        onDispose {
            window.removeEventListener("scroll", onScroll)
            window.removeEventListener("resize", onScroll)
            window.removeEventListener("keydown", onKey)
            restore()
        }
    }
    Div(attrs = { classes("pager") }) {
        A(href = "#$MAIN_ID", attrs = { classes("skip-link") }) { Text("Skip to the text") }
        Header(attrs = { classes("pager-top") }) {
            A(href = "/", attrs = { classes("pager-home") }) { Text("heydeepak.dev") }
            Span(attrs = { classes("pager-path") }) { Text(title) }
        }
        Main(attrs = { id(MAIN_ID); classes("pager-text") }) { content() }
        Nav(attrs = { classes("less"); attr("aria-label", "Pager") }) {
            Span(attrs = { classes("less-file"); attr("aria-hidden", "true") }) {
                Text(file + percent?.let { if (it >= DONE) "  (END)" else "  $it%" }.orEmpty())
            }
            A(href = back, attrs = { classes("less-back") }) {
                Span(attrs = { classes("less-key"); attr("aria-hidden", "true") }) { Text(QUIT_KEY) }
                Text(backLabel)
            }
        }
    }
}

/** How much of the page has been shown, as `less` counts it: the last visible line, not the first. */
private fun readPercent(): Int {
    val page = document.documentElement ?: return DONE
    return ((window.scrollY + window.innerHeight) / page.scrollHeight * DONE).roundToInt().coerceIn(0, DONE)
}

@Composable
fun PagerPrompt(command: String) {
    P(attrs = { classes("pager-prompt"); attr("aria-hidden", "true") }) {
        Span(attrs = { classes("prompt-sign") }) { Text("$") }
        Text(command)
    }
}

private val timeTag = ElementBuilder.createBuilder<HTMLElement>("time")
private val quoteTag = ElementBuilder.createBuilder<HTMLElement>("blockquote")
private val figureTag = ElementBuilder.createBuilder<HTMLElement>("figure")
private val captionTag = ElementBuilder.createBuilder<HTMLElement>("figcaption")

@Composable
fun PostDate(post: Post) {
    TagElement(timeTag, { attr("datetime", post.date) }) { Text(post.date) }
}

// ── What an article is written with ──

@Composable
fun Say(text: String) = P { WithCode(text, POST_CODE) }

/** Somebody's own words. */
@Composable
fun Quote(text: String) = TagElement(quoteTag, null) { P { Text(text) } }

@Composable
fun Title(text: String) = H2 { Text(text) }

/** Numbered steps, or examples: a bold [first] and what follows it. */
class Step(val first: String, val then: String)

@Composable
fun Steps(vararg steps: Step) = Ol(attrs = { classes("post-steps") }) {
    steps.forEach { step -> Li { B { Text(step.first) }; Text(" "); WithCode(step.then, POST_CODE) } }
}

/** A picture of an article: [file] is its name after the slug, [alt] says what it shows, [width] and [height] keep its place while it loads. */
class Picture(val file: String, val alt: String, val width: Int, val height: Int)

/** One picture, or two side by side to compare, wider than the text. [first] marks the one at the top, which loads at once. */
@Composable
fun Pictures(post: Post, caption: String, vararg pictures: Picture, first: Boolean = false) =
    TagElement(figureTag, { classes("pics"); if (pictures.size > 1) classes("is-pair") }) {
        pictures.forEach { picture ->
            Img(src = post.picture(picture.file), alt = picture.alt) {
                attr("width", picture.width.toString())
                attr("height", picture.height.toString())
                if (!first) attr("loading", "lazy")
            }
        }
        TagElement(captionTag, null) { Text(caption) }
    }

/** One row of [Tally]: [count] marks in the colour of [kind], then what they are. */
class TallyRow(val count: Int, val mark: Char, val kind: String, val label: String)

/** A count drawn in text: one mark for each. The labels say the numbers, so the marks are decoration. */
@Composable
fun Tally(caption: String, vararg rows: TallyRow) = TagElement(figureTag, { classes("tally") }) {
    Ul {
        rows.forEach { row ->
            Li(attrs = { classes("tally-row", "is-${row.kind}") }) {
                Span(attrs = { classes("tally-marks"); attr("aria-hidden", "true") }) { Text(row.mark.toString().repeat(row.count)) }
                Span(attrs = { classes("tally-label") }) { B { Text("${row.count}") }; Text(" ${row.label}") }
            }
        }
    }
    TagElement(captionTag, null) { Text(caption) }
}

/** What was measured [before] and [after] a fix. */
class Measured(val what: String, val before: String, val after: String)

@Composable
fun BeforeAfter(caption: String, vararg rows: Measured) = Table(attrs = { classes("measured") }) {
    Caption { Text(caption) }
    Thead { Tr { listOf("What", "Before", "After").forEach { Th(attrs = { attr("scope", "col") }) { Text(it) } } } }
    Tbody {
        rows.forEach { row ->
            Tr {
                Th(attrs = { attr("scope", "row") }) { Text(row.what) }
                Td { Text(row.before) }
                Td(attrs = { classes("is-after") }) { Text(row.after) }
            }
        }
    }
}

/** One search result: its [place] in the list, its [title], and whether it [answers] the question. */
class Found(val place: Int, val title: String, val answers: Boolean = false)

/** What the same question found [before] and [after] a fix. Places may jump; the numbers are the real ones. */
@Composable
fun FoundPages(caption: String, before: List<Found>, after: List<Found>) = TagElement(figureTag, { classes("found") }) {
    listOf("Before" to before, "After" to after).forEach { (label, pages) ->
        Div {
            P(attrs = { classes("found-label") }) { Text(label) }
            Ol {
                pages.forEachIndexed { index, page ->
                    Li(attrs = {
                        attr("value", page.place.toString())
                        if (page.answers) classes("is-answer")
                        if (index > 0 && page.place > pages[index - 1].place + 1) classes("is-later")
                    }) { Text(page.title) }
                }
            }
        }
    }
    TagElement(captionTag, null) { Text(caption) }
}

private const val POST_CODE = "post-code"

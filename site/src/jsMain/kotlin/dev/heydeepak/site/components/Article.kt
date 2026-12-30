package dev.heydeepak.site.components

import androidx.compose.runtime.*
import dev.heydeepak.site.*
import org.jetbrains.compose.web.dom.*
import org.w3c.dom.HTMLElement

/** An article: a talk about one thing that happened. The page around it is [AskPage]. */
@Composable
fun PostPage(post: Post, answers: @Composable () -> Unit) {
    val next = Posts.all.let { all -> all[(all.indexOf(post) + 1) % all.size] }
    AskPage(
        head = post.head,
        opening = post.opening,
        points = post.points,
        here = Posts.PATH,
        title = { Text(post.title) },
        meta = { PostFacts(post) },
        mapSays = "Here’s the whole story in ${post.points.size} questions. Pick one, or read them all.",
        end = {
            BuddySays("That’s the whole story. I have another one.")
            Choices {
                MainDoor(next.path, next.title)
                Door(Posts.PATH, "All articles")
            }
        },
        answers = answers,
    )
}

@Composable
fun PostFacts(post: Post) {
    PostDate(post)
    Text("$DOT_SEP${post.minutes} min read")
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
fun Say(text: String) = P { WithCode(text, CODE) }

/** Somebody's own words. */
@Composable
fun Quote(text: String) = TagElement(quoteTag, null) { P { Text(text) } }

/** Numbered steps, or examples: a bold [first] and what follows it. */
class Step(val first: String, val then: String)

@Composable
fun Steps(vararg steps: Step) = Ol(attrs = { classes("steps") }) {
    steps.forEach { step -> Li { B { Text(step.first) }; Text(" "); WithCode(step.then, CODE) } }
}

/** A picture of an article: [file] is its name after the slug, [alt] says what it shows, [width] and [height] keep its place while it loads. */
class Picture(val file: String, val alt: String, val width: Int, val height: Int)

/** One picture, or a few side by side to compare, wider than the text. */
@Composable
fun Pictures(post: Post, caption: String, vararg pictures: Picture) =
    Pictures(caption, pictures.map { Picture(post.picture(it.file), it.alt, it.width, it.height) })

/** The same, with whole addresses instead of an article's own files. */
@Composable
fun Pictures(caption: String, pictures: List<Picture>) =
    TagElement(figureTag, { classes("pics"); if (pictures.size > 1) classes("is-row") }) {
        pictures.forEach { picture ->
            Img(src = picture.file, alt = picture.alt) {
                attr("width", picture.width.toString())
                attr("height", picture.height.toString())
                attr("loading", "lazy")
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
fun FoundPages(caption: String, before: List<Found>, after: List<Found>) = TagElement(figureTag, { classes("comparison") }) {
    listOf("Before" to before, "After" to after).forEach { (label, pages) ->
        Div {
            P(attrs = { classes("comparison-label") }) { Text(label) }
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

private const val CODE = "code"

/** Facts in two columns: what it is, and what there is to say about it. */
class Fact(val name: String, val text: String)

@Composable
fun Facts(vararg facts: Fact) = Dl(attrs = { classes("facts") }) {
    facts.forEach { fact ->
        Dt { Text(fact.name) }
        Dd { Text(fact.text) }
    }
}

/** Links at the end of an answer. */
class Way(val label: String, val href: String)

@Composable
fun Ways(vararg ways: Way) = P(attrs = { classes("ways") }) {
    ways.forEachIndexed { index, way ->
        if (index > 0) Text(" ")
        if (way.href.startsWith("http") || way.href == Profile.RESUME) ExternalLink(way.href) { Text(way.label) } else A(href = way.href) { Text(way.label) }
    }
}

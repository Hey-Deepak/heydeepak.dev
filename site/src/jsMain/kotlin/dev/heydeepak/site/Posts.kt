package dev.heydeepak.site

import kotlin.js.json

private const val SITE = "https://heydeepak.dev"

/**
 * One article. Its text is the page `pages/articles/<Name>.kt`, whose file name gives the route: [slug] must match it.
 * [date] is ISO. A new one also goes into sitemap.xml and feed.xml (check_site.py fails when it's missing there) and
 * needs its share picture, `articles/img/<slug>-share.jpg`, 1200x630. The home page shows the newest one's [cover].
 */
class Post(
    val slug: String,
    val title: String,
    val summary: String,
    val date: String,
    val minutes: Int,
    val cover: PanePicture,
) {
    val path get() = "${Posts.PATH}$slug"
    val file get() = "$slug.md"

    /** Pictures sit beside the pages, never in a folder named like one: GitHub Pages would open the folder instead. */
    fun picture(name: String) = "${Posts.PATH}img/$slug-$name"

    val head get() = PageHead(
        title = "$title · $HERO_NAME",
        description = summary,
        url = "$SITE$path",
        image = "$SITE${picture("share.jpg")}",
        jsonLd = JSON.stringify(
            json(
                "@context" to "https://schema.org",
                "@type" to "BlogPosting",
                "headline" to title,
                "description" to summary,
                "datePublished" to date,
                "url" to "$SITE$path",
                "author" to json("@type" to "Person", "name" to HERO_NAME, "url" to "$SITE/"),
            ),
        ),
    )
}

object Posts {
    const val PATH = "/articles/"
    const val FEED = "/feed.xml"
    const val INTRO = "Notes from building my own AI assistant: what I tried, what broke, and what the numbers said."
    val head = PageHead(title = "Articles · $HERO_NAME", description = INTRO, url = "$SITE$PATH")

    val selfRepair = Post(
        slug = "self-repair",
        title = "I went to bed and told my assistant to heal itself.",
        summary = "In the morning it had started 26 repairs, and it had said no to 17 of them by itself. " +
            "This is how it works, what went wrong, and what you can copy.",
        date = "2026-12-30",
        minutes = 4,
        cover = PanePicture(
            "${PATH}img/self-repair-night.webp",
            "Pixel drawing: a person asleep in bed, and a phone with a cracked screen on the table",
            1600, 800,
        ),
    )

    val memoryExam = Post(
        slug = "memory-exam",
        title = "My assistant knew the answer. It just couldn’t find it.",
        summary = "Buddy has more than 1,600 pages of memory, so it got an exam with 24 questions. " +
            "The fix that looked right helped nothing. A much smaller one found all 24.",
        date = "2026-12-31",
        minutes = 4,
        cover = PanePicture(
            "${PATH}img/memory-exam-shelf.webp",
            "Pixel drawing: a robot looks for a page, and the right one glows behind it",
            1600, 800,
        ),
    )

    /** Newest first. */
    val all = listOf(memoryExam, selfRepair)
}

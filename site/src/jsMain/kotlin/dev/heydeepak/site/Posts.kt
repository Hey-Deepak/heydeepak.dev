package dev.heydeepak.site

import kotlin.js.json

private const val SITE = "https://heydeepak.dev"

/**
 * One question a page answers. [short] is Buddy's answer in a line or two; the page tells the rest under [id].
 * [also]: words a reader may ask with that the text doesn't use; only the page's search reads them.
 */
class Point(val id: String, val question: String, val short: String, val also: String = "")

/** The first screen of a page: the film's [picture] (film/pictures.js), what [Buddy says][says], and the [doors], ids of the questions offered at once. */
class Opening(val picture: String, val says: String, val doors: List<String> = emptyList())

/**
 * One article. Its text is the page `pages/articles/<Name>.kt`, whose file name gives the route: [slug] must match it.
 * [date] is ISO. A new one also goes into sitemap.xml and feed.xml (check_site.py fails when it's missing there) and
 * needs its share picture, `articles/img/<slug>-share.jpg`, 1200x630. The terminal shows the newest one's [cover].
 */
class Post(
    val slug: String,
    val title: String,
    val summary: String,
    val date: String,
    val minutes: Int,
    val cover: PanePicture,
    val opening: Opening,
    val points: List<Point>,
) {
    val path get() = "${Posts.PATH}$slug"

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
    const val INTRO = "Notes from building my own AI assistant: what I tried, what broke, and what the numbers said."
    val opening = Opening("prompt", "Here is what we try, what breaks, and what the numbers say. Pick a question, and you land on the answer.")
    val head = PageHead(title = "Articles · $HERO_NAME", description = INTRO, url = "$SITE$PATH")

    val selfRepair = Post(
        slug = "self-repair",
        title = "I went to bed and told my assistant to heal itself.",
        summary = "In the morning it had made 26 tries at 14 repairs, and 17 times it had said no to itself. " +
            "This is how it works, what went wrong, and what you can copy.",
        date = "2026-12-30",
        minutes = 4,
        cover = PanePicture(
            "${PATH}img/self-repair-night.webp",
            "Pixel drawing: a person asleep in bed, and a phone with a cracked screen on the table",
            1600, 800,
        ),
        opening = Opening(
            "moon",
            "That was me. I made ${OneNight.TRIES} tries at ${OneNight.REPAIRS} repairs, a second agent said no ${OneNight.REFUSED} times, and ${OneNight.LIVE} went live. Read on, or ask.",
            doors = listOf("no", "wrong", "copy"),
        ),
        points = listOf(
            Point("night", "What happened that night?", "${OneNight.TRIES} tries at ${OneNight.REPAIRS} repairs, ${OneNight.REFUSED} times I said no to myself, and ${OneNight.LIVE} went live. Deepak slept for most of it.", "result numbers sleep"),
            Point("why", "Why did you want this?", "So that Deepak doesn’t have to find every problem first.", "reason idea goal purpose"),
            Point("healers", "Is one healer enough?", "No. There are eight, and each one brings only one small repair at a time.", "how many agents roles security"),
            Point("no", "Who says no?", "A second agent. It hasn’t seen the first one working, and it can’t change anything.", "second agent check review approve trust big size"),
            Point("screen", "Can it see the app?", "At first it couldn’t. It was only reading the code. Now it gets pictures.", "ui design look visual pictures"),
            Point("check", "How do you know it’s fixed?", "I look again after some hours. Installed doesn’t mean fixed.", "test verify proof later hours long work"),
            Point("wrong", "What went wrong?", "I got a diary, and in the test my memory became worse.", "break broke broken fail mistake bug problem error"),
            Point("copy", "What can I copy?", "Four things, and they work with any coding agent.", "tips advice start try own build learn use"),
            Point("limits", "What can’t it do?", "Change its own rules. For that, it waits for Deepak’s OK.", "safe risk danger control permission allowed not change"),
        ),
    )

    val memoryExam = Post(
        slug = "memory-exam",
        title = "My assistant knew the answer. It just couldn’t find it.",
        summary = "Buddy has more than 1,600 pages of memory, so it got an exam with 24 questions. " +
            "The fix that looked right helped nothing. Three small ones found all 24.",
        date = "2026-12-31",
        minutes = 4,
        cover = PanePicture(
            "${PATH}img/memory-exam-shelf.webp",
            "Pixel drawing: a robot looks for a page, and the right one glows behind it",
            1600, 800,
        ),
        opening = Opening(
            "shelf",
            "I have more than 1,600 pages of memory, so I got an exam. First I found 19 of 24 answers, and now I find all of them.",
            doors = listOf("exam", "helped", "copy"),
        ),
        points = listOf(
            Point("memory", "What does your assistant remember?", "What we solved, what we decided, and why. By now that’s more than 1,600 pages.", "store save wiki notes how many pages"),
            Point("exam", "How do you test a memory?", "With 24 questions. The right page has to be in the first three, because on a call I read only three.", "measure check three why"),
            Point("wrong-fix", "What was the obvious fix?", "Throw out the small words. All the tests were green, and it helped nothing.", "first idea filler small words fail mistake"),
            Point("helped", "What really helped?", "Two words that stand side by side count a little extra. And only seven small words are out.", "fix solution work better"),
            Point("today", "And today?", "The same question finds its page at number 2. The old search has it at number 7.", "now result example"),
            Point("trust", "Is 24 out of 24 perfect?", "No. I’m like a student who has seen the paper before.", "overfit limits problem perfect"),
            Point("copy", "What can I copy?", "Write 20 questions the way you talk, and change one thing at a time.", "tips advice start try own build learn"),
            Point("need", "What did it not need?", "A new model, or a cloud. The answers were already there.", "cost cloud model gpu vector database embeddings rag"),
        ),
    )

    /** Newest first. */
    val all = listOf(memoryExam, selfRepair)
}

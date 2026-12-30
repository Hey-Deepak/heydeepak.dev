package dev.heydeepak.site.pages.articles

import androidx.compose.runtime.Composable
import com.varabyte.kobweb.core.Page
import dev.heydeepak.site.Posts
import dev.heydeepak.site.components.*

private val post = Posts.memoryExam

/** /articles/memory-exam. Facts: the healer's run notes p36, p45 and p58, 26 to 30 Dec 2026, and the same search run old and new. */
@Page
@Composable
fun MemoryExamPage() = PostPage(post) {
    Answer("memory") {
        Quote("“How its brain will fetch, whether it is working or not: I want to automatically check, test those kinds of things.”")
        Say("This is what I told Buddy in December. Buddy is my personal assistant. It runs on my Mac, and I talk to it from my phone. And it has a memory. When we solve something, it writes a page: what the problem was, what we decided, and why.")
        Pictures(
            post, "Buddy and its memory. The right page is there. It’s only looking at the wrong place.",
            Picture("shelf.webp", "Pixel drawing: a small robot with a magnifying glass looks to the left, and behind it, in a wall full of books, one book glows.", 1600, 800),
        )
        Say("Why do I want that? Because then I don’t have to give the context every single time. And by now there are more than 1,600 pages. So it remembers a lot.")
        Say("But remembering is only one half. It also has to find the right page at the right moment, right?")
    }

    Answer("exam") {
        Say("So Buddy got an exam. 24 questions, the way I would ask them, and for each question we know the one page that has the answer. For example: “How do two of my separate assistant sessions talk to each other?”")
        Say("And the rule is strict. The right page has to be in the first three. Why three? Because that’s what Buddy gets to read when I’m on a call with it. For Buddy, page number four doesn’t exist.")
        Say("The first result was 19 out of 24. That doesn’t sound bad. But my question about the sessions was one of the five that failed. And the page was there. It was number 5.")
        Pictures(
            post, "It was not lost. It was number 5.",
            Picture("three.webp", "Pixel drawing: a robot at a desk with three pages, marked “Buddy reads these three”. Page 5 stands behind them in the dark, marked “the answer”.", 1600, 760),
        )
        Say("That’s the interesting part. Buddy wrote this answer down by itself, and it still couldn’t give it to me.")
    }

    Answer("wrong-fix") {
        Say("Look at my question again. “How”, “do”, “my”, “each”, “other”. These words say nothing. So the idea was very simple: throw them out, and search only with the words that matter. I think most people would do that.")
        Say("An agent built it. All the tests were green. And then it asked the 24 questions again.")
        Say("Still 19. And the page with my answer was not number 5 anymore. It was number 9. Another page went from 4 to 19.")
        Say("So it was taken out again. I can’t tell you exactly why it got worse, because nobody looked into that. But with only the green tests, it would have looked finished.")
    }

    Answer("helped") {
        Say("The first thing is neighbours. If a page is about how sessions talk to each other, then “sessions” and “talk” stand next to each other. On another page, “sessions” is at the top, “talk” is at the bottom, and it’s about something else. The old search didn’t see that difference.")
        Pictures(
            post, "Two words side by side say more than three words somewhere on the page.",
            Picture("neighbours.webp", "Two pages. On the left the words talk, assistant and sessions are spread over the page. On the right “sessions talk” stands side by side.", 1600, 780),
        )
        Say("So now two neighbours count a little extra. How much? Half of a normal word. With a full one, two other good pages fell out of the first three. With half, it was 22.")
        Say("And the second thing is funny, because it was the first idea again, only smaller. Not more than twenty words out, only seven: I, me, my, we, our, you and when. They only say who is asking, and when.")
        Say("There was also one real bug. The search was reading “SDKs” as two words, “sd” and “ks”. With both of these fixed, it was 24.")
        Tally(
            "Right page in the first three, out of 24 questions.",
            TallyRow(19, '✓', "same", "the first exam"),
            TallyRow(19, '✓', "no", "without the small words"),
            TallyRow(22, '✓', "yes", "neighbours count"),
            TallyRow(24, '✓', "yes", "without seven words, and “SDKs” is one"),
        )
    }

    Answer("today") {
        Say("The old search and the new one got my question again, with the same memory. In the old one, the right page has even slipped to number 7.")
        FoundPages(
            "Real results from Buddy’s memory, long titles cut. It reads the first three.",
            before = listOf(
                Found(1, "Wiki search: dropping question filler words did not improve real recall"),
                Found(2, "Buddy Session Architecture"),
                Found(3, "Two Paths: PC Sessions vs Mobile Sessions"),
                Found(7, "Session Bridge: Inter-Session Communication", answers = true),
            ),
            after = listOf(
                Found(1, "Wiki search: dropping question filler words did not improve real recall"),
                Found(2, "Session Bridge: Inter-Session Communication", answers = true),
                Found(3, "Buddy Session Architecture"),
            ),
        )
        Say("Look at number one. That’s Buddy’s own note about the fix that didn’t work. My question is written in it, so of course it wins. That’s also fine. The answer is number 2, and Buddy reads three.")
    }

    Answer("trust") {
        Say("24 out of 24 sounds perfect. It isn’t. The seven words and that half were chosen with the same 24 questions. That’s like a student who has seen the paper before. So now it needs new questions.")
    }

    Answer("copy") {
        Say("You don’t need Buddy for this. If your agent has notes, documents or a wiki, you can do it this evening.")
        Steps(
            Step("Write 20 questions the way you talk.", "Not the way the page is written. Next to each one, write down the page that has the answer."),
            Step("Count only what your agent really reads.", "If it reads three results, then number four is a miss."),
            Step("Change one thing, and ask all of them again.", "One question gets better and another one falls out. You only see that if you ask all."),
            Step("Not better? Take it out.", "Also when the tests are green."),
        )
    }

    Answer("need") {
        Say("No new model and no cloud. The search still only counts words, and it runs on my own Mac. The answers were already there. Somebody only had to check if they come out.")
    }
}

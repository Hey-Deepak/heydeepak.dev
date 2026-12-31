package dev.heydeepak.site.pages.articles

import androidx.compose.runtime.Composable
import com.varabyte.kobweb.core.Page
import dev.heydeepak.site.OneNight
import dev.heydeepak.site.Posts
import dev.heydeepak.site.components.*

private val post = Posts.selfRepair

/** /articles/self-repair. Facts: Buddy's own list of repairs, its log and its git log, the night of 29 to 30 Dec 2026. */
@Page
@Composable
fun SelfRepairPage() = PostPage(post) {
    Answer("night") {
        Quote("“I am going for the bed, and today this laptop is available. … The whole night you can heal this application, maybe twenty, thirty times.”")
        Say("This is what I told Buddy on 29 December. Buddy is my personal assistant. It runs on my Mac, and I talk to it from my phone. So that night its job was simple: find what is wrong with you, and fix it.")
        Pictures(
            post, "That’s me, sleeping. The phone is the patient.",
            Picture("night.webp", "Pixel drawing: a person asleep in bed at night, and a phone with a cracked screen on the table beside it.", 1600, 800),
        )
        Say("And the interesting thing is not how much it fixed. It’s how many times it said no to its own work.")
        Tally(
            "The ${OneNight.TRIES} tries of that night, at ${OneNight.REPAIRS} repairs.",
            TallyRow(OneNight.REFUSED, '✗', "no", "times it said no to itself"),
            TallyRow(OneNight.LIVE, '✓', "yes", "went live, without me"),
            TallyRow(2, '=', "same", "needed no change"),
            TallyRow(1, '…', "open", "was still being built"),
        )
    }

    Answer("why") {
        Say("The idea here is very simple. Eventually, my assistant should understand the problem, and then it should fix it. If it’s working, it moves forward.")
        Say("Before this, I was the one doing that. I saw that something is slow or broken, I told an agent, and it fixed it. That works. But then you have to find everything yourself, right?")
    }

    Answer("healers") {
        Say("If you have played Clash of Clans, you know the healer. She doesn’t attack anybody. She stays behind the others and heals them. I wanted the same thing inside Buddy.")
        Say("But one healer can’t look at everything. So there are eight. One looks after the memory, one after the speed, one after the safety, one after the screens, and so on. And each one can bring only one repair at a time: the smallest one that helps the most.")
        Pictures(
            post, "The eight healers. “Log” reads Buddy’s own error messages, and “New ideas” reads what other people are building.",
            Picture("helpers.webp", "Pixel drawing: eight small robots in eight rooms, named memory, safety, speed, screens, code, log, my work and new ideas.", 1600, 879),
        )
    }

    Answer("no") {
        Say("For example, Buddy writes down what it does, and that log had become 1,045 MB. So one agent builds the repair. Then a second agent reads it. It has not seen the first one working, and it can’t change anything. It can only say yes or no.")
        Pictures(
            post, "This one was held, and then it was sent back: old lines would have been gone for good. The next try kept all of them.",
            Picture("held.webp", "Pixel drawing: a tall pile of paper marked 1,045 MB, one robot that builds, one that checks, and a red box between them with the word Held.", 1600, 791),
        )
        Say("Why do we need this? Because the agent that builds something often thinks that it’s done.")
        Say("One repair had to make my memory search say “nothing found” when there is nothing. The builder wrote 15 made-up questions to test it, and 10 of them still got an answer. It wrote that down, and it still called the repair done. The second agent said no.")
        Say("In another one we were protecting the checks, so that no agent can remove the test it has to pass. The second agent found that you can still do it, through a different file. That one went back three times.")
        Say("And one repair I dropped. It went back three times and it was still wrong. That’s also fine.")
    }

    Answer("screen") {
        Say("This is my favourite one. The healer for the screens had never seen a screen. It was only reading the code. That’s like a doctor who reads a lot about you, but never looks at you.")
        Say("So now it gets pictures of the main pages, also with very large letters. And look what was there.")
        Pictures(
            post, "The real app with example content, letters at 200%. Left before, right after.",
            Picture("before.webp", "Before: the ADD button is squeezed so much that its letters stand below each other.", 800, 489),
            Picture("after.webp", "After: the text wraps, and the ADD button is on one line.", 800, 489),
        )
    }

    Answer("check") {
        Say("If a repair is installed, that doesn’t mean it’s working. So after 4 hours Buddy looks again. If it can’t tell yet, it looks after one day, and after three days. And the question is always the same: is the problem really gone?")
        Pictures(
            post, "That night one answer was no. The repair was live, and the problem was still there. So it went back, and it was built again.",
            Picture("again.webp", "Pixel drawing: a line from “it’s in” to three days, with a red “no” at the first look and an arrow back that says: still there, build it again.", 1600, 717),
        )
        BeforeAfter(
            "Three problems, looked at again some hours after the repairs went live.",
            Measured("Memory finds the right page, out of 24 test questions", "19", "24"),
            Measured("Failed tries to speak while no call was on", "about 2,700 a day", "0"),
            Measured("Idle connections that dropped and came back", "every 5 minutes", "none"),
        )
    }

    Answer("wrong") {
        Say("Then I wanted a diary, so that Buddy remembers what it has tried. An agent tested it, and the memory became worse. It was 24 out of 24, and now it was 23.")
        Say("Why? Because the diary had some of the test questions in it. So Buddy got a question from the exam, and what it found was its own notes about the exam. We made the notes shorter, and it was 24 again.")
    }

    Answer("copy") {
        Say("You don’t need Buddy for this. You can do it with any coding agent.")
        Steps(
            Step("Take a second agent that can’t edit.", "Don’t ask it for a review. Ask it for one reason to say no."),
            Step("Keep the checks away from the builder.", "If the builder can delete the rule, it’s only a suggestion."),
            Step("Look again after some hours.", "In the real logs, not in the tests."),
            Step("“Nothing to fix” is also a good answer.", "If an agent has to find something, it will find something."),
        )
    }

    Answer("limits") {
        Say("Buddy never uploads a repair by itself. And if a repair touches Buddy’s own rules, it waits for my OK. That part I decide.")
        Say("And yes, 17 times no in one night costs time. I’m okay with that. I would rather have 17 times no than one bad install while I’m sleeping.")
    }
}

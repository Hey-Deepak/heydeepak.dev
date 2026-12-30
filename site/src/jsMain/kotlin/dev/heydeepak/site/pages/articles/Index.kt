package dev.heydeepak.site.pages.articles

import androidx.compose.runtime.Composable
import com.varabyte.kobweb.core.Page
import dev.heydeepak.site.Posts
import dev.heydeepak.site.components.DOT_SEP
import dev.heydeepak.site.components.Pager
import dev.heydeepak.site.components.PagerPrompt
import dev.heydeepak.site.components.PostDate
import org.jetbrains.compose.web.dom.*

/** heydeepak.dev/articles: every article, newest first. */
@Page
@Composable
fun ArticlesPage() {
    Pager(Posts.head, "~/articles", "articles", back = "/", backLabel = "home") {
        PagerPrompt("ls -t ~/articles")
        H1(attrs = { classes("post-title") }) { Text("Articles") }
        P(attrs = { classes("post-intro") }) { Text(Posts.INTRO) }
        Ol(attrs = { classes("post-list") }) {
            Posts.all.forEach { post ->
                Li {
                    H2 { A(href = post.path) { Text(post.title) } }
                    P { Text(post.summary) }
                    P(attrs = { classes("post-meta") }) {
                        PostDate(post)
                        Text("$DOT_SEP${post.minutes} min read")
                    }
                }
            }
        }
        P(attrs = { classes("post-end") }) {
            Text("New articles also arrive by ")
            A(href = Posts.FEED) { Text("RSS") }
            Text(".")
        }
    }
}

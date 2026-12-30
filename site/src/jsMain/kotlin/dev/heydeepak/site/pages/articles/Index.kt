package dev.heydeepak.site.pages.articles

import androidx.compose.runtime.Composable
import com.varabyte.kobweb.core.Page
import dev.heydeepak.site.FilmPage
import dev.heydeepak.site.FilmScript
import dev.heydeepak.site.Posts
import dev.heydeepak.site.components.*
import org.jetbrains.compose.web.dom.*

/** heydeepak.dev/articles: every article, newest first, with its questions, which lead straight to their answers. */
@Page
@Composable
fun ArticlesPage() {
    FilmPage(FilmScript.PAGE, Posts.head)
    SiteHeader(Posts.PATH)
    Main(attrs = { id("main") }) {
        Hero(Posts.opening, title = { Text("Articles") }) {
            Door("#newest", "Show me the newest")
            AskMe()
        }
        Div(attrs = { classes("stories"); id("newest") }) {
            Posts.all.forEach { post ->
                Section(attrs = { classes("story") }) {
                    P(attrs = { classes("meta") }) { PostFacts(post) }
                    H2 { A(href = post.path) { Text(post.title) } }
                    P { Text(post.summary) }
                    Ul {
                        post.points.forEach { point ->
                            Li { A(href = "${post.path}#${point.id}", attrs = { attr("data-short", point.short); attr("data-also", point.also) }) { Text(point.question) } }
                        }
                    }
                }
            }
        }
    }
}

package dev.heydeepak.site

import androidx.compose.runtime.*
import com.varabyte.kobweb.core.init.InitKobweb
import com.varabyte.kobweb.core.init.InitKobwebContext
import dev.heydeepak.site.components.*
import org.jetbrains.compose.web.dom.*

private val notFoundHead = PageHead(
    title = "No such page · $HERO_NAME",
    description = "This page isn’t here.",
    url = "https://heydeepak.dev/404.html",
)
private val opening = Opening("no", "I looked everywhere. This page isn’t here. But these are.")

@InitKobweb
fun initRouter(ctx: InitKobwebContext) {
    ctx.router.setErrorPage { NotFoundPage() }
    // Static hosts serve the home page at /index.html too; the router strips ".html" and would show the 404.
    ctx.router.registerRedirect("/index", "/")
}

/** Exported as 404.html. film/page.js fills in the address that was asked for. */
@Composable
private fun NotFoundPage() {
    FilmPage(FilmScript.PAGE, notFoundHead)
    SiteHeader()
    Main(attrs = { id("main"); attr("data-lost", "") }) {
        Hero(opening, title = { Lines("There’s", "nothing here.") }) {
            MainDoor("/", "Home")
            Door(WORK_PATH, "Work")
            Door(Posts.PATH, "Articles")
        }
    }
}

package dev.heydeepak.site.components

import androidx.compose.runtime.Composable
import org.jetbrains.compose.web.dom.Code
import org.jetbrains.compose.web.dom.Text

/** [text] with its `backticked` parts drawn as code. */
@Composable
fun WithCode(text: String, codeClass: String = "hb-inline-code") {
    text.split('`').forEachIndexed { index, part ->
        if (index % 2 == 1) Code(attrs = { classes(codeClass) }) { Text(part) } else Text(part)
    }
}

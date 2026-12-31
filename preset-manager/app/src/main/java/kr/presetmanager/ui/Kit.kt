package kr.presetmanager.ui

import android.content.Context
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.LinearLayout
import android.widget.TextView

const val BG = 0xFF14181F.toInt()
const val CARD = 0xFF1F2632.toInt()
const val CARD2 = 0xFF2D3748.toInt()
const val LINE = 0xFF3B475C.toInt()
const val INK = 0xFFF2F5FA.toInt()
const val SOFT = 0xFFB4C0D2.toInt()
const val GOOD = 0xFF6FDDB5.toInt()
const val BAD = 0xFFFF9B8E.toInt()

fun Context.dp(n: Int) = Math.round(n * resources.displayMetrics.density)

fun round(color: Int, r: Int, line: Int = 0) = GradientDrawable().apply { setColor(color); cornerRadius = r.toFloat(); if (line != 0) setStroke(2, line) }

fun Context.text(s: CharSequence, size: Float = 15f, color: Int = INK, bold: Boolean = false) = TextView(this).apply {
    text = s; textSize = size; setTextColor(color); if (bold) typeface = Typeface.DEFAULT_BOLD
}

fun Context.button(s: String, main: Boolean = false, f: () -> Unit) = text(s, 15f, if (main) BG else INK, true).apply {
    gravity = Gravity.CENTER; minHeight = dp(44); setPadding(dp(14), dp(6), dp(14), dp(6))
    background = round(if (main) GOOD else CARD2, dp(8)); isClickable = true
    setOnClickListener { f() }
}

fun Context.column(vararg v: View?, gap: Int = 8) = LinearLayout(this).apply {
    orientation = LinearLayout.VERTICAL
    v.filterNotNull().forEachIndexed { i, c -> addView(c, LinearLayout.LayoutParams(-1, -2).apply { if (i > 0) topMargin = dp(gap) }) }
}

/** 가로로 나란히. weight가 true인 것만 남는 자리를 나눠 갖는다. */
fun Context.row(vararg v: Pair<View, Boolean>) = LinearLayout(this).apply {
    gravity = Gravity.CENTER_VERTICAL
    v.forEachIndexed { i, (c, grow) ->
        addView(c, LinearLayout.LayoutParams(if (grow) 0 else ViewGroup.LayoutParams.WRAP_CONTENT, -2, if (grow) 1f else 0f).apply { if (i > 0) leftMargin = dp(8) })
    }
}

fun Context.card(vararg v: View?) = column(*v).apply { background = round(CARD, dp(12)); setPadding(dp(14), dp(12), dp(14), dp(12)) }

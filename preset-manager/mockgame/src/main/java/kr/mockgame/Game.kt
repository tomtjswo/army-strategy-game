package kr.mockgame

import android.app.Activity
import android.content.Intent
import android.graphics.*
import android.os.Bundle
import android.util.Log
import android.view.MotionEvent
import android.view.View

/**
 * 시험용 가짜 게임. adb로 상태를 바꾼다:
 *   am start -n kr.mockgame/.Game --ei floor 1200 --es popup rebirth|none --ez gem true --ez hideWave true --ez stuck true
 */
class Game : Activity() {
    private lateinit var v: Board
    override fun onCreate(b: Bundle?) { super.onCreate(b); v = Board(); setContentView(v); onNewIntent(intent) }
    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        if (i.hasExtra("floor")) v.floor = i.getIntExtra("floor", 1)
        i.getStringExtra("popup")?.let { v.popup = if (it == "none") "" else it }
        if (i.hasExtra("gem")) v.gem = i.getBooleanExtra("gem", false)
        if (i.hasExtra("hideWave")) v.hideWave = i.getBooleanExtra("hideWave", false)
        if (i.hasExtra("stuck")) v.stuck = i.getBooleanExtra("stuck", false)
        i.getStringExtra("screen")?.let { v.screen = it }
        v.invalidate()
    }

    inner class Board : View(this) {
        var floor = 100; var popup = ""; var gem = false; var hideWave = false; var stuck = false
        var screen = "battle"; var hero = 1; var relic = 1; private var want = 0
        private val p = Paint(Paint.ANTI_ALIAS_FLAG)
        private val hits = ArrayList<Pair<RectF, () -> Unit>>()

        private fun say(s: String) { Log.i("MockGame", s) }
        private fun box(c: Canvas, l: Int, t: Int, w: Int, h: Int, col: Long) { p.color = col.toInt(); c.drawRoundRect(l.toFloat(), t.toFloat(), (l + w).toFloat(), (t + h).toFloat(), 12f, 12f, p) }
        private fun word(c: Canvas, s: String, x: Int, y: Int, size: Int, col: Long = 0xFFFFFFFF) {
            p.color = col.toInt(); p.textSize = size.toFloat(); p.textAlign = Paint.Align.CENTER; p.typeface = Typeface.DEFAULT_BOLD
            c.drawText(s, x.toFloat(), y + size * 0.36f, p)
        }
        private fun btn(c: Canvas, s: String, l: Int, t: Int, w: Int, h: Int, col: Long, f: () -> Unit) {
            box(c, l, t, w, h, col); word(c, s, l + w / 2, t + h / 2, 26)
            hits.add(RectF(l.toFloat(), t.toFloat(), (l + w).toFloat(), (t + h).toFloat()) to { say("tap $s"); f(); invalidate() })
        }

        override fun onDraw(c: Canvas) {
            hits.clear()
            c.scale(width / 720f, width / 720f)
            c.drawColor(0xFF3C5A46.toInt())
            box(c, 0, 0, 720, 70, 0xFF20242C)
            word(c, "보석 12,345", 580, 36, 24, 0xFFFFD75E)
            if (!hideWave) word(c, "Wave %,d".format(floor), 360, 110, 30)
            word(c, "%,d".format(floor), 360, 400, 80, 0xFFFFF2B0)
            for (i in 0..4) box(c, 60 + i * 125, 560, 70, 90, 0xFF7A4E3A + i * 0x001005)
            if (screen == "battle") {
                btn(c, "영웅", 0, 1180, 240, 100, 0xFF31415C) { screen = "HERO" }
                btn(c, "유물", 240, 1180, 240, 100, 0xFF5C3151) { screen = "RELIC" }
                btn(c, "상점", 480, 1180, 240, 100, 0xFF8A6A20) { say("BAD shop") }
                btn(c, "보스 도전", 500, 700, 190, 70, 0xFFA03A3A) { say("BAD boss") }
            } else {
                box(c, 0, 760, 720, 520, 0xFF262B36)
                word(c, if (screen == "HERO") "영웅 목록" else "유물 목록", 150, 800, 30)
                btn(c, "X", 640, 770, 60, 60, 0xFF9A3B3B) { if (!stuck) screen = "battle" }
                val cur = if (screen == "HERO") hero else relic
                for (n in 1..5) btn(c, "$n", 40 + (n - 1) * 130, 860, 110, 70, if (n == cur) 0xFFE09A2C else 0xFF4A5468) { want = n; if (n != cur) popup = "preset" }
            }
            if (popup != "") {
                hits.clear(); c.drawColor(0xA0000000.toInt())
                box(c, 80, 420, 560, 380, 0xFFEDE6D6)
                if (popup == "rebirth") {
                    word(c, "환생결과", 360, 470, 36, 0xFF3A2A1A); word(c, "획득 보석 120", 360, 580, 28, 0xFF3A2A1A)
                    btn(c, "확인", 260, 700, 200, 70, 0xFF3A8A5A) { popup = ""; floor = 1; say("REBORN") }
                } else {
                    word(c, "프리셋 교체", 360, 470, 34, 0xFF3A2A1A)
                    word(c, if (gem) "보석 500개를 사용할까요?" else "${want}번 프리셋으로 바꿀까요?", 360, 580, 28, 0xFF3A2A1A)
                    btn(c, "취소", 120, 700, 200, 70, 0xFF8A8A8A) { popup = "" }
                    btn(c, "확인", 400, 700, 200, 70, 0xFF3A8A5A) {
                        popup = ""
                        if (gem) say("BAD gem spent")
                        else { if (screen == "HERO") hero = want else relic = want; say("APPLIED $screen $want") }
                    }
                }
            }
        }

        override fun onTouchEvent(e: MotionEvent): Boolean {
            if (e.action == MotionEvent.ACTION_DOWN) {
                val k = width / 720f
                val h = hits.lastOrNull { it.first.contains(e.x / k, e.y / k) }
                if (h == null) say("tap nothing") else h.second()
            }
            return true
        }
    }
}

package kr.presetmanager

import android.annotation.SuppressLint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import kr.presetmanager.ui.*
import kotlin.math.abs

/** 게임 위에 떠 있는 창. 왼쪽 층수 칸을 끌면 옮겨지고, 누르면 접히거나 펴진다. */
@SuppressLint("ClickableViewAccessibility", "SetTextI18n", "RtlHardcoded")
class Panel(private val s: AutoService) {
    private val wm = s.getSystemService(WindowManager::class.java)
    private val root = LinearLayout(s).apply { orientation = LinearLayout.VERTICAL; background = round(0xF21B2230.toInt(), s.dp(10), LINE); setPadding(s.dp(4), s.dp(4), s.dp(4), s.dp(4)) }
    private val floor = s.text("--층", 14f, bold = true).apply { gravity = Gravity.CENTER; minWidth = s.dp(56); setPadding(s.dp(8), 0, s.dp(8), 0) }
    private val go = chip("시작") { s.toggle() }
    private val cap = chip("캡처") { s.snapshot() }
    private val msg = s.text("", 11f).apply { maxLines = 3; maxWidth = s.dp(190); setPadding(s.dp(6), s.dp(2), s.dp(6), s.dp(4)) }
    private val lp = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT,
    ).apply { gravity = Gravity.TOP or Gravity.LEFT; x = Store.panelX; y = Store.panelY; title = "프리셋 매니저" }
    private val refresh = { draw() }
    private var added = false

    private fun chip(t: String, f: () -> Unit) = s.text(t, 13f, bold = true).apply {
        gravity = Gravity.CENTER; background = round(CARD2, s.dp(8)); setPadding(s.dp(12), 0, s.dp(12), 0)
        setOnClickListener { f() }
    }

    init {
        val row = LinearLayout(s)
        row.addView(floor, LinearLayout.LayoutParams(-2, s.dp(38)))
        for (v in listOf(go, cap)) row.addView(v, LinearLayout.LayoutParams(-2, s.dp(38)).apply { leftMargin = s.dp(4) })
        root.addView(row); root.addView(msg)
        var dx = 0f; var dy = 0f; var sx = 0; var sy = 0; var moved = false
        floor.setOnTouchListener { _, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> { dx = e.rawX; dy = e.rawY; sx = lp.x; sy = lp.y; moved = false }
                MotionEvent.ACTION_MOVE -> {
                    if (abs(e.rawX - dx) + abs(e.rawY - dy) > s.dp(8)) moved = true
                    if (moved) { lp.x = sx + (e.rawX - dx).toInt(); lp.y = sy + (e.rawY - dy).toInt(); keepInside(); wm.updateViewLayout(root, lp) }
                }
                MotionEvent.ACTION_UP ->
                    if (moved) { Store.panelX = lp.x; Store.panelY = lp.y } else { Store.panelOpen = !Store.panelOpen; draw() }
            }
            true
        }
        // 펴지면서 화면 밖으로 나가면 안으로 당긴다.
        root.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
            val ox = lp.x; val oy = lp.y; keepInside()
            if (added && (ox != lp.x || oy != lp.y)) root.post { if (added) wm.updateViewLayout(root, lp) }
        }
    }

    private fun keepInside() {
        val m = s.resources.displayMetrics
        lp.x = lp.x.coerceIn(0, maxOf(0, m.widthPixels - root.width))
        lp.y = lp.y.coerceIn(0, maxOf(0, m.heightPixels - root.height))
    }

    fun show() { wm.addView(root, lp); added = true; Hub.listen(refresh); draw() }
    fun hide() { Hub.unlisten(refresh); if (added) wm.removeView(root); added = false }
    fun visible(v: Boolean) { root.visibility = if (v) View.VISIBLE else View.INVISIBLE }
    fun touchable(v: Boolean) {
        lp.flags = if (v) lp.flags and WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE.inv() else lp.flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        if (added) wm.updateViewLayout(root, lp)
    }

    fun bounds(): Rect? {
        if (!added || root.visibility != View.VISIBLE || root.width == 0) return null
        val p = IntArray(2); root.getLocationOnScreen(p)
        return Rect(p[0], p[1], p[0] + root.width, p[1] + root.height)
    }

    private fun draw() {
        val open = Store.panelOpen
        floor.text = Hub.floor?.let { "%,d층".format(it) } ?: "--층"
        floor.setTextColor(if (Hub.error != null) BAD else if (Hub.running) GOOD else SOFT)
        go.text = if (Hub.running) "정지" else "시작"
        go.setTextColor(if (Hub.running) BAD else GOOD)
        for (v in listOf(go, cap, msg)) v.visibility = if (open) View.VISIBLE else View.GONE
        val e = Hub.error
        msg.text = (if (Store.config.inspect) "[검사] " else "") + Hub.status + (if (e != null) "\n$e" else "")
        msg.setTextColor(if (e != null) BAD else SOFT)
    }
}

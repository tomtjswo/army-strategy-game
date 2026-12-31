package kr.presetmanager.ui

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.*
import android.os.Bundle
import android.view.MotionEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import kr.presetmanager.Store
import kr.presetmanager.core.Box
import kr.presetmanager.core.Spot
import kr.presetmanager.toFrame
import java.io.File
import kotlin.math.max
import kotlin.math.min

/** 찍어 둔 화면에서 버튼이나 영역을 네모로 고른다. target 없이 열면 보기만 한다. */
@SuppressLint("SetTextI18n")
class EditActivity : Activity() {
    private lateinit var pic: Pic
    private lateinit var info: TextView
    private var edge = 0
    private val edges = listOf("왼쪽", "위", "오른쪽", "아래")

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val file = File(intent.getStringExtra("file")!!)
        val bmp = BitmapFactory.decodeFile(file.path) ?: run { finish(); return }
        val t = intent.getStringExtra("target")?.let { Spot.of(it) }
        val sel = intent.getBooleanExtra("selected", false)
        info = text("", 13f, SOFT)
        pic = Pic(this, bmp, t != null) { b2 ->
            info.text = if (t == null) "끌어서 움직이고 확대할 수 있어요" else b2?.let { "네모 ${it.w}×${it.h}  위치 (${it.x}, ${it.y})" } ?: "손가락으로 끌어 네모를 그려 주세요"
        }
        if (t != null) Store.config.targets[t]?.let { r -> if (r.screenH == bmp.height) pic.box = r.box }
        val zoom = button("확대 1배") { }
        zoom.setOnClickListener { zoom.text = "확대 ${pic.nextZoom()}배" }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(BG); fitsSystemWindows = true; setPadding(dp(8), dp(8), dp(8), dp(8)) }
        root.addView(text(t?.let { it.label + if (sel) " (선택된 모습)" else "" } ?: "찍어 둔 화면", 16f, bold = true))
        root.addView(info)
        root.addView(pic, LinearLayout.LayoutParams(-1, 0, 1f).apply { topMargin = dp(6); bottomMargin = dp(6) })
        if (t == null) root.addView(row(zoom to true, button("닫기") { finish() } to true))
        else {
            val mode = button("그리기") { }
            mode.setOnClickListener { pic.pan = !pic.pan; mode.text = if (pic.pan) "움직이기" else "그리기" }
            val which = button("변: 왼쪽") { }
            which.setOnClickListener { edge = (edge + 1) % 4; which.text = "변: ${edges[edge]}" }
            root.addView(column(
                row(zoom to true, mode to true),
                row(which to true, button("−2") { pic.nudge(edge, -2) } to false, button("+2") { pic.nudge(edge, 2) } to false),
                row(button("취소") { finish() } to true, button("저장", true) { save(t, sel, bmp, file) } to true),
            ))
        }
        setContentView(root)
        pic.told()
    }

    override fun onResume() { super.onResume(); kr.presetmanager.AutoService.live?.hidePanel(true) }
    override fun onPause() { kr.presetmanager.AutoService.live?.hidePanel(false); super.onPause() }

    private fun save(t: Spot, sel: Boolean, bmp: Bitmap, file: File) {
        val b = pic.box ?: return toast("먼저 네모를 그려 주세요")
        if (b.w < 14 || b.h < 14) return toast("네모가 너무 작아요")
        if (t.image) {
            if (b.w > 400 || b.h > 400) return toast("버튼만 감싸도록 네모를 줄여 주세요")
            if (bmp.toFrame().crop(b).contrast() < 8) return toast("무늬나 글자가 없는 곳은 찾을 수 없어요. 글자나 그림이 들어가게 해 주세요")
            val old = Store.config.targets[t]
            if (sel && old != null && (kotlin.math.abs(old.box.cx - b.cx) > 12 || kotlin.math.abs(old.box.cy - b.cy) > 12))
                return toast("기본 모습과 같은 자리를 감싸 주세요")
        }
        Store.register(t, sel, b, bmp, file)
        toast("저장했어요"); setResult(RESULT_OK); finish()
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()

    @SuppressLint("ClickableViewAccessibility", "ViewConstructor")
    class Pic(c: Context, private val bmp: Bitmap, private val drawing: Boolean, private val changed: (Box?) -> Unit) : View(c) {
        var box: Box? = null
        var pan = !drawing
        private var zoom = 1
        private var ox = 0f; private var oy = 0f
        private var sx = 0f; private var sy = 0f; private var lx = 0f; private var ly = 0f
        private var moved = false
        private val line = Paint().apply { style = Paint.Style.STROKE; strokeWidth = c.dp(2).toFloat(); color = 0xFFFFE066.toInt() }
        private val shade = Paint().apply { color = 0x80000000.toInt() }
        private val soft = Paint(Paint.FILTER_BITMAP_FLAG)
        private val fit get() = min(width / bmp.width.toFloat(), height / bmp.height.toFloat())
        private val k get() = fit * zoom

        fun told() = changed(box)

        /** 네모(없으면 가운데)를 중심으로 확대한다. */
        fun nextZoom(): Int {
            val cx = box?.cx?.toFloat() ?: ((width / 2f - ox) / k); val cy = box?.cy?.toFloat() ?: ((height / 2f - oy) / k)
            zoom = if (zoom == 4) 1 else zoom * 2
            ox = width / 2f - cx * k; oy = height / 2f - cy * k
            clamp(); invalidate(); return zoom
        }

        private fun clamp() {
            val w = bmp.width * k; val h = bmp.height * k
            ox = if (w <= width) (width - w) / 2 else ox.coerceIn(width - w, 0f)
            oy = if (h <= height) (height - h) / 2 else oy.coerceIn(height - h, 0f)
        }

        override fun onSizeChanged(w: Int, h: Int, a: Int, b: Int) = clamp()

        fun nudge(edge: Int, d: Int) {
            val b = box ?: return
            var l = b.x; var t = b.y; var r = b.right; var m = b.bottom
            when (edge) { 0 -> l += d; 1 -> t += d; 2 -> r += d; else -> m += d }
            set(l, t, r, m)
        }

        private fun set(l: Int, t: Int, r: Int, b: Int) {
            val x = l.coerceIn(0, bmp.width - 1); val y = t.coerceIn(0, bmp.height - 1)
            box = Box(x, y, max(1, min(bmp.width, r) - x), max(1, min(bmp.height, b) - y))
            told(); invalidate()
        }

        override fun onTouchEvent(e: MotionEvent): Boolean {
            when (e.action) {
                MotionEvent.ACTION_DOWN -> { sx = e.x; sy = e.y; lx = e.x; ly = e.y; moved = false }
                MotionEvent.ACTION_MOVE -> if (pan) { ox += e.x - lx; oy += e.y - ly; lx = e.x; ly = e.y; clamp(); invalidate() }
                else if (max(kotlin.math.abs(e.x - sx), kotlin.math.abs(e.y - sy)) > 12 || moved) { moved = true; set(((min(sx, e.x) - ox) / k).toInt(), ((min(sy, e.y) - oy) / k).toInt(), ((max(sx, e.x) - ox) / k).toInt(), ((max(sy, e.y) - oy) / k).toInt()) }
            }
            return true
        }

        override fun onDraw(c: Canvas) {
            val r = RectF(ox, oy, ox + bmp.width * k, oy + bmp.height * k)
            c.drawBitmap(bmp, null, r, soft)
            val b = box ?: return
            val q = RectF(ox + b.x * k, oy + b.y * k, ox + b.right * k, oy + b.bottom * k)
            c.save(); c.clipOutRect(q); c.drawRect(r, shade); c.restore()
            c.drawRect(q, line)
        }
    }
}

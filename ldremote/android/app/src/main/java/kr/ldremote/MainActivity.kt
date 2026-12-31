package kr.ldremote

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.widget.*

@SuppressLint("SetTextI18n")
class MainActivity : Activity() {
    private lateinit var server: EditText
    private lateinit var code: EditText
    private lateinit var access: TextView
    private lateinit var link: TextView
    private lateinit var smooth: TextView
    private lateinit var stop: TextView

    private fun dp(n: Int) = Math.round(n * resources.displayMetrics.density)
    private fun text(s: String, size: Float, color: Int = INK, bold: Boolean = false) = TextView(this).apply { text = s; textSize = size; setTextColor(color); if (bold) typeface = Typeface.DEFAULT_BOLD }
    private fun box(c: Int) = GradientDrawable().apply { setColor(c); cornerRadius = dp(10).toFloat() }
    private fun button(s: String, main: Boolean = false, f: () -> Unit) = text(s, 16f, if (main) 0xFF1B1406.toInt() else INK, true).apply {
        gravity = Gravity.CENTER; minHeight = dp(46); background = box(if (main) 0xFFFFB340.toInt() else 0xFF2A3240.toInt()); setPadding(dp(10), dp(6), dp(10), dp(6)); setOnClickListener { f() }
    }
    private fun field(h: String, t: Int) = EditText(this).apply { hint = h; inputType = t; textSize = 16f; setTextColor(INK); setHintTextColor(0xFF9AA5B6.toInt()); maxLines = 1 }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        server = field("서버 주소", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI).apply { setText(Store.server) }
        code = field("연결 코드 12자", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS).apply { setText(Store.code) }
        access = text("", 16f, bold = true); link = text("", 16f, bold = true); smooth = text("", 14f, SOFT)
        stop = button("매크로 멈추기") { RemoteService.live?.stopPlay(); draw() }
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(18), dp(18), dp(18), dp(28)) }
        fun add(v: View, top: Int) = col.addView(v, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(top) })
        add(text("LD 리모컨 도우미", 22f, bold = true), 0)
        add(text("LDCloud 화면을 내 아이폰에 보내고, 아이폰에서 누른 것과 매크로를 실행해요.", 14f, SOFT), 4)
        add(access, 20)
        add(button("접근성 설정 열기") { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }, 8)
        add(link, 22); add(server, 4); add(code, 4)
        add(button("연결", true) { save(server.text.toString(), code.text.toString()) }, 8)
        add(stop, 8)
        add(text("부드러운 화면 (선택)", 16f, bold = true), 22)
        add(smooth, 2)
        add(button("부드러운 화면 켜기") {
            @Suppress("DEPRECATION") startActivityForResult(getSystemService(MediaProjectionManager::class.java).createScreenCaptureIntent(), 1)
        }, 8)
        setContentView(ScrollView(this).apply { setBackgroundColor(0xFF101318.toInt()); fitsSystemWindows = true; addView(col) })
        if (b == null) pair(intent)
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); pair(i) }

    /** 웹에서 온 연결 요청. 아무 사이트나 화면을 가져가지 못하게 주소를 보여 주고 묻는다. */
    private fun pair(i: Intent) {
        val u = i.data?.takeIf { it.scheme == "ldremote" } ?: return
        val s = Store.cleanServer(u.getQueryParameter("server") ?: ""); val c = Store.cleanCode(u.getQueryParameter("code") ?: "")
        if (s == null || !Store.validCode(c)) return toast("연결 정보가 올바르지 않아요")
        AlertDialog.Builder(this).setTitle("이 서버에 연결할까요?").setMessage("$s\n\n연결하면 코드를 아는 아이폰에서 이 화면을 보고 누를 수 있어요. 내가 만든 주소일 때만 연결하세요.")
            .setPositiveButton("연결") { _, _ -> server.setText(s); code.setText(c); save(s, c) }.setNegativeButton("취소", null).show()
    }

    private fun save(s: String, c: String) {
        val u = Store.cleanServer(s) ?: return toast("서버 주소를 확인해 주세요")
        val k = Store.cleanCode(c)
        if (!Store.validCode(k)) return toast("코드 12자를 확인해 주세요")
        Store.server = u; Store.code = k
        RemoteService.live?.connect() ?: toast("저장했어요. 이제 접근성을 켜 주세요")
        draw()
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(q: Int, r: Int, d: Intent?) { if (q == 1 && r == RESULT_OK && d != null) SmoothService.start(this, d) }

    override fun onResume() { super.onResume(); Hub.onChange = { runOnUiThread { draw() } }; draw() }
    override fun onPause() { Hub.onChange = null; super.onPause() }

    private fun draw() {
        val on = RemoteService.live != null
        access.text = if (on) "접근성: 켜짐" else "접근성: 꺼짐 (꼭 켜야 해요)"; access.setTextColor(if (on) GOOD else BAD)
        link.text = when { Hub.linked -> "서버: 연결됨"; Hub.problem.isNotEmpty() -> Hub.problem; Store.server.isEmpty() -> "서버: 아직 연결 안 함"; on -> "서버: 연결 중"; else -> "서버: 접근성을 켜면 연결돼요" }
        link.setTextColor(if (Hub.linked) GOOD else BAD)
        stop.visibility = if (RemoteService.live?.playing == true) View.VISIBLE else View.GONE
        smooth.text = when { SmoothService.live != null -> "켜져 있어요."; Build.VERSION.SDK_INT < 30 -> "이 안드로이드(${Build.VERSION.RELEASE})에서는 꼭 켜야 화면이 보여요. 다시 켜질 때마다 눌러 주세요."
            else -> "끄면 1초에 1~3장, 켜면 더 자주 보내요. 다시 켜질 때마다 눌러야 해요." }
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()

    companion object { const val INK = 0xFFEEF1F6.toInt(); const val SOFT = 0xFFC0C8D6.toInt(); const val GOOD = 0xFF6FDDB5.toInt(); const val BAD = 0xFFFF9B8E.toInt() }
}

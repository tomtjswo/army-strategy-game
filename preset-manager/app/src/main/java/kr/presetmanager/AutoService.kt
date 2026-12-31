package kr.presetmanager

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Path
import android.graphics.Point
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.widget.Toast
import kotlinx.coroutines.*
import kr.presetmanager.core.*
import kotlin.coroutines.resume

class AutoService : AccessibilityService(), Device {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var job: Job? = null
    private var panel: Panel? = null
    private var lastPkg: String? = null

    override fun onServiceConnected() {
        live = this
        panel = Panel(this).also { it.show() }
        Hub.changed()
    }

    override fun onAccessibilityEvent(e: AccessibilityEvent) {
        if (e.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) e.packageName?.toString()?.let { if (it != packageName) lastPkg = it }
    }

    override fun onInterrupt() = Unit

    override fun onUnbind(i: Intent?): Boolean { close(); return super.onUnbind(i) }
    override fun onDestroy() { close(); super.onDestroy() }
    private fun close() {
        if (live === this) live = null
        halt("접근성 서비스가 꺼짐"); scope.cancel(); panel?.hide(); panel = null
    }

    // ---- 시작과 정지 ----

    fun start() {
        if (Hub.running) return
        Hub.running = true; Hub.error = null; Hub.status = "시작 중"; Hub.floor = null
        Hub.changed()
        job = scope.launch {
            val engine = Engine(this@AutoService, report, { Store.config })
            try {
                withContext(Dispatchers.Default) { engine.run() }
            } catch (e: CancellationException) { throw e }
            catch (e: Engine.Halt) { fail(e.message!!) }
            catch (e: Throwable) { android.util.Log.e("PresetManager", "예상 못 한 오류", e); fail("예상하지 못한 오류: $e") }
        }
    }

    private fun fail(why: String) { Hub.error = why; Hub.log("멈춤: $why"); halt("오류로 정지") }

    fun halt(status: String = "정지") {
        if (!Hub.running) return
        Hub.running = false; Hub.status = status
        Hub.log(status); job?.cancel(); job = null
    }

    fun toggle() = if (Hub.running) halt() else start()

    private val report = object : Report {
        private fun ui(f: () -> Unit) { scope.launch { f(); Hub.changed() } }
        override fun status(s: String) = ui { if (Hub.running) Hub.status = s }
        override fun floor(n: Int?, source: FloorSource?) = ui { Hub.floor = n; Hub.floorFrom = source?.label ?: "" }
        override fun error(s: String?) = ui { Hub.error = s }
        override fun log(s: String) = ui { Hub.log(s) }
        override fun inspect(s: String) = ui { Hub.inspect = s }
    }

    /** 우리 앱을 보는 동안에는 떠 있는 창이 글을 가리지 않게 숨긴다. */
    fun hidePanel(hide: Boolean) { panel?.visible(!hide) }

    /** 지금 화면을 저장한다. 플로팅 창은 잠깐 숨긴다. */
    fun snapshot() {
        scope.launch {
            panel?.visible(false)
            val msg = try {
                delay(400)
                val b = Capture.base(Capture.shot(this@AutoService))
                withContext(Dispatchers.IO) { Store.saveCapture(b) }
                "화면을 저장했어요. 앱의 '화면 등록'에서 쓸 수 있어요"
            } catch (e: LookFailed) { "캡처 실패: ${e.message}" }
            finally { panel?.visible(true) }
            Toast.makeText(this@AutoService, msg, Toast.LENGTH_SHORT).show()
            Hub.changed()
        }
    }

    // ---- 화면 ----

    private fun screen() = Point().also {
        @Suppress("DEPRECATION") getSystemService(WindowManager::class.java).defaultDisplay.getRealSize(it)
    }

    /** 우리 플로팅 창을 까맣게 지운다. 창의 글자를 게임 글자로 읽지 않게 한다. */
    private suspend fun grab(): Bitmap {
        val hole = withContext(Dispatchers.Main) { panel?.bounds() }
        val b = Capture.shot(this)
        if (hole == null) return b
        val m = b.copy(Bitmap.Config.ARGB_8888, true)
        android.graphics.Canvas(m).drawRect(hole, android.graphics.Paint().apply { color = 0xFF000000.toInt() })
        return m
    }

    override suspend fun look(): Scene {
        val b = grab()
        val pkg = foreground()
        val f = Capture.base(b).toFrame()
        // 게임이 아니면 글자를 읽지 않는다.
        if (pkg != Store.config.gamePackage) return Scene(f, emptyList(), pkg)
        val top = Store.config.targets[Spot.WAVE_TOP]?.box?.takeIf { f.inside(it) } ?: Box(0, 0, f.w, f.h / 5)
        return Scene(f, Ocr.read(b, f, top), foreground())
    }

    override suspend fun peek(): Frame = Capture.base(grab()).toFrame()

    override fun foreground(): String? {
        val now = try { rootInActiveWindow?.packageName?.toString() } catch (_: Exception) { null }
        return now ?: lastPkg
    }

    override suspend fun tap(x: Int, y: Int): Boolean = withContext(Dispatchers.Main) {
        val s = screen()
        val k = s.x / Frame.BASE_W.toFloat()
        val px = x * k; val py = y * k
        val covered = panel?.bounds()?.contains(px.toInt(), py.toInt()) == true
        if (covered) { panel?.touchable(false); delay(150) }
        try {
            val g = GestureDescription.Builder()
                .addStroke(GestureDescription.StrokeDescription(Path().apply { moveTo(px, py) }, 0, 60)).build()
            suspendCancellableCoroutine { c ->
                val ok = dispatchGesture(g, object : GestureResultCallback() {
                    override fun onCompleted(d: GestureDescription?) { if (c.isActive) c.resume(true) }
                    override fun onCancelled(d: GestureDescription?) { if (c.isActive) c.resume(false) }
                }, null)
                if (!ok && c.isActive) c.resume(false)
            }
        } finally { if (covered) panel?.touchable(true) }
    }

    companion object { var live: AutoService? = null; private set }
}

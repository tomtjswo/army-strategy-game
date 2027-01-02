package kr.ldremote

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Path
import android.os.Build
import android.os.SystemClock
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import okhttp3.*
import okio.ByteString.Companion.toByteString
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume

/** 서버에 붙어 화면을 보내고, 받은 누름과 매크로를 실행한다. 상태는 모두 주 스레드에서만 다룬다. */
class RemoteService : AccessibilityService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val http = OkHttpClient.Builder().pingInterval(25, TimeUnit.SECONDS).connectTimeout(15, TimeUnit.SECONDS).build()
    private var ws: WebSocket? = null
    private var link: Job? = null
    private var video: Job? = null
    private var play: Job? = null
    private var watchers = false
    private val ack = Channel<Unit>(Channel.CONFLATED)
    private val finger = Mutex()
    private var lastPkg = ""
    private var recorder: Recorder? = null
    private var recorded: List<Step> = emptyList()
    private var loop = 0
    private var msg = ""
    private var shotError = ""
    /** 순서대로 처리할 누름. 넘치면 새 것을 버린다. */
    private val touches = Channel<suspend () -> Unit>(20)

    override fun onServiceConnected() {
        live = this
        scope.launch { for (f in touches) f() }
        connect()
        Store.macros.firstOrNull { it.id == Store.running }?.let { start(it, Store.loop) }
        Hub.onChange?.invoke()
    }

    override fun onAccessibilityEvent(e: AccessibilityEvent) { e.packageName?.toString()?.let { lastPkg = it } }
    override fun onInterrupt() = Unit
    override fun onUnbind(i: Intent?): Boolean { close(); return super.onUnbind(i) }
    override fun onDestroy() { close(); super.onDestroy() }
    private fun close() {
        if (live === this) live = null
        scope.cancel(); ws?.cancel(); ws = null; Hub.linked = false
    }

    // ---- 연결 ----

    fun connect() {
        link?.cancel(); ws?.cancel(); ws = null; Hub.linked = false; stopVideo()
        val server = Store.server; val code = Store.code
        if (server.isEmpty() || !Store.validCode(code)) return
        link = scope.launch {
            var wait = 1000L
            while (true) {
                val t = SystemClock.elapsedRealtime()
                session("$server/ws?role=device&room=${Store.room(code)}")
                Hub.linked = false; stopVideo()
                if (SystemClock.elapsedRealtime() - t > 30_000) wait = 1000
                delay(wait); wait = (wait * 2).coerceAtMost(30_000)
            }
        }
    }

    /** 연결 하나가 끊길 때까지 머문다. */
    private suspend fun session(url: String) {
        val events = Channel<Any?>(Channel.UNLIMITED)
        val s = http.newWebSocket(Request.Builder().url(url).build(), object : WebSocketListener() {
            override fun onOpen(w: WebSocket, r: Response) { events.trySend(Unit) }
            override fun onMessage(w: WebSocket, text: String) { events.trySend(text) }
            override fun onClosing(w: WebSocket, c: Int, r: String) { w.close(1000, null); events.trySend(if (c == 4000) r else null) ; events.close() }
            override fun onFailure(w: WebSocket, t: Throwable, r: Response?) { Log.w(TAG, "연결 끊김: $t"); events.trySend(null); events.close() }
        })
        try {
            for (e in events) when (e) {
                null -> { Hub.problem = "서버에 연결하지 못했어요. 다시 시도하는 중"; return }
                Unit -> { ws = s; Hub.linked = true; Hub.problem = ""; state() }
                is String -> try { handle(JSONObject(e)) } catch (x: CancellationException) { throw x } catch (x: Exception) { Log.w(TAG, "잘못된 메시지", x) }
            }
        } finally { if (ws === s) ws = null; s.cancel() }
    }

    private fun state() {
        val z = realSize(this)
        val o = JSONObject().put("t", "state").put("w", z.x).put("h", z.y).put("android", Build.VERSION.RELEASE).put("ver", BuildConfig.VERSION_NAME)
            .put("smooth", SmoothService.live != null).put("msg", msg).put("shotError", shotError)
            .put("recording", recorder != null).put("steps", recorder?.steps?.size ?: 0)
            .put("macros", JSONArray().apply {
                Store.macros.forEach { put(JSONObject().put("id", it.id).put("name", it.name).put("steps", it.steps.size).put("ms", it.ms).put("times", it.times).put("gap", it.gap)) }
            })
        Store.macros.firstOrNull { it.id == Store.running && play?.isActive == true }?.let { o.put("running", JSONObject().put("name", it.name).put("loop", loop).put("times", it.times)) }
        ws?.send(o.toString())
        Hub.onChange?.invoke()
    }

    private fun handle(m: JSONObject) {
        when (m.getString("t")) {
            "peer" -> { if (m.getInt("viewers") == 0) stopVideo() else state() }
            "watch" -> if (m.getBoolean("on")) { state(); startVideo() } else stopVideo()
            "ack" -> ack.trySend(Unit)
            "touch" -> {
                val p = Codec.path(m.getJSONArray("path")); val at = m.getLong("at")
                val pkg = front()
                if (touches.trySend { gesture(p) }.isSuccess) recorder?.let { it.add(at, p, "", pkg); state() }
            }
            "key" -> {
                val k = m.getString("k"); val at = m.getLong("at")
                if (k in KEYS && touches.trySend { key(k) }.isSuccess) recorder?.let { it.add(at, emptyList(), k, ""); state() }
            }
            "rec" -> {
                if (m.getBoolean("on")) { stopPlay(); msg = ""; recorded = emptyList(); recorder = Recorder(m.getLong("at")) }
                else { recorded = recorder?.steps?.toList() ?: recorded; recorder = null }
                state()
            }
            "save" -> {
                if (recorded.isNotEmpty()) {
                    Store.macros += Macro(System.currentTimeMillis(), m.getString("name").take(20), recorded)
                    recorded = emptyList(); msg = "저장했어요"
                }
                state()
            }
            "drop" -> { recorded = emptyList(); state() }
            "play" -> {
                val id = m.getLong("id")
                val q = Store.macros.firstOrNull { it.id == id }?.copy(times = m.getInt("times").coerceIn(0, 99_999), gap = m.getInt("gap").coerceIn(0, 86_400)) ?: return
                Store.macros = Store.macros.map { if (it.id == id) q else it }
                recorder = null; start(q, 0)
            }
            "stop" -> { stopPlay(); msg = "멈췄어요"; state() }
            "del" -> { val id = m.getLong("id"); if (Store.running == id) stopPlay(); Store.macros = Store.macros.filter { it.id != id }; state() }
        }
    }

    // ---- 화면 보내기 ----

    private fun stopVideo() { watchers = false; video?.cancel(); video = null }

    private fun startVideo() {
        watchers = true
        if (video?.isActive == true) { ack.trySend(Unit); return }
        video = scope.launch {
            var before = 0
            while (true) {
                val t = SystemClock.elapsedRealtime()
                try {
                    val b = SmoothService.live?.shot() ?: if (Build.VERSION.SDK_INT >= 30) shot(this@RemoteService)
                    else throw ShotFailed("LDCloud의 도우미 앱에서 '부드러운 화면 켜기'를 눌러 주세요")
                    if (shotError.isNotEmpty()) { shotError = ""; before = 0; state() }
                    val j = withContext(Dispatchers.Default) { jpeg(b) }
                    val h = j.contentHashCode()
                    // 같은 화면은 다시 보내지 않되, 새로 보기 시작한 사람을 위해 가끔은 보낸다.
                    if (h != before || t - sentAt > 3000) {
                        while (ack.tryReceive().isSuccess) Unit
                        before = h; sentAt = t; ws?.send(j.toByteString())
                        withTimeoutOrNull(3000) { ack.receive() }
                    }
                } catch (e: ShotFailed) { if (shotError != e.message) { shotError = e.message!!; state() }; delay(2000) }
                val least = if (SmoothService.live != null) 120L else 330L
                delay((least - (SystemClock.elapsedRealtime() - t)).coerceAtLeast(20))
            }
        }
    }
    private var sentAt = 0L

    private fun jpeg(b: Bitmap): ByteArray {
        val k = minOf(1f, 720f / minOf(b.width, b.height))
        val s = if (k < 1f) Bitmap.createScaledBitmap(b, Math.round(b.width * k), Math.round(b.height * k), true) else b
        return ByteArrayOutputStream(80_000).also { s.compress(Bitmap.CompressFormat.JPEG, 55, it) }.toByteArray()
    }

    // ---- 누르기 ----

    private fun front() = (try { rootInActiveWindow?.packageName?.toString() } catch (_: Exception) { null }) ?: lastPkg

    private suspend fun gesture(p: List<Pt>): Boolean = finger.withLock {
        val z = realSize(this)
        val path = Path()
        p.forEachIndexed { i, q ->
            val x = (q.x * z.x).coerceIn(0f, z.x - 1f); val y = (q.y * z.y).coerceIn(0f, z.y - 1f)
            if (i == 0) path.moveTo(x, y) else if (q.x != p[i - 1].x || q.y != p[i - 1].y) path.lineTo(x, y)
        }
        val g = GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, p.last().t.coerceIn(50, 59_000))).build()
        suspendCancellableCoroutine { c ->
            val ok = dispatchGesture(g, object : GestureResultCallback() {
                override fun onCompleted(d: GestureDescription?) { if (c.isActive) c.resume(true) }
                override fun onCancelled(d: GestureDescription?) { if (c.isActive) c.resume(false) }
            }, null)
            if (!ok && c.isActive) c.resume(false)
        }
    }

    private suspend fun key(k: String) { finger.withLock { performGlobalAction(KEYS.getValue(k)); delay(100) } }

    // ---- 매크로 ----

    val playing get() = play?.isActive == true

    fun stopPlay() { play?.cancel(); play = null; Store.running = 0; Store.loop = 0; loop = 0 }

    private fun start(m: Macro, done: Int) {
        play?.cancel()
        Store.running = m.id; msg = ""; loop = done
        play = scope.launch {
            while (m.times == 0 || loop < m.times) {
                loop++; state()
                for (s in m.steps) {
                    delay(s.wait)
                    // 녹화할 때의 앱이 앞에 없으면 누르지 않고 기다린다. 다른 앱을 잘못 누르지 않게 한다.
                    if (s.pkg.isNotEmpty() && front() != s.pkg) {
                        msg = "녹화한 앱이 앞에 없어 기다리는 중"; state()
                        while (front() != s.pkg) delay(2000)
                        msg = ""; state(); delay(1000)
                    }
                    if (s.key.isNotEmpty()) key(s.key) else gesture(s.path)
                }
                Store.loop = loop
                if (m.times == 0 || loop < m.times) delay(maxOf(m.gap * 1000L, 300L))
            }
            Store.running = 0; Store.loop = 0; play = null
            msg = "${m.name} 끝 (${m.times}회)"; state()
        }
        state()
    }

    companion object {
        const val TAG = "LdRemote"
        val KEYS = mapOf("back" to GLOBAL_ACTION_BACK, "home" to GLOBAL_ACTION_HOME)
        var live: RemoteService? = null; private set
    }
}

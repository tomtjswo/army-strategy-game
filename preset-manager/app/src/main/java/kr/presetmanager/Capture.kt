package kr.presetmanager

import android.accessibilityservice.AccessibilityService
import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.*
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.*
import android.view.Display
import android.view.WindowManager
import androidx.annotation.RequiresApi
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.korean.KoreanTextRecognizerOptions
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kr.presetmanager.core.*
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

object Capture {
    val direct get() = Build.VERSION.SDK_INT >= 30
    val ready get() = direct || ProjectionService.live != null

    /** 실제 해상도의 화면 한 장. */
    suspend fun shot(s: AccessibilityService): Bitmap {
        if (!direct) return ProjectionService.live?.shot() ?: throw LookFailed("앱에서 '화면 캡처 허용'을 눌러 주세요")
        var code = 0
        repeat(4) {
            val r = take(s)
            r.getOrNull()?.let { return it }
            code = (r.exceptionOrNull() as? ShotError)?.code ?: 0
            // 안드로이드는 연달아 찍는 것을 막는다. 잠깐 쉬었다가 다시 찍는다.
            delay(if (code == AccessibilityService.ERROR_TAKE_SCREENSHOT_INTERVAL_TIME_SHORT) 350 else 700)
        }
        throw LookFailed("안드로이드 오류 $code")
    }

    private class ShotError(val code: Int) : Exception()

    @RequiresApi(30)
    private suspend fun take(s: AccessibilityService): Result<Bitmap> = suspendCancellableCoroutine { c ->
        s.takeScreenshot(Display.DEFAULT_DISPLAY, s.mainExecutor, object : AccessibilityService.TakeScreenshotCallback {
            override fun onSuccess(r: AccessibilityService.ScreenshotResult) {
                val b = r.hardwareBuffer.use { h ->
                    Bitmap.wrapHardwareBuffer(h, r.colorSpace)?.copy(Bitmap.Config.ARGB_8888, false)
                }
                if (c.isActive) c.resume(if (b != null) Result.success(b) else Result.failure(ShotError(-1)))
            }
            override fun onFailure(code: Int) { if (c.isActive) c.resume(Result.failure(ShotError(code))) }
        })
    }

    /** 가로 720으로 맞춘 그림. */
    fun base(b: Bitmap): Bitmap =
        if (b.width == Frame.BASE_W) b
        else Bitmap.createScaledBitmap(b, Frame.BASE_W, Math.round(b.height * Frame.BASE_W / b.width.toFloat()), true)
}

/** 안드로이드 10 이하용 화면 캡처. */
class ProjectionService : Service() {
    private var projection: MediaProjection? = null
    private var reader: ImageReader? = null
    private var display: VirtualDisplay? = null
    private var last: Bitmap? = null

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel("cap", "화면 캡처", NotificationManager.IMPORTANCE_LOW))
        val n = Notification.Builder(this, "cap").setSmallIcon(R.drawable.ic_launcher).setContentTitle("프리셋 매니저")
            .setContentText("게임 화면을 읽을 준비가 됐어요").build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION) else startForeground(1, n)
        @Suppress("DEPRECATION") val data = i?.getParcelableExtra<Intent>("data")
        if (data == null) { stopSelf(); return START_NOT_STICKY }
        release()
        val p = getSystemService(MediaProjectionManager::class.java).getMediaProjection(Activity.RESULT_OK, data)
        if (p == null) { stopSelf(); return START_NOT_STICKY }
        p.registerCallback(object : MediaProjection.Callback() { override fun onStop() { stopSelf() } }, Handler(Looper.getMainLooper()))
        val size = Point().also { @Suppress("DEPRECATION") getSystemService(WindowManager::class.java).defaultDisplay.getRealSize(it) }
        val r = ImageReader.newInstance(size.x, size.y, PixelFormat.RGBA_8888, 3)
        display = p.createVirtualDisplay("preset", size.x, size.y, resources.displayMetrics.densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, r.surface, null, null)
        projection = p; reader = r; live = this
        Hub.changed()
        return START_NOT_STICKY
    }

    suspend fun shot(): Bitmap {
        repeat(10) {
            val img = reader?.acquireLatestImage()
            if (img != null) img.use {
                val pl = it.planes[0]
                val full = Bitmap.createBitmap(pl.rowStride / pl.pixelStride, it.height, Bitmap.Config.ARGB_8888)
                full.copyPixelsFromBuffer(pl.buffer)
                last = Bitmap.createBitmap(full, 0, 0, it.width, it.height)
            }
            // 화면이 바뀌지 않으면 새 그림이 오지 않는다. 그때는 마지막 그림이 지금 화면이다.
            last?.let { return it }
            delay(100)
        }
        throw LookFailed("캡처 화면이 비어 있음")
    }

    private fun release() {
        live = null; display?.release(); reader?.close()
        val p = projection; projection = null; p?.stop()
        last = null
    }

    override fun onDestroy() { release(); Hub.changed(); super.onDestroy() }

    companion object { var live: ProjectionService? = null; private set

        fun start(c: Context, data: Intent) { c.startForegroundService(Intent(c, ProjectionService::class.java).putExtra("data", data)) }
    }
}

/** 기기 안에서만 도는 한글·숫자 OCR. */
object Ocr {
    private val client by lazy { TextRecognition.getClient(KoreanTextRecognizerOptions.Builder().build()) }

    /** 줄 상자는 가로 720 기준 좌표로 돌려준다. */
    private suspend fun raw(b: Bitmap, scale: Float, dx: Int, dy: Int): List<Line> = suspendCancellableCoroutine { c ->
        client.process(InputImage.fromBitmap(b, 0)).addOnSuccessListener { t ->
            c.resume(t.textBlocks.flatMap { it.lines }.mapNotNull { l ->
                val r = l.boundingBox ?: return@mapNotNull null
                Line(l.text, Box((r.left * scale).toInt() + dx, (r.top * scale).toInt() + dy, (r.width() * scale).toInt(), (r.height() * scale).toInt()))
            })
        }.addOnFailureListener { c.resumeWithException(LookFailed("글자 인식 오류: ${it.message}")) }
    }

    suspend fun read(native: Bitmap, frame: Frame, top: Box): List<Line> {
        val all = raw(native, Frame.BASE_W / native.width.toFloat(), 0, 0)
        val none = Box(0, 0, 0, 0)
        if (FloorParser.read(all, top, none, false) != null) return all
        // 위쪽 작은 글씨를 못 읽었으면 그 부분만 두 배로 키워 한 번 더 읽는다.
        val crop = frame.crop(top).toBitmap()
        val w = top.w * 2; val h = top.h * 2
        val again = raw(Bitmap.createScaledBitmap(crop, w, h, true), 0.5f, top.x, top.y)
        if (again.isEmpty()) return all
        return all.filterNot { top.contains(it.box.cx, it.box.cy) } + again
    }
}

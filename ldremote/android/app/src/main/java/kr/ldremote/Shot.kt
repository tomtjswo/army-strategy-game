package kr.ldremote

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
import androidx.annotation.RequiresApi
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

class ShotFailed(msg: String) : Exception(msg)

/** 접근성 서비스로 화면을 찍는다. 안드로이드 11부터 되고 1초에 1~3장이 한계다. */
@RequiresApi(30)
suspend fun shot(s: AccessibilityService): Bitmap {
    var code = 0
    repeat(6) {
        val r: Any = suspendCancellableCoroutine { c ->
            s.takeScreenshot(Display.DEFAULT_DISPLAY, s.mainExecutor, object : AccessibilityService.TakeScreenshotCallback {
                override fun onSuccess(r: AccessibilityService.ScreenshotResult) {
                    val b = r.hardwareBuffer.use { h -> Bitmap.wrapHardwareBuffer(h, r.colorSpace)?.copy(Bitmap.Config.ARGB_8888, false) }
                    if (c.isActive) c.resume(b ?: -1)
                }
                override fun onFailure(e: Int) { if (c.isActive) c.resume(e) }
            })
        }
        if (r is Bitmap) return r
        code = r as Int
        delay(if (code == AccessibilityService.ERROR_TAKE_SCREENSHOT_INTERVAL_TIME_SHORT) 200 else 700)
    }
    throw ShotFailed("LDCloud 화면을 찍지 못해요 (오류 $code)")
}

/** '부드러운 화면'. 켤 때마다 안드로이드가 허락을 묻는다. */
class SmoothService : Service() {
    private var projection: MediaProjection? = null
    private var reader: ImageReader? = null
    private var display: VirtualDisplay? = null
    private var last: Bitmap? = null
    private var size = Point()

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        val n = (if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel("s", "화면 보내기", NotificationManager.IMPORTANCE_LOW))
            Notification.Builder(this, "s")
        } else @Suppress("DEPRECATION") Notification.Builder(this))
            .setSmallIcon(R.drawable.ic_launcher).setContentTitle("LD 리모컨 도우미").setContentText("아이폰으로 화면을 보낼 수 있어요").build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION) else startForeground(1, n)
        @Suppress("DEPRECATION") val data = i?.getParcelableExtra<Intent>("data")
        release()
        val p = data?.let { getSystemService(MediaProjectionManager::class.java).getMediaProjection(Activity.RESULT_OK, it) }
        if (p == null) { stopSelf(); return START_NOT_STICKY }
        p.registerCallback(object : MediaProjection.Callback() { override fun onStop() { if (projection === p) stopSelf() } }, Handler(Looper.getMainLooper()))
        projection = p
        size = realSize(this)
        reader = ImageReader.newInstance(size.x, size.y, PixelFormat.RGBA_8888, 3)
        display = p.createVirtualDisplay("remote", size.x, size.y, resources.displayMetrics.densityDpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader!!.surface, null, null)
        live = this; Hub.problem = ""
        return START_NOT_STICKY
    }

    suspend fun shot(): Bitmap {
        val now = realSize(this)
        if (now != size) {
            // 화면이 돌아갔으면 크기를 맞춘다.
            size = now
            val old = reader
            reader = ImageReader.newInstance(now.x, now.y, PixelFormat.RGBA_8888, 3)
            display?.resize(now.x, now.y, resources.displayMetrics.densityDpi); display?.surface = reader!!.surface
            old?.close(); last = null
        }
        repeat(20) {
            reader?.acquireLatestImage()?.use {
                val pl = it.planes[0]
                val full = Bitmap.createBitmap(pl.rowStride / pl.pixelStride, it.height, Bitmap.Config.ARGB_8888)
                full.copyPixelsFromBuffer(pl.buffer)
                last = Bitmap.createBitmap(full, 0, 0, it.width, it.height)
            }
            last?.let { return it }
            delay(100)
        }
        throw ShotFailed("LDCloud 화면이 비어 있어요")
    }

    private fun release() {
        live = null; display?.release(); display = null; reader?.close(); reader = null
        val p = projection; projection = null; p?.stop(); last = null
    }

    override fun onDestroy() { release(); Hub.problem = ""; super.onDestroy() }

    companion object {
        var live: SmoothService? = null; private set
        fun start(c: Context, data: Intent) {
            val i = Intent(c, SmoothService::class.java).putExtra("data", data)
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i) else c.startService(i)
        }
    }
}

fun realSize(c: Context) = Point().also {
    @Suppress("DEPRECATION") (c.getSystemService(Context.DISPLAY_SERVICE) as DisplayManager).getDisplay(Display.DEFAULT_DISPLAY).getRealSize(it)
}

package kr.presetmanager

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.provider.MediaStore
import kr.presetmanager.core.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/**
 * 설정과 등록 이미지. 고칠 때마다 바로 저장한다.
 * 앱 업데이트 뒤에도 남도록, 항목을 더할 때는 없는 값을 기본값으로 읽는다.
 */
object Store {
    private lateinit var ctx: Context
    private val prefs by lazy { ctx.getSharedPreferences("config", Context.MODE_PRIVATE) }
    private val images by lazy { File(ctx.filesDir, "targets").apply { mkdirs() } }
    val captures by lazy { File(ctx.filesDir, "captures").apply { mkdirs() } }

    @Volatile var config = Config(); private set

    fun init(c: Context) {
        ctx = c.applicationContext
        val raw = prefs.getString("json", null) ?: return
        config = try {
            val (cfg, regs) = ConfigJson.read(raw)
            cfg.copy(targets = regs.mapNotNull { (t, r) ->
                val img = load(t, false)
                if (t.image && img == null) null
                else t to Registered(r.box, r.screenH, img, load(t, true), r.sensitivity)
            }.toMap())
        } catch (e: Exception) {
            // 읽지 못한 설정은 덮어쓰지 않고 따로 남겨 둔다.
            prefs.edit().putString("json_broken", raw).apply()
            Hub.error = "저장된 설정을 읽지 못했어요: ${e.message}"
            Config()
        }
    }

    fun update(f: (Config) -> Config) {
        config = f(config)
        prefs.edit().putString("json", ConfigJson.write(config)).apply()
        Hub.changed()
    }

    // ---- 플로팅 창 ----
    var panelX get() = prefs.getInt("px", 0); set(v) = prefs.edit().putInt("px", v).apply()
    var panelY get() = prefs.getInt("py", 700); set(v) = prefs.edit().putInt("py", v).apply()
    var panelOpen get() = prefs.getBoolean("popen", true); set(v) = prefs.edit().putBoolean("popen", v).apply()

    // ---- 등록 이미지 ----
    private fun file(t: Spot, sel: Boolean) = File(images, t.key + (if (sel) "_selected" else "") + ".png")
    private fun source(t: Spot, sel: Boolean) = File(images, t.key + (if (sel) "_selected" else "") + "_full.png")

    private fun load(t: Spot, sel: Boolean) = file(t, sel).takeIf { it.exists() }
        ?.let { BitmapFactory.decodeFile(it.path) }?.toFrame()

    /** 다시 고칠 수 있도록 오려 낸 원본 화면. */
    fun original(t: Spot, sel: Boolean): File? = source(t, sel).takeIf { it.exists() }

    fun register(t: Spot, sel: Boolean, box: Box, full: Bitmap, from: File) {
        val old = config.targets[t]
        var img = old?.image; var alt = old?.selected
        if (t.image) {
            val f = full.toFrame().crop(box)
            file(t, sel).outputStream().use { f.toBitmap().compress(Bitmap.CompressFormat.PNG, 100, it) }
            if (sel) alt = f else img = f
        }
        if (from.path != source(t, sel).path) from.copyTo(source(t, sel), overwrite = true)
        val keepBox = if (sel && old != null) old.box else box
        update { it.copy(targets = it.targets + (t to Registered(keepBox, full.height, img, alt, old?.sensitivity ?: 85))) }
    }

    fun remove(t: Spot) {
        for (sel in listOf(false, true)) { file(t, sel).delete(); source(t, sel).delete() }
        update { it.copy(targets = it.targets - t) }
    }

    fun sensitivity(t: Spot, v: Int) {
        val r = config.targets[t] ?: return
        update { it.copy(targets = it.targets + (t to Registered(r.box, r.screenH, r.image, r.selected, v.coerceIn(60, 98)))) }
    }

    // ---- 찍어 둔 화면 ----
    fun captureList() = captures.listFiles()?.sortedByDescending { it.name } ?: emptyList()

    fun saveCapture(b: Bitmap): File {
        val name = "cap_" + java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.US).format(java.util.Date()) + ".png"
        val f = File(captures, name)
        f.outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
        captureList().drop(30).forEach { it.delete() }
        // 갤러리에도 남겨 밖으로 꺼낼 수 있게 한다.
        if (Build.VERSION.SDK_INT >= 29) try {
            val v = ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, name)
                put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/PresetManager")
            }
            val r = ctx.contentResolver
            r.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v)?.let { u -> r.openOutputStream(u)?.use { o -> f.inputStream().copyTo(o) } }
        } catch (e: Exception) { Hub.log("갤러리 저장 실패: ${e.message}") }
        return f
    }
}

/** 설정 ↔ 글자. 이미지는 따로 파일로 둔다. */
object ConfigJson {
    fun write(c: Config): String = JSONObject().apply {
        put("version", 1)
        put("game", c.gamePackage); put("inspect", c.inspect)
        put("preset", c.presetOn); put("rebirth", c.rebirthOn); put("interval", c.intervalMs)
        put("rules", JSONArray().apply {
            c.rules.forEach { put(JSONObject().put("floor", it.minFloor).put("hero", it.hero).put("relic", it.relic).put("on", it.on)) }
        })
        put("targets", JSONObject().apply {
            c.targets.forEach { (t, r) ->
                put(t.key, JSONObject().put("x", r.box.x).put("y", r.box.y).put("w", r.box.w).put("h", r.box.h)
                    .put("screenH", r.screenH).put("sens", r.sensitivity))
            }
        })
    }.toString()

    fun read(s: String): Pair<Config, Map<Spot, Registered>> {
        val o = JSONObject(s); val d = Config()
        val ra = o.optJSONArray("rules") ?: JSONArray()
        val rules = (0 until ra.length()).map { ra.getJSONObject(it) }.map {
            Rule(it.getInt("floor"), it.optInt("hero").coerceIn(0, 5), it.optInt("relic").coerceIn(0, 5), it.optBoolean("on", true))
        }
        val to = o.optJSONObject("targets") ?: JSONObject()
        val regs = to.keys().asSequence().mapNotNull { k ->
            val t = Spot.of(k) ?: return@mapNotNull null
            val r = to.getJSONObject(k)
            t to Registered(Box(r.getInt("x"), r.getInt("y"), r.getInt("w"), r.getInt("h")), r.getInt("screenH"), sensitivity = r.optInt("sens", 85))
        }.toMap()
        return Config(
            o.optString("game"), o.optBoolean("inspect", d.inspect), o.optBoolean("preset", d.presetOn),
            o.optBoolean("rebirth", d.rebirthOn), o.optLong("interval", d.intervalMs).coerceIn(1000, 10000), rules,
        ) to regs
    }
}

fun Bitmap.toFrame(): Frame {
    val p = IntArray(width * height)
    getPixels(p, 0, width, 0, 0, width, height)
    return Frame(width, height, p)
}

fun Frame.toBitmap(): Bitmap = Bitmap.createBitmap(px, w, h, Bitmap.Config.ARGB_8888)

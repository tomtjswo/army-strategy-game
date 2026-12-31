package kr.presetmanager

import android.app.Application

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        Store.init(this)
    }
}

/** 화면에 보여 줄 현재 상태. 주 스레드에서만 고친다. */
object Hub {
    var running = false
    var status = "정지"
    var error: String? = null
    var floor: Int? = null
    var floorFrom = ""
    var inspect = ""
    val logs = ArrayDeque<String>()
    private val listeners = LinkedHashSet<() -> Unit>()

    fun listen(l: () -> Unit) { listeners += l }
    fun unlisten(l: () -> Unit) { listeners -= l }
    fun changed() = listeners.toList().forEach { it() }

    fun log(s: String) {
        val t = java.text.SimpleDateFormat("MM-dd HH:mm:ss", java.util.Locale.KOREA).format(java.util.Date())
        logs.addFirst("$t  $s")
        while (logs.size > 200) logs.removeLast()
        android.util.Log.i("PresetManager", s)
        changed()
    }
}

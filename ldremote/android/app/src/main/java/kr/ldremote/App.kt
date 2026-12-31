package kr.ldremote

import android.app.Application
import android.content.Context
import android.content.SharedPreferences
import java.security.MessageDigest

class App : Application() {
    override fun onCreate() { super.onCreate(); Store.p = getSharedPreferences("remote", Context.MODE_PRIVATE) }
}

object Store {
    lateinit var p: SharedPreferences
    var server get() = p.getString("server", "")!!; set(v) = p.edit().putString("server", v).apply()
    var code get() = p.getString("code", "")!!; set(v) = p.edit().putString("code", v).apply()
    /** 돌리던 매크로. 앱이 다시 켜져도 이어서 돌린다. 0이면 없음. */
    var running get() = p.getLong("running", 0); set(v) = p.edit().putLong("running", v).apply()
    var loop get() = p.getInt("loop", 0); set(v) = p.edit().putInt("loop", v).apply()

    var macros: List<Macro>
        get() = try { Codec.read(p.getString("macros", "[]")!!) } catch (_: Exception) { emptyList() }
        set(v) = p.edit().putString("macros", Codec.write(v)).apply()

    private const val ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
    fun cleanCode(s: String) = s.uppercase().filter { it in 'A'..'Z' || it in '0'..'9' }
    fun validCode(s: String) = s.length == 12 && s.all { it in ABC }

    /** 배포판은 https 주소만 받는다. */
    fun cleanServer(s: String): String? {
        var u = s.trim().trimEnd('/').removeSuffix("/ld")
        if (!u.contains("://")) u = "https://$u"
        val ok = Regex("""https://[A-Za-z0-9.-]+(:\d+)?""").matches(u) || (BuildConfig.DEBUG && Regex("""http://[A-Za-z0-9.-]+(:\d+)?""").matches(u))
        return if (ok) u else null
    }

    fun room(code: String) = MessageDigest.getInstance("SHA-256").digest("ldremote:$code".toByteArray()).take(16).joinToString("") { "%02x".format(it) }
}

/** 화면에 보이는 연결 상태. */
object Hub {
    var linked = false; set(v) { field = v; onChange?.invoke() }
    var problem = ""; set(v) { field = v; onChange?.invoke() }
    var onChange: (() -> Unit)? = null
}

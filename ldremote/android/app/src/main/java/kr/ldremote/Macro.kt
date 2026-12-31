package kr.ldremote

import org.json.JSONArray
import org.json.JSONObject

/** 화면 크기에 대한 비율(0~1) 좌표와, 누르기 시작한 뒤 지난 시간. */
data class Pt(val x: Float, val y: Float, val t: Long)

/** 한 번의 누름. [wait]만큼 기다린 뒤 [path]를 따라 누르거나 [key]를 누른다. [pkg]는 녹화할 때 앞에 있던 앱. */
data class Step(val wait: Long, val path: List<Pt> = emptyList(), val key: String = "", val pkg: String = "") {
    val length get() = path.lastOrNull()?.t ?: 0L
}

/** [times] 0은 멈출 때까지 계속. [gap]은 한 바퀴 뒤 쉬는 초. */
data class Macro(val id: Long, val name: String, val steps: List<Step>, val times: Int = 0, val gap: Int = 5) {
    val ms get() = steps.sumOf { it.wait + it.length }
}

object Codec {
    fun path(a: JSONArray): List<Pt> = (0 until a.length()).map { a.getJSONArray(it) }.map {
        Pt(it.getDouble(0).toFloat().coerceIn(0f, 1f), it.getDouble(1).toFloat().coerceIn(0f, 1f), it.getLong(2).coerceIn(0, 60_000))
    }.also { p ->
        require(p.isNotEmpty() && p.size <= 200)
        require(p.zipWithNext().all { (a, b) -> b.t >= a.t })
    }

    private fun json(p: List<Pt>) = JSONArray().apply { p.forEach { put(JSONArray().put(it.x.toDouble()).put(it.y.toDouble()).put(it.t)) } }

    fun write(list: List<Macro>): String = JSONArray().apply {
        list.forEach { m ->
            put(JSONObject().put("id", m.id).put("name", m.name).put("times", m.times).put("gap", m.gap).put("steps", JSONArray().apply {
                m.steps.forEach { s -> put(JSONObject().put("wait", s.wait).put("path", json(s.path)).put("key", s.key).put("pkg", s.pkg)) }
            }))
        }
    }.toString()

    fun read(s: String): List<Macro> {
        val a = JSONArray(s)
        return (0 until a.length()).map { a.getJSONObject(it) }.map { m ->
            val st = m.getJSONArray("steps")
            Macro(m.getLong("id"), m.getString("name"), (0 until st.length()).map { st.getJSONObject(it) }.map {
                val p = it.getJSONArray("path")
                Step(it.getLong("wait"), if (p.length() == 0) emptyList() else path(p), it.optString("key"), it.optString("pkg"))
            }, m.optInt("times"), m.optInt("gap", 5))
        }
    }
}

/** 녹화. 쉬는 시간은 아이폰 쪽 시계로 재서, 인터넷이 잠깐 느려도 간격이 틀어지지 않는다. */
class Recorder(private val startAt: Long) {
    val steps = ArrayList<Step>()
    private var end = startAt
    fun add(at: Long, path: List<Pt>, key: String, pkg: String) {
        if (steps.size >= 2000) return
        steps += Step((at - end).coerceIn(0, 3_600_000), path, key, pkg)
        end = at + (path.lastOrNull()?.t ?: 0)
    }
}

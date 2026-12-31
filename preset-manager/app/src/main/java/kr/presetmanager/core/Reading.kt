package kr.presetmanager.core

import kotlin.math.abs
import kotlin.math.max

/** OCR이 읽은 글 한 줄. */
data class Line(val text: String, val box: Box)

enum class FloorSource(val label: String) { TOP("상단 Wave"), CENTER("중앙 숫자") }
data class FloorReading(val floor: Int, val source: FloorSource)

object FloorParser {
    private val WAVE = Regex("""[wv]\s?[ao0]\s?[vw]\s?[eco]""", RegexOption.IGNORE_CASE)
    private const val D = "[0-9OoQDlI|]"
    private val NUM = Regex("""$D{1,3}(?:[,.]$D{3})+(?!$D)|$D{1,7}""")
    private const val MAX = 9_999_999

    fun number(s: String): Int? {
        val m = NUM.find(s) ?: return null
        val raw = m.value
        // 진짜 숫자가 하나도 없으면 글자를 잘못 읽은 것이다.
        if (raw.none { it.isDigit() }) return null
        val n = raw.filter { it != ',' && it != '.' }
            .map { when (it) { 'O', 'o', 'Q', 'D' -> '0'; 'l', 'I', '|' -> '1'; else -> it } }
            .joinToString("").toIntOrNull()
        return n?.takeIf { it in 1..MAX }
    }

    /** 숫자만 있는 줄(뒤에 '층'이나 'F'는 허용). */
    private fun onlyNumber(s: String): Int? {
        val t = s.trim().removeSuffix("층").removeSuffix("F").trim()
        return if (NUM.matches(t)) number(t) else null
    }

    /**
     * 위쪽 [top]에서 'Wave 숫자'를 찾고, 없으면 가운데 [center]에서 가장 큰 숫자를 읽는다.
     * [topRegistered]: 사용자가 직접 지정한 영역이면 'Wave' 글자를 못 읽어도 숫자 하나만 있을 때 인정한다.
     */
    fun read(lines: List<Line>, top: Box, center: Box, topRegistered: Boolean): FloorReading? {
        val inTop = lines.filter { top.contains(it.box.cx, it.box.cy) }
        for (l in inTop) {
            val w = WAVE.find(l.text) ?: continue
            val same = number(l.text.substring(w.range.last + 1))
                ?: l.text.substring(0, w.range.first).takeIf { it.any(Char::isDigit) }?.let(::number)
            if (same != null) return FloorReading(same, FloorSource.TOP)
            // 'Wave'와 숫자가 따로 읽힌 경우: 바로 오른쪽이나 바로 아래 숫자
            val near = inTop.filter { it !== l }.mapNotNull { o ->
                val n = onlyNumber(o.text) ?: return@mapNotNull null
                val right = abs(o.box.cy - l.box.cy) < l.box.h && o.box.x >= l.box.x && o.box.x - l.box.right < l.box.w * 2
                val below = o.box.y >= l.box.y && o.box.y - l.box.bottom < l.box.h && abs(o.box.cx - l.box.cx) < l.box.w
                if (right || below) n to abs(o.box.cx - l.box.cx) + abs(o.box.cy - l.box.cy) else null
            }.minByOrNull { it.second }
            if (near != null) return FloorReading(near.first, FloorSource.TOP)
        }
        if (topRegistered) {
            val nums = inTop.mapNotNull { onlyNumber(it.text) }
            if (nums.size == 1) return FloorReading(nums[0], FloorSource.TOP)
        }
        val big = lines.filter { center.contains(it.box.cx, it.box.cy) && it.box.h >= 28 }
            .mapNotNull { l -> onlyNumber(l.text)?.let { it to l.box.h } }
            .sortedByDescending { it.second }
        // 비슷한 크기의 숫자가 여럿이면(피해량 등) 어느 것이 층수인지 알 수 없다.
        if (big.isEmpty() || (big.size > 1 && big[1].second > big[0].second * 0.8)) return null
        return FloorReading(big[0].first, FloorSource.CENTER)
    }
}

/** 잘못 읽은 숫자 하나 때문에 움직이지 않도록, 이어서 읽힌 값만 층수로 인정한다. */
class FloorTracker {
    var floor: Int? = null; private set
    /**
     * 이번 환생에서 도달한 가장 높은 층. 막혀서 몇 층씩 오르내릴 때
     * 프리셋이 왔다 갔다 하지 않도록 조건은 이 값으로 따진다.
     */
    var peak: Int? = null; private set
    private val recent = ArrayDeque<Int>()

    /** REBORN: 크게 내려감(환생으로 봄). */
    enum class Event { NONE, UPDATED, REBORN }

    fun reset() { floor = null; peak = null; recent.clear() }

    private fun near(a: Int) = max(50, a / 20)
    private fun follows(a: Int, b: Int) = b >= a && b - a <= near(a)

    fun add(n: Int): Event {
        if (recent.isNotEmpty() && !follows(recent.last(), n)) recent.clear()
        recent.addLast(n)
        if (recent.size > 3) recent.removeFirst()
        val cur = floor
        val need = if (cur == null || follows(cur, n)) 2 else 3
        if (recent.size < need) return Event.NONE
        floor = n
        val top = peak
        if (top != null && top - n > near(top)) { peak = n; return Event.REBORN }
        peak = max(top ?: n, n)
        return if (cur != n) Event.UPDATED else Event.NONE
    }
}

/** 0 = 유지. */
data class Rule(val minFloor: Int, val hero: Int = 0, val relic: Int = 0, val on: Boolean = true)
data class Want(val hero: Int, val relic: Int)

object Rules {
    /**
     * [floor]에서 쓸 프리셋. '유지'는 그 아래 조건에서 정한 값을 그대로 쓴다는 뜻이라,
     * 1층부터 차례로 올라온 것과 중간에 켠 것의 결과가 같다.
     */
    fun at(rules: List<Rule>, floor: Int): Want {
        val met = rules.filter { it.on && it.minFloor <= floor }.sortedBy { it.minFloor }
        return Want(met.lastOrNull { it.hero != 0 }?.hero ?: 0, met.lastOrNull { it.relic != 0 }?.relic ?: 0)
    }
}

object Popups {
    /** 결제·재화 소모로 보이는 말. 팝업에 있으면 절대 확인을 누르지 않는다. */
    val BANNED = Regex("""보석|다이아|젬|구매|구입|결제|충전|상점|패키지|₩|\$|\d원|KRW|USD""", RegexOption.IGNORE_CASE)
    private val OK = setOf("확인", "예", "네", "적용", "변경", "교체", "OK")
    private val CANCEL = setOf("취소", "아니오", "아니요", "닫기", "NO")
    private val PRESET = Regex("프리셋|프리쎗|프리셌")

    fun norm(s: String) = s.filterNot { it.isWhitespace() || it in "[]()<>.·" }

    sealed interface Found
    data class Confirm(val ok: Line) : Found
    data class Refuse(val word: String, val cancel: Line?) : Found

    /** 확인 버튼 위쪽 [span]만큼의 글. 화면 다른 곳의 재화 표시와 섞이지 않게 한다. */
    private fun body(lines: List<Line>, ok: Line, span: Int) =
        lines.filter { it.box.cy <= ok.box.bottom + ok.box.h && it.box.cy >= ok.box.cy - span }

    private fun judge(lines: List<Line>, ok: Line, cancel: Line?, span: Int): Found {
        val bad = body(lines, ok, span).firstNotNullOfOrNull { BANNED.find(norm(it.text)) }
        return if (bad != null) Refuse(bad.value, cancel) else Confirm(ok)
    }

    /** '프리셋을 교체할까요? [취소][확인]' 꼴의 창. 나란한 취소·확인과 '프리셋' 글이 모두 있어야 한다. */
    fun presetConfirm(lines: List<Line>, area: Box): Found? {
        val inside = lines.filter { area.contains(it.box.cx, it.box.cy) }
        for (cancel in inside.filter { norm(it.text).uppercase() in CANCEL }) {
            val ok = inside.firstOrNull {
                norm(it.text).uppercase() in OK && it !== cancel && abs(it.box.cy - cancel.box.cy) < cancel.box.h
            } ?: continue
            val span = 420
            val hasTitle = body(inside, ok, span).any { it !== ok && it !== cancel && PRESET.containsMatchIn(norm(it.text)) }
            val r = judge(inside, ok, cancel, span)
            if (r is Refuse || hasTitle) return r
        }
        return null
    }

    fun rebirthTitle(lines: List<Line>, area: Box) =
        lines.firstOrNull { area.contains(it.box.cx, it.box.cy) && "환생결과" in norm(it.text) }

    /**
     * '환생결과' 제목과 그 아래 '확인' 버튼이 둘 다 하나로 정해질 때만 찾은 것으로 본다.
     * 결과표에는 획득한 보석 수가 적힐 수 있으므로 재화 이름은 막지 않고 구매·결제 말만 막는다.
     */
    fun rebirth(lines: List<Line>, area: Box): Found? {
        val title = rebirthTitle(lines, area) ?: return null
        val ok = lines.filter { area.contains(it.box.cx, it.box.cy) && norm(it.text) == "확인" && it.box.y > title.box.bottom }
            .singleOrNull() ?: return null
        val bad = lines.filter { it.box.cy >= title.box.y && it.box.cy <= ok.box.bottom + ok.box.h }
            .firstNotNullOfOrNull { Regex("""구매|구입|결제|충전|₩|\d원""").find(norm(it.text)) }
        return if (bad != null) Refuse(bad.value, null) else Confirm(ok)
    }
}

package kr.presetmanager

import kotlinx.coroutines.runBlocking
import kr.presetmanager.core.*
import org.junit.Assert.*
import org.junit.Test
import kotlin.random.Random

class CoreTest {
    private val top = Box(0, 0, 720, 256); private val mid = Box(0, 256, 720, 384)
    private fun l(s: String, x: Int, y: Int, w: Int = 100, h: Int = 30) = Line(s, Box(x, y, w, h))
    private fun floor(vararg x: Line, reg: Boolean = false) = FloorParser.read(x.toList(), top, mid, reg)?.floor

    @Test fun 층수_읽기() {
        assertEquals(1234, floor(l("Wave 1,234", 300, 90)))
        assertEquals(1234, floor(l("WAVE1234", 300, 90)))
        assertEquals(1200, floor(l("Wave 12OO", 300, 90)))
        assertEquals(12345, floor(l("Wave 12.345", 300, 90)))
        assertEquals(1234, floor(l("Wave 1234 / 5000", 300, 90)))
        assertEquals(777, floor(l("Wave", 300, 90), l("777", 420, 92)))
        assertEquals(777, floor(l("Wave", 300, 90), l("777", 300, 130)))
        assertNull(floor(l("보석 12,345", 500, 20)))
        assertNull(floor(l("12,345", 500, 20)))
        assertEquals(88, floor(l("88", 300, 90), reg = true))
        assertNull(floor(l("88", 300, 90), l("5", 600, 20), reg = true))
        // 상단을 못 읽으면 가운데 큰 숫자
        assertEquals(1500, floor(l("1,500", 260, 380, 200, 70), l("35", 100, 500, 40, 30)))
        assertNull("비슷한 크기의 숫자가 둘", floor(l("1500", 260, 380, 200, 70), l("9999", 260, 500, 200, 68)))
    }

    @Test fun 층수_확정() {
        val t = FloorTracker()
        t.add(100); assertNull(t.floor)
        t.add(101); assertEquals(101, t.floor)
        t.add(9101); t.add(102); assertEquals("한 번 튄 값은 무시", 101, t.floor)
        t.add(103); assertEquals(103, t.floor)
        t.add(98); t.add(98); assertEquals(FloorTracker.Event.UPDATED, t.add(98))
        assertEquals(98, t.floor); assertEquals("막혀서 내려간 것", 103, t.peak)
        t.add(1); t.add(2); assertEquals(FloorTracker.Event.REBORN, t.add(3)); assertEquals(3, t.peak)
    }

    @Test fun 조건_고르기() {
        val r = listOf(Rule(1000, 2, 0), Rule(1, 1, 1), Rule(2000, 0, 3), Rule(1500, 5, 5, false))
        assertEquals(Want(1, 1), Rules.at(r, 999)); assertEquals(Want(2, 1), Rules.at(r, 1000))
        assertEquals(Want(2, 3), Rules.at(r, 5000)); assertEquals(Want(0, 0), Rules.at(emptyList(), 5))
    }

    private val all = Box(0, 0, 720, 1280)
    @Test fun 확인창_판단() {
        val yes = l("확인", 450, 720); val no = l("취소", 170, 720)
        assertTrue(Popups.presetConfirm(listOf(l("프리셋 교체", 300, 460), no, yes), all) is Popups.Confirm)
        assertTrue(Popups.presetConfirm(listOf(l("프리셋 교체", 300, 460), l("보석 500개", 300, 580), no, yes), all) is Popups.Refuse)
        assertTrue(Popups.presetConfirm(listOf(l("구매할까요", 300, 580), no, yes), all) is Popups.Refuse)
        assertNull("모르는 창", Popups.presetConfirm(listOf(l("게임을 끝낼까요", 300, 580), no, yes), all))
        assertNull("확인만 있는 창", Popups.presetConfirm(listOf(l("프리셋", 300, 580), yes), all))
        assertTrue(Popups.rebirth(listOf(l("환생 결과", 300, 460), l("획득 보석 120", 300, 580), yes), all) is Popups.Confirm)
        assertNull("확인이 둘", Popups.rebirth(listOf(l("환생결과", 300, 460), yes, l("확인", 100, 720)), all))
        assertTrue(Popups.rebirth(listOf(l("환생결과", 300, 460), l("2배 구매", 300, 580), yes), all) is Popups.Refuse)
    }

    @Test fun 설정_저장() {
        val c = Config("a.b", false, true, false, 3000, listOf(Rule(5, 1, 0, false)), mapOf(Spot.HERO_1 to Registered(Box(1, 2, 30, 40), 1280, sensitivity = 90)))
        val (d, t) = ConfigJson.read(ConfigJson.write(c))
        assertEquals(c.copy(targets = emptyMap()), d); assertEquals(Box(1, 2, 30, 40), t.getValue(Spot.HERO_1).box); assertEquals(90, t.getValue(Spot.HERO_1).sensitivity)
        assertTrue("빠진 값은 기본값", ConfigJson.read("{}").first.inspect)
    }

    // ---- 가짜 게임으로 전체 흐름 ----

    private class Game : Device, Report {
        var floor = 1200; var screen = "battle"; var popup = ""; var hero = 1; var relic = 1; var want = 0
        var gem = false; var stuck = false; var ignore = false; var pkg = "game"; var closeWorks = true
        val taps = ArrayList<String>(); val logs = ArrayList<String>(); var err: String? = null; var stat = ""
        class B(val name: String, val box: Box, val color: Int, val go: Game.() -> Unit)

        fun buttons(): List<B> {
            if (popup == "preset") return listOf(B("취소", Box(120, 700, 200, 70), 0x888888) { popup = "" },
                B("확인", Box(400, 700, 200, 70), 0x3A8A5A) { popup = ""; if (screen == "hero") hero = want else relic = want })
            if (popup == "rebirth") return listOf(B("확인", Box(260, 700, 200, 70), 0x3A8A5A) { popup = ""; floor = 3; hero = 1; relic = 1 })
            if (screen == "battle") return listOf(B("영웅", Box(0, 1180, 240, 100), 0x31415C) { screen = "hero" }, B("유물", Box(240, 1180, 240, 100), 0x5C3151) { screen = "relic" })
            val cur = if (screen == "hero") hero else relic
            return listOf(B("X", Box(640, 770, 60, 60), 0x9A3B3B) { if (closeWorks) screen = "battle" }) +
                (1..5).map { n -> B("$screen$n", Box(40 + (n - 1) * 130, 860, 110, 70), if (n == cur) 0xE09A2C else 0x4A5468) { if (!ignore && n != cur) { want = n; popup = "preset" } } }
        }
        fun frame(): Frame {
            val px = IntArray(720 * 1280) { if (popup == "") 0x3C5A46 else 0x182018 }
            for (b in buttons()) {
                val r = Random(b.name.hashCode())
                for (y in 0 until b.box.h) for (x in 0 until b.box.w) px[(b.box.y + y) * 720 + b.box.x + x] = b.color
                // 글자 대신 이름마다 다른 무늬
                repeat(14) { val dx = r.nextInt(b.box.w - 12); val dy = r.nextInt(b.box.h - 12)
                    for (y in 0 until 10) for (x in 0 until 10) px[(b.box.y + dy + y) * 720 + b.box.x + dx + x] = 0xFFFFFF }
            }
            return Frame(720, 1280, px)
        }
        override suspend fun peek() = frame()
        override suspend fun look(): Scene {
            val w = ArrayList<Line>()
            if (popup == "") w += Line("Wave $floor", Box(280, 90, 160, 30))
            w += Line("보석 12,345", Box(500, 20, 160, 30))
            if (popup == "preset") { w += Line("프리셋 교체", Box(280, 450, 160, 34)); if (gem) w += Line("보석 500개 사용", Box(250, 560, 200, 30)) }
            if (popup == "rebirth") w += Line("환생결과", Box(280, 450, 160, 34))
            if (popup != "") buttons().forEach { w += Line(it.name, Box(it.box.cx - 30, it.box.cy - 15, 60, 30)) }
            return Scene(frame(), w, pkg)
        }
        override fun foreground() = pkg
        override suspend fun tap(x: Int, y: Int): Boolean {
            val b = buttons().firstOrNull { it.box.contains(x, y) }; taps += b?.name ?: "허공"; if (!stuck) b?.go?.invoke(this); return true
        }
        override fun status(s: String) { stat = s }
        override fun floor(n: Int?, source: FloorSource?) {}
        override fun error(s: String?) { err = s }
        override fun log(s: String) { logs += s }
        override fun inspect(s: String) {}
    }

    private fun setup(g: Game): Config {
        val reg = HashMap<Spot, Registered>()
        fun add(t: Spot, name: String) { val b = g.buttons().first { it.name == name }.box; reg[t] = Registered(b, 1280, g.frame().crop(b)) }
        add(Spot.HOME, "영웅"); add(Spot.HERO_OPEN, "영웅"); add(Spot.RELIC_OPEN, "유물")
        g.screen = "hero"; add(Spot.HERO_CLOSE, "X"); (1..5).forEach { add(Spot.button(Preset.HERO, it), "hero$it") }
        g.screen = "relic"; add(Spot.RELIC_CLOSE, "X"); (1..5).forEach { add(Spot.button(Preset.RELIC, it), "relic$it") }
        g.screen = "battle"
        return Config("game", false, rules = listOf(Rule(1, 1, 1), Rule(1000, 3, 0), Rule(1100, 0, 4)), targets = reg)
    }

    private var now = 0L
    private fun steps(e: Engine, n: Int) = runBlocking { repeat(n) { e.step(); now += 2000 } }

    @Test fun 프리셋을_바꾸고_반복하지_않음() {
        val g = Game(); val c = setup(g); val e = Engine(g, g, { c }, { now })
        steps(e, 8)
        assertEquals(3, g.hero); assertEquals(4, g.relic); assertEquals("battle", g.screen); assertNull(g.err)
        assertEquals(listOf("영웅", "hero3", "확인", "X", "유물", "relic4", "확인", "X"), g.taps)
        // 환생하면 1층 조건으로 다시 맞춘다. 이미 그 번호면 번호 버튼은 누르지 않는다.
        g.taps.clear(); g.popup = "rebirth"; steps(e, 8)
        assertEquals(3, g.floor); assertEquals(listOf("확인", "영웅", "X", "유물", "X"), g.taps)
    }

    @Test fun 검사_모드와_다른_앱에서는_누르지_않음() {
        val g = Game(); val c = setup(g)
        steps(Engine(g, g, { c.copy(inspect = true) }, { now }), 6); g.popup = "rebirth"; steps(Engine(g, g, { c.copy(inspect = true) }, { now }), 3)
        g.pkg = "bank"; steps(Engine(g, g, { c }, { now }), 6)
        assertTrue(g.taps.isEmpty())
    }

    @Test fun 보석_창은_취소하고_세_번만_시도() {
        val g = Game(); val c = setup(g).copy(rules = listOf(Rule(1, 3, 0))); g.gem = true; val e = Engine(g, g, { c }, { now })
        steps(e, 60)
        assertEquals(1, g.hero); assertFalse("확인" in g.taps); assertEquals(3, g.taps.count { it == "취소" }); assertEquals("battle", g.screen)
        assertTrue(g.err!!, "3/3" in g.err!! && "보석" in g.err!!)
    }

    @Test fun 적용이_안_되면_성공으로_치지_않음() {
        val g = Game(); val c = setup(g).copy(rules = listOf(Rule(1, 3, 0))); g.ignore = true; val e = Engine(g, g, { c }, { now })
        steps(e, 60)
        assertEquals(3, g.taps.count { it == "hero3" }); assertTrue("3/3" in g.err!!)
    }

    @Test fun 못_돌아오면_멈춤() {
        val g = Game(); val c = setup(g); g.closeWorks = false
        try { steps(Engine(g, g, { c }, { now }), 8); fail() } catch (e: Engine.Halt) { assertTrue("돌아오지" in e.message!!) }
    }

    @Test fun 환생_확인이_안_닫히면_멈춤() {
        val g = Game(); val c = setup(g); g.popup = "rebirth"; g.stuck = true
        try { steps(Engine(g, g, { c }, { now }), 8); fail() } catch (e: Engine.Halt) { assertEquals(3, g.taps.size) }
    }
}

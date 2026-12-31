package kr.presetmanager.core

import kotlinx.coroutines.delay

/** 한 순간의 화면. */
class Scene(val frame: Frame, val lines: List<Line>, val pkg: String?)

interface Device {
    /** 화면을 새로 찍고 글자를 읽는다. 실패하면 이유를 담아 [LookFailed]를 던진다. */
    suspend fun look(): Scene
    /** 글자는 읽지 않고 화면만 찍는다. */
    suspend fun peek(): Frame
    fun foreground(): String?
    /** 가로 720 기준 좌표를 누른다. */
    suspend fun tap(x: Int, y: Int): Boolean
}

class LookFailed(msg: String) : Exception(msg)

interface Report {
    fun status(s: String)
    fun floor(n: Int?, source: FloorSource?)
    fun error(s: String?)
    fun log(s: String)
    fun inspect(s: String)
}

/**
 * 화면을 보고 판단하는 부분. 안드로이드에 의존하지 않아 PC에서도 시험할 수 있다.
 * 모든 터치는 [press]를 거치며, 거기서 게임 화면인지·검사 모드인지·화면이 그대로인지 확인한다.
 */
class Engine(
    private val dev: Device,
    private val out: Report,
    private val config: () -> Config,
    private val clock: () -> Long = System::currentTimeMillis,
) {
    /** 더 진행하면 안 되는 상황. 자동화를 멈추고 이유를 보여 준다. */
    class Halt(msg: String) : Exception(msg)
    /** 이번 작업만 실패. 횟수를 제한해 다시 해 본다. */
    private class Fail(msg: String) : Exception(msg)

    private class Work { var applied: Int? = null; var fails = 0; var retryAt = 0L; var off = false; var warned = "" }

    private val tracker = FloorTracker()
    private val work = Preset.entries.associateWith { Work() }
    private var rebirthTries = 0
    private var lookFails = 0

    suspend fun run() {
        out.error(null)
        out.log("시작" + if (config().inspect) " (검사 모드: 터치 안 함)" else "")
        while (true) { step(); delay(config().intervalMs) }
    }

    /** 한 바퀴. */
    suspend fun step() {
        val cfg = config()
        if (cfg.gamePackage.isEmpty()) throw Halt("앱에서 게임을 먼저 골라 주세요")
        val s = try { dev.look().also { lookFails = 0 } } catch (e: LookFailed) {
            if (++lookFails >= 10) throw Halt("화면을 찍지 못해요: ${e.message}")
            out.status("화면을 못 찍음 ($lookFails/10)"); return
        }
        if (s.pkg != cfg.gamePackage) { out.status("게임 화면을 기다리는 중"); return }

        if (cfg.inspect) report(s, cfg)
        if (cfg.rebirthOn && rebirth(s, cfg)) return

        val top = area(cfg, Spot.WAVE_TOP, s.frame)
        val r = FloorParser.read(s.lines, top, area(cfg, Spot.WAVE_CENTER, s.frame), Spot.WAVE_TOP in cfg.targets)
        if (r == null) { out.status("층수를 못 읽음"); return }
        if (tracker.add(r.floor) == FloorTracker.Event.REBORN) {
            out.log("층수가 ${tracker.floor}층으로 내려감: 프리셋을 다시 맞춤")
            forget()
        }
        out.floor(tracker.floor, r.source)
        val floor = tracker.floor ?: run { out.status("층수 확인 중 (${r.floor}?)"); return }

        if (!cfg.presetOn) { out.status("감시 중 (프리셋 교체 꺼짐)"); return }
        val want = Rules.at(cfg.rules, tracker.peak ?: floor)
        var note = "감시 중"
        for ((p, n) in listOf(Preset.HERO to want.hero, Preset.RELIC to want.relic)) {
            val w = work.getValue(p)
            if (n == 0 || w.applied == n) continue
            if (w.off) { note = "${p.label} 프리셋 멈춤"; continue }
            if (clock() < w.retryAt) { note = "${p.label} 프리셋 재시도 대기"; continue }
            val lack = missing(cfg, p, n)
            if (lack != null) {
                note = lack
                if (w.warned != lack) { w.warned = lack; out.log(lack) }
                continue
            }
            if (!visible(s.frame, cfg, Spot.HOME)) { note = "전투 화면이 아님"; continue }
            if (cfg.inspect) { note = "${p.label} ${n}번으로 바꿀 차례"; continue }
            change(p, n, w)
            return
        }
        out.status(note)
    }

    private fun forget() = work.values.forEach { it.applied = null; it.fails = 0; it.retryAt = 0; it.off = false }

    // ---- 프리셋 ----

    private fun missing(cfg: Config, p: Preset, n: Int): String? {
        val need = listOf(Spot.HOME, Spot.button(p, n)).firstOrNull { cfg.targets[it]?.image == null }
        if (need != null) return "등록 필요: ${need.label}"
        val buttons = (1..5).count { cfg.targets[Spot.button(p, it)]?.image != null }
        if (cfg.targets.getValue(Spot.button(p, n)).selected == null && buttons < 3)
            return "등록 필요: ${Spot.button(p, n).label}의 선택된 모습 (또는 번호 버튼 3개 이상)"
        return null
    }

    private suspend fun change(p: Preset, n: Int, w: Work) {
        val name = "${p.label} 프리셋 ${n}번"
        out.status("$name 적용 중")
        var problem: String? = null
        try {
            if (doChange(p, n)) out.log("$name 적용 확인") else out.log("$name 이미 적용돼 있음")
        } catch (e: Fail) { problem = e.message }
        catch (e: LookFailed) { problem = "화면을 못 찍음: ${e.message}" }

        if (problem == null) { w.applied = n; w.fails = 0; out.error(null) }
        else {
            w.fails++
            w.off = w.fails >= MAX_FAILS
            w.retryAt = clock() + RETRY_WAIT
            val msg = "$name 실패 (${w.fails}/$MAX_FAILS): $problem"
            out.log(msg); out.error(msg)
        }
        goHome(p)
    }

    /** 바꿨으면 true, 처음부터 그 프리셋이었으면 false. 확인하지 못하면 [Fail]. */
    private suspend fun doChange(p: Preset, n: Int): Boolean {
        val button = Spot.button(p, n)
        var s = look()
        for (t in listOf(Spot.open(p), Spot.list(p))) {
            if (config().targets[t]?.image == null || visible(s.frame, config(), button)) continue
            s = waitFor(t, s)
            press(s, spot(s.frame, t), t.label)
            s = settle()
        }
        s = waitFor(button, s)
        if (selected(s.frame, p) == n) return false
        press(s, spot(s.frame, button), button.label)

        var confirmed = 0
        repeat(6) {
            s = settle()
            when (val f = Popups.presetConfirm(s.lines, area(config(), Spot.CONFIRM_AREA, s.frame))) {
                is Popups.Refuse -> {
                    f.cancel?.let { c -> press(s, c.box, "취소") }
                    throw Fail("확인창에 '${f.word}' 글이 있어 누르지 않음")
                }
                is Popups.Confirm -> {
                    if (confirmed++ >= 2) throw Fail("확인창이 닫히지 않음")
                    press(s, f.ok.box, "프리셋 확인창의 확인")
                }
                null -> if (selected(s.frame, p) == n) return true
            }
        }
        throw Fail("적용됐는지 확인하지 못함")
    }

    /** 지금 선택된 프리셋 번호. 확실하지 않으면 null. */
    private fun selected(f: Frame, p: Preset): Int? {
        val cfg = config()
        val regs = (1..5).mapNotNull { n -> cfg.targets[Spot.button(p, n)]?.takeIf { it.image != null }?.let { n to it } }
        // 1) '선택된 모습'이 '기본 모습'보다 뚜렷하게 더 닮은 버튼이 딱 하나일 때
        val byImage = regs.filter { (_, r) ->
            val sel = r.selected ?: return@filter false
            val a = r.box.grow(MARGIN, f.w, f.h)
            val s = Matcher.find(f, sel, a, 30.0)
            if (s.score < r.sensitivity / 100.0) return@filter false
            val here = f.meanRgb(s.box)
            fun gap(t: Frame) = t.meanRgb().let { m -> (0..2).sumOf { kotlin.math.abs(m[it] - here[it]) } }
            val normal = Matcher.find(f, r.image!!, a, 255.0).score
            s.score > normal + 0.03 || gap(sel) + 12 < gap(r.image)
        }
        if (byImage.size == 1) return byImage[0].first
        if (byImage.size > 1) return null
        // 2) 번호 버튼들 중 색이 혼자 다른 것. 버튼들이 실제로 보일 때만 쓴다.
        if (regs.size < 3 || regs.count { find(f, it.second, 60, 255.0).second } < regs.size - 1) return null
        return Matcher.oddOne(regs.associate { (n, r) -> n to f.meanRgb(r.box) })
    }

    /** 닫기 버튼을 눌러 전투 화면으로 돌아온다. 못 돌아오면 전체를 멈춘다. */
    private suspend fun goHome(p: Preset) {
        repeat(6) {
            val s = try { look() } catch (e: LookFailed) { delay(PAUSE); return@repeat }
                catch (e: Fail) { delay(PAUSE); return@repeat }
            val close = Spot.close(p)
            if (visible(s.frame, config(), close)) {
                try { press(s, spot(s.frame, close), close.label) } catch (_: Fail) { } catch (_: LookFailed) { }
            } else if (visible(s.frame, config(), Spot.HOME)) return
            delay(PAUSE)
        }
        throw Halt("${p.label} 프리셋 작업 뒤 전투 화면으로 돌아오지 못했어요")
    }

    // ---- 환생 ----

    /** 환생결과 창이 떠 있으면 처리하고 true. */
    private suspend fun rebirth(first: Scene, cfg: Config): Boolean {
        val a = area(cfg, Spot.REBIRTH_AREA, first.frame)
        if (Popups.rebirthTitle(first.lines, a) == null) { rebirthTries = 0; return false }
        val f = Popups.rebirth(first.lines, a)
        if (cfg.inspect) {
            out.status(if (f is Popups.Confirm) "환생결과 창 찾음" else "환생결과 창은 찾았지만 확인 버튼은 못 찾음"); return true
        }
        if (f !is Popups.Confirm) {
            out.status("환생결과 창: 확인 버튼을 기다리는 중")
            return true
        }
        if (rebirthTries++ >= MAX_FAILS) throw Halt("환생결과 창의 확인을 ${MAX_FAILS}번 눌러도 닫히지 않아요")
        out.status("환생결과 확인 중")
        try {
            press(first, f.ok.box, "환생결과의 확인")
            val s = settle()
            if (Popups.rebirthTitle(s.lines, area(config(), Spot.REBIRTH_AREA, s.frame)) != null) return true
        } catch (e: Fail) { out.log("환생결과 확인 다시 시도: ${e.message}"); return true }
        catch (e: LookFailed) { out.log("환생결과 확인 다시 시도: ${e.message}"); return true }
        rebirthTries = 0
        tracker.reset(); out.floor(null, null); forget()
        out.log("환생 완료: 층수를 다시 읽음")
        return true
    }

    // ---- 화면 보기와 누르기 ----

    private suspend fun look(): Scene {
        val s = dev.look()
        if (s.pkg != config().gamePackage) throw Fail("게임이 아닌 화면으로 바뀜")
        return s
    }

    private suspend fun settle(): Scene { delay(PAUSE); return look() }

    private suspend fun waitFor(t: Spot, first: Scene): Scene {
        var s = first
        repeat(4) {
            if (visible(s.frame, config(), t)) return s
            s = settle()
        }
        if (visible(s.frame, config(), t)) return s
        throw Fail("'${t.label}'이(가) 화면에 없음")
    }

    private fun area(cfg: Config, t: Spot, f: Frame): Box {
        cfg.targets[t]?.box?.takeIf { f.inside(it) }?.let { return it }
        return when (t) {
            Spot.WAVE_TOP -> Box(0, 0, f.w, f.h / 5)
            Spot.WAVE_CENTER -> Box(0, f.h / 5, f.w, f.h * 3 / 10)
            else -> Box(0, 0, f.w, f.h)
        }
    }

    private fun find(f: Frame, r: Registered, min: Int = r.sensitivity, gap: Double = 45.0): Pair<Match, Boolean> {
        if (kotlin.math.abs(r.screenH - f.h) > 4) throw Halt("화면 비율이 등록할 때와 달라요. 화면을 다시 등록해 주세요")
        val a = r.box.grow(MARGIN, f.w, f.h)
        val m = listOfNotNull(r.image, r.selected).map { Matcher.find(f, it, a, gap) }.maxBy { it.score }
        return m to (m.score * 100 >= min)
    }

    private fun visible(f: Frame, cfg: Config, t: Spot): Boolean {
        val r = cfg.targets[t]?.takeIf { it.image != null } ?: return false
        return find(f, r).second
    }

    private fun spot(f: Frame, t: Spot) = find(f, config().targets.getValue(t)).first.box

    /** 유일한 터치 통로. 하나라도 어긋나면 누르지 않는다. */
    private suspend fun press(s: Scene, b: Box, what: String) {
        val cfg = config()
        if (cfg.inspect) throw Fail("검사 모드에서는 누르지 않음")
        if (!s.frame.inside(Box(b.cx, b.cy, 1, 1))) throw Fail("'$what' 위치가 화면 밖")
        val now = dev.peek()
        if (dev.foreground() != cfg.gamePackage) throw Fail("게임이 아닌 화면으로 바뀜")
        if (Frame.patchDiff(s.frame, now, b.cx, b.cy) > 35) throw Fail("'$what'을(를) 누르기 직전에 화면이 바뀜")
        if (!dev.tap(b.cx, b.cy)) throw Fail("'$what' 터치를 안드로이드가 거부함")
        out.log("누름: $what (${b.cx}, ${b.cy})")
    }

    // ---- 검사 모드 ----

    private fun report(s: Scene, cfg: Config) {
        val sb = StringBuilder()
        val r = FloorParser.read(s.lines, area(cfg, Spot.WAVE_TOP, s.frame), area(cfg, Spot.WAVE_CENTER, s.frame), Spot.WAVE_TOP in cfg.targets)
        sb.append("화면 ${s.frame.w}×${s.frame.h}\n층수: ").append(r?.let { "${it.floor} (${it.source.label})" } ?: "못 읽음").append('\n')
        for ((t, reg) in cfg.targets.toSortedMap()) if (reg.image != null) {
            val (m, ok) = find(s.frame, reg)
            sb.append(if (ok) "● " else "○ ").append(t.label).append("  ${(m.score * 100).toInt()}% / 기준 ${reg.sensitivity}%\n")
        }
        for (p in Preset.entries) if ((1..5).any { Spot.button(p, it) in cfg.targets })
            sb.append("선택된 ${p.label} 프리셋: ").append(selected(s.frame, p)?.let { "${it}번" } ?: "모름").append('\n')
        sb.append("읽은 글:\n")
        s.lines.sortedBy { it.box.y }.forEach { sb.append("  ").append(it.text).append("  (${it.box.cx}, ${it.box.cy})\n") }
        out.inspect(sb.toString())
    }

    companion object {
        const val MAX_FAILS = 3
        const val RETRY_WAIT = 30_000L
        const val PAUSE = 900L
        /** 등록한 자리에서 이만큼까지 어긋나도 찾는다. */
        const val MARGIN = 14
    }
}

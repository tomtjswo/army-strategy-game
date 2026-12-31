package kr.presetmanager.core

enum class Preset(val label: String) { HERO("영웅"), RELIC("유물") }

/** 사용자가 직접 등록하는 화면 요소. key는 저장에 쓰이므로 바꾸지 않는다. */
enum class Spot(val key: String, val label: String, val image: Boolean, val help: String) {
    HOME("home", "전투 화면 표시", true, "전투 화면에서만 보이고 움직이지 않는 부분"),
    WAVE_TOP("wave_top", "상단 Wave 글자 영역", false, "선택 사항. 비우면 화면 위쪽 20%에서 찾음"),
    WAVE_CENTER("wave_center", "중앙 큰 층수 영역", false, "선택 사항. 비우면 화면 20~50%에서 찾음"),
    HERO_OPEN("hero_open", "영웅: 여는 버튼", true, "전투 화면에서 영웅 프리셋으로 갈 때 처음 누르는 버튼"),
    HERO_LIST("hero_list", "영웅: 두 번째 버튼", true, "선택 사항. 프리셋까지 한 번 더 눌러야 할 때만"),
    HERO_1("hero_1", "영웅 프리셋 1", true, "프리셋 번호 버튼"),
    HERO_2("hero_2", "영웅 프리셋 2", true, "프리셋 번호 버튼"),
    HERO_3("hero_3", "영웅 프리셋 3", true, "프리셋 번호 버튼"),
    HERO_4("hero_4", "영웅 프리셋 4", true, "프리셋 번호 버튼"),
    HERO_5("hero_5", "영웅 프리셋 5", true, "프리셋 번호 버튼"),
    HERO_CLOSE("hero_close", "영웅: 닫기 버튼", true, "선택 사항. 전투 화면으로 돌아올 때 누르는 버튼"),
    RELIC_OPEN("relic_open", "유물: 여는 버튼", true, "전투 화면에서 유물 프리셋으로 갈 때 처음 누르는 버튼"),
    RELIC_LIST("relic_list", "유물: 두 번째 버튼", true, "선택 사항. 프리셋까지 한 번 더 눌러야 할 때만"),
    RELIC_1("relic_1", "유물 프리셋 1", true, "프리셋 번호 버튼"),
    RELIC_2("relic_2", "유물 프리셋 2", true, "프리셋 번호 버튼"),
    RELIC_3("relic_3", "유물 프리셋 3", true, "프리셋 번호 버튼"),
    RELIC_4("relic_4", "유물 프리셋 4", true, "프리셋 번호 버튼"),
    RELIC_5("relic_5", "유물 프리셋 5", true, "프리셋 번호 버튼"),
    RELIC_CLOSE("relic_close", "유물: 닫기 버튼", true, "선택 사항. 전투 화면으로 돌아올 때 누르는 버튼"),
    CONFIRM_AREA("confirm_area", "프리셋 확인창 영역", false, "선택 사항. 비우면 화면 전체에서 찾음"),
    REBIRTH_AREA("rebirth_area", "환생결과 창 영역", false, "선택 사항. 비우면 화면 전체에서 찾음");

    /** 프리셋 번호 버튼은 '선택된 모습'도 따로 등록할 수 있다. */
    val hasSelected get() = key.last().isDigit()

    companion object {
        fun of(key: String) = entries.firstOrNull { it.key == key }
        fun button(p: Preset, n: Int) = of("${p.name.lowercase()}_$n")!!
        fun open(p: Preset) = if (p == Preset.HERO) HERO_OPEN else RELIC_OPEN
        fun list(p: Preset) = if (p == Preset.HERO) HERO_LIST else RELIC_LIST
        fun close(p: Preset) = if (p == Preset.HERO) HERO_CLOSE else RELIC_CLOSE
    }
}

/** 등록한 내용. [screenH]는 등록 당시 화면 높이(가로 720 기준). */
class Registered(
    val box: Box,
    val screenH: Int,
    val image: Frame? = null,
    val selected: Frame? = null,
    val sensitivity: Int = 85,
)

data class Config(
    val gamePackage: String = "",
    val inspect: Boolean = true,
    val presetOn: Boolean = true,
    val rebirthOn: Boolean = true,
    val intervalMs: Long = 2000,
    val rules: List<Rule> = emptyList(),
    val targets: Map<Spot, Registered> = emptyMap(),
)

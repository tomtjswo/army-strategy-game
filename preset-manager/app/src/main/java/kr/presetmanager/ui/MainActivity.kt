package kr.presetmanager.ui

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.BitmapFactory
import android.media.projection.MediaProjectionManager
import android.os.Bundle
import android.provider.Settings
import android.text.InputType
import android.view.View
import android.widget.*
import kr.presetmanager.*
import kr.presetmanager.core.*
import java.io.File

@SuppressLint("SetTextI18n")
class MainActivity : Activity() {
    private val tabs = listOf("홈", "층수 조건", "화면 등록", "기록")
    private var tab = 0
    private lateinit var body: ScrollView
    private val bar by lazy { LinearLayout(this) }
    private var live: (() -> Unit)? = null
    private val refresh = { live?.invoke(); Unit }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        tab = b?.getInt("tab") ?: 0
        body = ScrollView(this).apply { isFillViewport = true; clipToPadding = false; setPadding(dp(12), dp(12), dp(12), dp(24)) }
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(BG); fitsSystemWindows = true }
        root.addView(bar.apply { setPadding(dp(8), dp(8), dp(8), 0) })
        root.addView(body, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
    }

    override fun onSaveInstanceState(o: Bundle) { super.onSaveInstanceState(o); o.putInt("tab", tab) }
    override fun onResume() { super.onResume(); Hub.listen(refresh); AutoService.live?.hidePanel(true); draw() }
    override fun onPause() { Hub.unlisten(refresh); AutoService.live?.hidePanel(false); super.onPause() }

    private fun draw(keep: Boolean = true) {
        val y = if (keep) body.scrollY else 0
        bar.removeAllViews()
        tabs.forEachIndexed { i, t ->
            bar.addView(text(t, 14f, if (i == tab) BG else SOFT, true).apply {
                gravity = android.view.Gravity.CENTER; minHeight = dp(42)
                background = round(if (i == tab) GOOD else CARD, dp(8))
                setOnClickListener { tab = i; draw(false) }
            }, LinearLayout.LayoutParams(0, -2, 1f).apply { if (i > 0) leftMargin = dp(6) })
        }
        live = null
        body.removeAllViews()
        body.addView(when (tab) { 0 -> home(); 1 -> rules(); 2 -> targets(); else -> logs() })
        live?.invoke()
        body.post { body.scrollTo(0, y) }
    }

    private fun change(f: (Config) -> Config) { Store.update(f); draw() }

    // ---- 홈 ----

    private fun home(): View {
        val c = Store.config
        val now = text("", 22f, bold = true); val st = text("", 15f, SOFT); val err = text("", 14f, BAD)
        val go = button("시작", true) { AutoService.live?.toggle() ?: toast("접근성 서비스를 먼저 켜 주세요") }
        val access = text("", 14f); val shot = text("", 14f)
        live = {
            now.text = Hub.floor?.let { "%,d층".format(it) + "  " + Hub.floorFrom } ?: "층수 --"
            st.text = Hub.status
            err.text = Hub.error ?: ""; err.visibility = if (Hub.error == null) View.GONE else View.VISIBLE
            go.text = if (Hub.running) "정지" else "시작"
            val a = AutoService.live != null
            access.text = if (a) "접근성 서비스: 켜짐" else "접근성 서비스: 꺼짐 (꼭 필요)"; access.setTextColor(if (a) GOOD else BAD)
            shot.text = if (Capture.ready) "화면 캡처: 준비됨" else "화면 캡처: 허용 필요"; shot.setTextColor(if (Capture.ready) GOOD else BAD)
        }
        return column(
            card(now, st, err, go),
            card(
                text("준비", 17f, bold = true),
                access, button("접근성 설정 열기") { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) },
                shot,
                if (Capture.direct) null else button("화면 캡처 허용") {
                    @Suppress("DEPRECATION")
                    startActivityForResult(getSystemService(MediaProjectionManager::class.java).createScreenCaptureIntent(), 7)
                },
                text("게임: " + (c.gamePackage.ifEmpty { null }?.let(::appName) ?: "고르지 않음"), 14f, if (c.gamePackage.isEmpty()) BAD else GOOD),
                button("게임 고르기") { pickGame() },
            ),
            card(
                text("기능", 17f, bold = true),
                toggle("검사 모드", "읽기만 하고 절대 누르지 않아요", c.inspect) { v ->
                    if (v) change { it.copy(inspect = true) }
                    else ask("검사 모드를 끌까요?", "이제부터 앱이 게임 화면을 실제로 누릅니다. '기록'에서 층수와 등록 화면이 맞게 읽히는지 먼저 확인해 주세요.") { change { it.copy(inspect = false) } }
                },
                toggle("층수별 프리셋 교체", "조건에 맞는 영웅·유물 프리셋으로 바꿔요", c.presetOn) { v -> change { it.copy(presetOn = v) } },
                toggle("환생결과 자동 확인", "환생결과 창의 확인을 누르고 층수를 다시 읽어요", c.rebirthOn) { v -> change { it.copy(rebirthOn = v) } },
                row(text("화면 확인 간격 ${c.intervalMs / 1000}초", 15f) to true,
                    button("−") { change { it.copy(intervalMs = (it.intervalMs - 1000).coerceAtLeast(1000)) } } to false,
                    button("+") { change { it.copy(intervalMs = (it.intervalMs + 1000).coerceAtMost(10000)) } } to false),
            ),
            text("버전 " + packageManager.getPackageInfo(packageName, 0).versionName, 12f, SOFT),
            gap = 12,
        )
    }

    private fun toggle(t: String, help: String, on: Boolean, f: (Boolean) -> Unit): View {
        @SuppressLint("UseSwitchCompatOrMaterialCode") val s = Switch(this).apply { isChecked = on; contentDescription = t }
        s.setOnCheckedChangeListener { _, v -> f(v) }
        return row(column(text(t, 15f, bold = true), text(help, 13f, SOFT), gap = 2) to true, s to false)
    }

    private fun appName(p: String) = try {
        packageManager.getApplicationLabel(packageManager.getApplicationInfo(p, 0)).toString()
    } catch (_: Exception) { "$p (설치 안 됨)" }

    private fun pickGame() {
        val apps = packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
            .map { it.loadLabel(packageManager).toString() to it.activityInfo.packageName }
            .filter { it.second != packageName }.distinctBy { it.second }
            .sortedWith(compareByDescending<Pair<String, String>> { "환생" in it.first }.thenBy { it.first })
        AlertDialog.Builder(this).setTitle("자동으로 누를 게임").setItems(apps.map { it.first }.toTypedArray()) { _, i ->
            change { it.copy(gamePackage = apps[i].second) }
        }.setNegativeButton("취소", null).show()
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(q: Int, r: Int, data: Intent?) {
        if (q == 7 && r == RESULT_OK && data != null) ProjectionService.start(this, data)
        if (q == 8) draw()
    }

    // ---- 층수 조건 ----

    private fun rules(): View {
        val list = Store.config.rules
        fun name(n: Int) = if (n == 0) "유지" else "${n}번"
        val rows = list.sortedBy { it.minFloor }.map { r ->
            card(row(
                column(text("%,d층 이상".format(r.minFloor), 17f, if (r.on) INK else SOFT, true),
                    text("영웅 ${name(r.hero)}  ·  유물 ${name(r.relic)}" + if (r.on) "" else "  ·  꺼짐", 14f, SOFT), gap = 2) to true,
                button("수정") { editRule(r) } to false))
        }
        return column(
            button("조건 추가", true) { editRule(null) },
            *rows.toTypedArray(),
            text(if (rows.isEmpty()) "아직 조건이 없어요. 예: 1층 이상 → 영웅 1번, 1,000층 이상 → 영웅 2번"
            else "환생한 뒤 다시 맞추려면 '1층 이상' 조건도 있어야 해요. '유지'로 둔 항목은 더 낮은 조건의 번호를 그대로 씁니다. 막혀서 몇 층 내려가도 프리셋은 되돌리지 않아요.", 13f, SOFT),
            gap = 10,
        )
    }

    private fun editRule(old: Rule?) {
        var hero = old?.hero ?: 0; var relic = old?.relic ?: 0; var on = old?.on ?: true
        val floor = EditText(this).apply { inputType = InputType.TYPE_CLASS_NUMBER; setText(old?.minFloor?.toString() ?: ""); hint = "층수"; textSize = 18f }
        fun picker(start: Int, set: (Int) -> Unit) = RadioGroup(this).apply {
            orientation = RadioGroup.HORIZONTAL
            (0..5).forEach { n ->
                addView(RadioButton(context).apply {
                    id = n + 1; text = if (n == 0) "유지" else "$n"; textSize = 14f; setTextColor(INK)
                    buttonDrawable = null; gravity = android.view.Gravity.CENTER; minHeight = dp(42)
                    background = android.graphics.drawable.StateListDrawable().apply {
                        addState(intArrayOf(android.R.attr.state_checked), round(0xFF2F7D63.toInt(), dp(8), GOOD)); addState(intArrayOf(), round(CARD2, dp(8)))
                    }
                }, RadioGroup.LayoutParams(0, -2, 1f).apply { if (n > 0) leftMargin = dp(4) })
            }
            check(start + 1); setOnCheckedChangeListener { _, i -> set(i - 1) }
        }
        val view = column(text("이 층 이상이면", 13f, SOFT), floor, text("영웅 프리셋", 13f, SOFT), picker(hero) { hero = it },
            text("유물 프리셋", 13f, SOFT), picker(relic) { relic = it }, toggle("이 조건 사용", "", on) { on = it })
            .apply { setPadding(dp(18), dp(8), dp(18), 0) }
        val d = AlertDialog.Builder(this).setTitle(if (old == null) "조건 추가" else "조건 수정").setView(ScrollView(this).apply { addView(view) })
            .setPositiveButton("저장", null).setNegativeButton("취소", null)
        if (old != null) d.setNeutralButton("삭제") { _, _ -> change { it.copy(rules = it.rules - old) } }
        val shown = d.show()
        shown.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val n = floor.text.toString().toIntOrNull()
            when {
                n == null || n < 1 -> toast("층수를 1 이상으로 적어 주세요")
                hero == 0 && relic == 0 -> toast("영웅이나 유물 중 하나는 번호를 골라 주세요")
                Store.config.rules.any { it !== old && it.minFloor == n } -> toast("같은 층수의 조건이 이미 있어요")
                else -> { change { c -> c.copy(rules = c.rules.filter { it !== old } + Rule(n, hero, relic, on)) }; shown.dismiss() }
            }
        }
    }

    // ---- 화면 등록 ----

    private fun targets(): View {
        val c = Store.config
        val caps = Store.captureList()
        val list = Spot.entries.map { t ->
            val r = c.targets[t]
            val state = when {
                r == null -> "등록 안 됨"
                !t.image -> "영역 ${r.box.w}×${r.box.h}"
                else -> "등록됨 · 기준 ${r.sensitivity}%" + if (t.hasSelected) (if (r.selected != null) " · 선택된 모습 있음" else "") else ""
            }
            val pic = r?.image?.let { f -> ImageView(this).apply { setImageBitmap(f.toBitmap()); adjustViewBounds = true; maxWidth = dp(72); maxHeight = dp(48) } }
            val info = column(text(t.label, 15f, bold = true), text(state, 13f, if (r != null) GOOD else SOFT), text(t.help, 12f, SOFT), gap = 2)
            card(if (pic != null) row(info to true, pic to false, button("수정") { target(t) } to false)
            else row(info to true, button(if (r == null) "등록" else "수정") { target(t) } to false))
        }
        return column(
            card(text("등록 방법", 17f, bold = true),
                text("1. 게임을 켜고 등록할 화면을 띄웁니다.\n2. 떠 있는 창의 '캡처'를 누릅니다.\n3. 여기로 돌아와 항목의 '등록'을 누르고 버튼을 네모로 감쌉니다.", 14f, SOFT),
                text("찍어 둔 화면 ${caps.size}장", 14f),
                if (caps.isEmpty()) null else button("찍어 둔 화면 보기") { pickCapture("찍어 둔 화면") { f -> startActivity(Intent(this, EditActivity::class.java).putExtra("file", f.path)) } }),
            *list.toTypedArray(), gap = 10,
        )
    }

    private fun target(t: Spot) {
        val r = Store.config.targets[t]
        val items = mutableListOf<Pair<String, () -> Unit>>()
        items += (if (r == null) "찍어 둔 화면에서 등록" else "다른 화면으로 다시 등록") to { fromCapture(t, false) }
        Store.original(t, false)?.let { f -> items += "네모 다시 맞추기" to { edit(t, false, f) } }
        if (t.hasSelected && r != null) {
            items += (if (r.selected == null) "선택된 모습 등록" else "선택된 모습 다시 등록") to { fromCapture(t, true) }
            Store.original(t, true)?.let { f -> items += "선택된 모습 네모 다시 맞추기" to { edit(t, true, f) } }
        }
        if (r != null && t.image) items += "비슷함 기준 바꾸기 (${r.sensitivity}%)" to { sensitivity(t) }
        if (r != null) items += "지우기" to { ask("'${t.label}'을 지울까요?", "") { Store.remove(t); draw() } }
        AlertDialog.Builder(this).setTitle(t.label).setItems(items.map { it.first }.toTypedArray()) { _, i -> items[i].second() }
            .setNegativeButton("취소", null).show()
    }

    private fun sensitivity(t: Spot) {
        val v = listOf(70, 75, 80, 85, 90, 95)
        AlertDialog.Builder(this).setTitle("높을수록 똑같아야 누름").setItems(v.map { "$it%" }.toTypedArray()) { _, i -> Store.sensitivity(t, v[i]); draw() }
            .setNegativeButton("취소", null).show()
    }

    private fun fromCapture(t: Spot, sel: Boolean) {
        if (Store.captureList().isEmpty()) return toast("먼저 게임에서 떠 있는 창의 '캡처'를 눌러 주세요")
        pickCapture("어느 화면에서 등록할까요?") { edit(t, sel, it) }
    }

    private fun edit(t: Spot, sel: Boolean, f: File) {
        @Suppress("DEPRECATION")
        startActivityForResult(Intent(this, EditActivity::class.java).putExtra("file", f.path).putExtra("target", t.key).putExtra("selected", sel), 8)
    }

    private fun pickCapture(title: String, f: (File) -> Unit) {
        val files = Store.captureList()
        val grid = GridView(this).apply { numColumns = 3; verticalSpacing = dp(6); horizontalSpacing = dp(6); setPadding(dp(12), dp(12), dp(12), 0) }
        grid.adapter = object : BaseAdapter() {
            override fun getCount() = files.size
            override fun getItem(i: Int) = files[i]
            override fun getItemId(i: Int) = i.toLong()
            override fun getView(i: Int, v: View?, p: android.view.ViewGroup) = ((v as? ImageView) ?: ImageView(this@MainActivity)).apply {
                layoutParams = AbsListView.LayoutParams(-1, dp(150)); scaleType = ImageView.ScaleType.FIT_CENTER
                contentDescription = "캡처 ${i + 1}"
                setImageBitmap(BitmapFactory.decodeFile(files[i].path, BitmapFactory.Options().apply { inSampleSize = 4 }))
            }
        }
        val d = AlertDialog.Builder(this).setTitle(title).setView(grid).setNegativeButton("취소", null).show()
        grid.setOnItemClickListener { _, _, i, _ -> d.dismiss(); f(files[i]) }
    }

    // ---- 기록 ----

    private fun logs(): View {
        val ins = text("", 13f, SOFT).apply { setTextIsSelectable(true) }
        val log = text("", 13f, SOFT).apply { setTextIsSelectable(true) }
        live = {
            ins.text = Hub.inspect.ifEmpty { "검사 모드로 시작하면 읽은 층수와 글자, 등록 화면이 얼마나 닮았는지 여기 나와요." }
            log.text = Hub.logs.joinToString("\n").ifEmpty { "아직 기록이 없어요." }
        }
        return column(card(text("검사 결과", 17f, bold = true), ins), card(text("한 일", 17f, bold = true), log), gap = 12)
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_SHORT).show()
    private fun ask(t: String, m: String, f: () -> Unit) {
        AlertDialog.Builder(this).setTitle(t).setMessage(m).setPositiveButton("확인") { _, _ -> f() }
            .setNegativeButton("취소") { _, _ -> draw() }.setOnCancelListener { draw() }.show()
    }
}

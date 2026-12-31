package kr.presetmanager.core

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/** 가로를 [Frame.BASE_W]로 맞춘 화면 좌표의 사각형. */
data class Box(val x: Int, val y: Int, val w: Int, val h: Int) {
    val cx get() = x + w / 2
    val cy get() = y + h / 2
    val right get() = x + w
    val bottom get() = y + h
    fun contains(px: Int, py: Int) = px in x until right && py in y until bottom
    fun overlaps(o: Box) = x < o.right && o.x < right && y < o.bottom && o.y < bottom
    fun grow(m: Int, maxW: Int, maxH: Int): Box {
        val l = max(0, x - m); val t = max(0, y - m)
        return Box(l, t, min(maxW, right + m) - l, min(maxH, bottom + m) - t)
    }
}

/** ARGB 화면 한 장. */
class Frame(val w: Int, val h: Int, val px: IntArray) {
    fun inside(b: Box) = b.x >= 0 && b.y >= 0 && b.w > 0 && b.h > 0 && b.right <= w && b.bottom <= h

    fun crop(b: Box): Frame {
        val out = IntArray(b.w * b.h)
        for (r in 0 until b.h) System.arraycopy(px, (b.y + r) * w + b.x, out, r * b.w, b.w)
        return Frame(b.w, b.h, out)
    }

    fun gray(i: Int): Int {
        val p = px[i]
        return ((p shr 16 and 255) * 77 + (p shr 8 and 255) * 150 + (p and 255) * 29) shr 8
    }

    fun meanRgb(b: Box = Box(0, 0, w, h)): DoubleArray {
        var r = 0L; var g = 0L; var bl = 0L
        for (y in b.y until b.bottom) for (x in b.x until b.right) {
            val p = px[y * w + x]
            r += p shr 16 and 255; g += p shr 8 and 255; bl += p and 255
        }
        val n = (b.w * b.h).toDouble()
        return doubleArrayOf(r / n, g / n, bl / n)
    }

    /** 명암 표준편차. 무늬가 없는 그림은 찾을 수 없으므로 등록할 때 거른다. */
    fun contrast(): Double {
        var s = 0.0; var s2 = 0.0
        for (i in px.indices) { val g = gray(i).toDouble(); s += g; s2 += g * g }
        val n = px.size
        return kotlin.math.sqrt(max(0.0, s2 / n - (s / n) * (s / n)))
    }

    companion object {
        /** 모든 화면은 가로 720으로 맞춰서 다룬다. */
        const val BASE_W = 720

        /** 같은 자리 두 조각의 평균 밝기 차이(0~255). 터치 직전에 화면이 그대로인지 본다. */
        fun patchDiff(a: Frame, b: Frame, cx: Int, cy: Int, r: Int = 20): Double {
            if (a.w != b.w || a.h != b.h) return 255.0
            var sum = 0L; var n = 0
            for (y in max(0, cy - r) until min(a.h, cy + r)) for (x in max(0, cx - r) until min(a.w, cx + r)) {
                sum += abs(a.gray(y * a.w + x) - b.gray(y * a.w + x)); n++
            }
            return if (n == 0) 255.0 else sum.toDouble() / n
        }
    }
}

data class Match(val score: Double, val box: Box)

object Matcher {
    private fun colorGap(a: DoubleArray, b: DoubleArray) =
        maxOf(abs(a[0] - b[0]), abs(a[1] - b[1]), abs(a[2] - b[2]))

    /**
     * [area] 안에서 [t]와 가장 닮은 곳을 찾는다(정규화 상관계수).
     * [maxColorGap]을 넘게 색이 다르면 0점으로 본다. 회색으로 꺼진 버튼이나 어둡게 가려진 화면을 거른다.
     */
    fun find(f: Frame, t: Frame, area: Box, maxColorGap: Double = 45.0): Match {
        val none = Match(0.0, Box(area.x, area.y, t.w, t.h))
        val maxX = min(area.right, f.w) - t.w
        val maxY = min(area.bottom, f.h) - t.h
        if (maxX < area.x || maxY < area.y) return none
        // 큰 그림은 듬성듬성 읽어 빠르게 비교한다.
        val step = max(1, min(t.w, t.h) / 24)
        val n = ((t.w + step - 1) / step) * ((t.h + step - 1) / step)
        val tv = DoubleArray(n)
        var k = 0; var mean = 0.0
        for (y in 0 until t.h step step) for (x in 0 until t.w step step) { tv[k] = t.gray(y * t.w + x).toDouble(); mean += tv[k]; k++ }
        mean /= n
        var tVar = 0.0
        for (i in 0 until n) { tv[i] -= mean; tVar += tv[i] * tv[i] }
        if (tVar < 1e-6) return none

        fun score(ox: Int, oy: Int): Double {
            var s = 0.0; var s2 = 0.0; var c = 0.0; var i = 0
            for (y in 0 until t.h step step) {
                val row = (oy + y) * f.w + ox
                for (x in 0 until t.w step step) {
                    val g = f.gray(row + x).toDouble()
                    s += g; s2 += g * g; c += g * tv[i]; i++
                }
            }
            val v = s2 - s * s / n
            return if (v < 1e-6) 0.0 else c / kotlin.math.sqrt(v * tVar)
        }

        var best = -1.0; var bx = area.x; var by = area.y
        for (y in area.y..maxY step 2) for (x in area.x..maxX step 2) {
            val s = score(x, y); if (s > best) { best = s; bx = x; by = y }
        }
        val x0 = bx; val y0 = by
        for (y in max(area.y, y0 - 1)..min(maxY, y0 + 1)) for (x in max(area.x, x0 - 1)..min(maxX, x0 + 1)) {
            val s = score(x, y); if (s > best) { best = s; bx = x; by = y }
        }
        val box = Box(bx, by, t.w, t.h)
        if (colorGap(f.meanRgb(box), t.meanRgb()) > maxColorGap) return Match(0.0, box)
        return Match(max(0.0, best), box)
    }

    /**
     * 나란한 버튼 중 색이 혼자 다른 것의 번호. 확실하지 않으면 null.
     * 선택된 프리셋만 색이 다르게 칠해지는 것을 이용한다.
     */
    fun oddOne(colors: Map<Int, DoubleArray>): Int? {
        if (colors.size < 3) return null
        val median = DoubleArray(3) { c -> colors.values.map { it[c] }.sorted()[colors.size / 2] }
        val d = colors.mapValues { colorGap(it.value, median) }.entries.sortedByDescending { it.value }
        return d[0].takeIf { it.value >= 18 && it.value >= 2.5 * max(d[1].value, 1.0) }?.key
    }
}

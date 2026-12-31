package kr.ldremote

import org.junit.Assert.*
import org.junit.Test

class MacroTest {
    @Test fun 녹화_간격은_아이폰_시계로() {
        val r = Recorder(1000)
        r.add(1500, listOf(Pt(.1f, .2f, 0), Pt(.1f, .2f, 80)), "", "g"); r.add(3580, emptyList(), "back", "")
        assertEquals(listOf(500L, 2000L), r.steps.map { it.wait })
    }
    @Test fun 저장하고_읽기() {
        val m = listOf(Macro(7, "이름", listOf(Step(5, listOf(Pt(.25f, .5f, 0), Pt(.5f, .75f, 90)), "", "g"), Step(9, key = "back")), 3, 10))
        assertEquals(m, Codec.read(Codec.write(m)))
    }
    @Test fun 주소와_코드() {
        assertEquals("https://a.b.workers.dev", Store.cleanServer(" a.b.workers.dev/ld ")); assertNull(Store.cleanServer("https://a.b/evil?x"))
        assertTrue(Store.validCode(Store.cleanCode("abcd-2345-wxyz"))); assertFalse(Store.validCode("ABCD2345WXY0"))
        assertEquals("room은 웹과 같아야 함", 32, Store.room("ABCD2345WXYZ").length)
    }
}

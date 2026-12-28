/* 블록 스쿼드: 보스별 전용 스킬 표. 규칙(core.js)과 화면(rig.js, view.js, ui.js)이 함께 쓴다.
   m 동작, t 대상(all 모두, multi ct명, rand 매번 아무나, zone 한 명 둘레 r, one 맞서는 상대, self 자신, blink 뒤로 순간 이동)
   x 공격력 배수, ht 횟수, gap 간격, fl 닿기까지, stun 기절, slow 느려짐, burn 화상(초마다 공격력 배수), heal 회복, guard 피해 절반
   셋째 스킬은 체력이 절반 아래로 떨어지면 쓴다 */
(function (g) {
'use strict';
const B = {
  '고목 거인': { c: '#8fdc5a', rage: '고목 거인이 분노했다!', sk: [
    { id: 'root', n: '뿌리 가시', m: 'bRoot', t: 'multi', ct: 3, x: .63, fl: .12, stun: .8, c: '#b98a5a', d: '세 명의 발밑에서 뿌리가 솟아 0.8초 묶어요' },
    { id: 'leaf', n: '낙엽 회오리', m: 'bSpin', t: 'all', x: .28, ht: 3, gap: .3, fl: .08, c: '#ff9a4a', d: '몸을 돌려 낙엽으로 모두를 세 번 베어요' },
    { id: 'wood', n: '숲의 숨결', m: 'bRaise', t: 'self', heal: .07, guard: 2.5, c: '#8dff9a', d: '체력을 7% 되찾고 잠시 단단해져요' }] },
  '바위 군주': { c: '#cfd8ea', rage: '바위 군주가 분노했다!', sk: [
    { id: 'rock', n: '바위 던지기', m: 'bThrow', t: 'zone', r: 1.9, x: 1.11, fl: .42, c: '#d8c8a8', d: '큰 바위를 던져 한 명과 그 둘레를 덮쳐요' },
    { id: 'jump', n: '지진 강타', m: 'bJump', t: 'all', x: .58, c: '#ffb070', d: '높이 뛰어올라 땅을 울려 모두를 쳐요' },
    { id: 'armor', n: '바위 갑옷', m: 'bGuard', t: 'self', guard: 5, c: '#bcd0f0', d: '바위를 둘러 5초 동안 피해를 절반만 받아요' }] },
  '황금 골렘': { c: '#ffe36e', rage: '황금 골렘이 분노했다!', sk: [
    { id: 'beam', n: '황금 광선', m: 'bBeam', t: 'all', x: .23, ht: 4, gap: .2, fl: .05, c: '#ffe36e', d: '가슴 보석에서 광선을 쏘아 모두를 네 번 태워요' },
    { id: 'coin', n: '동전 비', m: 'bRaise', t: 'rand', x: .37, ht: 8, gap: .12, fl: .4, c: '#ffc93d', d: '커다란 금화 8개를 아무 데나 떨어뜨려요' },
    { id: 'sand', n: '모래 폭풍', m: 'bSpin', t: 'all', x: .23, ht: 4, gap: .25, fl: .05, slow: 3, c: '#f0c46a', d: '모래바람으로 모두를 치고 3초 동안 느리게 해요' }] },
  '빙하 거인': { c: '#bff4ff', rage: '빙하 거인이 분노했다!', sk: [
    { id: 'breath', n: '눈보라 숨결', m: 'bBreath', t: 'all', x: .25, ht: 3, gap: .28, fl: .15, slow: 2.5, c: '#bff4ff', d: '차가운 숨으로 모두를 치고 2.5초 동안 느리게 해요' },
    { id: 'spear', n: '얼음 창', m: 'bThrow', t: 'multi', ct: 2, x: .70, fl: .32, stun: 1, c: '#7fd8ff', d: '두 명에게 얼음 창을 던져 1초 얼려요' },
    { id: 'berg', n: '빙산 낙하', m: 'bRaise', t: 'zone', r: 2.4, x: 1.33, fl: .55, c: '#9ae4ff', d: '한 명 머리 위로 빙산을 떨어뜨려 둘레까지 쳐요' }] },
  '용암 거인': { c: '#ff8a3a', rage: '용암 거인이 분노했다!', sk: [
    { id: 'punch', n: '화염 연타', m: 'bRush', t: 'one', x: .55, ht: 3, gap: .34, fl: 0, burn: .1, c: '#ff9a3a', d: '맞서는 상대에게 불주먹을 세 번 날려요' },
    { id: 'erupt', n: '용암 분출', m: 'bRoot', t: 'multi', ct: 4, x: .51, fl: .15, burn: .12, c: '#ff6a2a', d: '모두의 발밑에서 용암이 솟아 3초 동안 타올라요' },
    { id: 'bomb', n: '화산탄', m: 'bRoar', t: 'rand', x: .51, ht: 6, gap: .16, fl: .5, c: '#ffb04a', d: '등에서 불덩이 6개를 뿜어 아무 데나 떨어뜨려요' }] },
  '심연의 왕': { c: '#e07aff', rage: '심연의 왕이 분노했다!', sk: [
    { id: 'orbs', n: '어둠의 구슬', m: 'bCast', t: 'rand', x: .46, ht: 6, gap: .13, fl: .42, c: '#c07aff', d: '쫓아가는 어둠의 구슬 6개를 날려요' },
    { id: 'blink', n: '그림자 베기', m: 'bBlink', t: 'blink', x: 1.25, fl: .2, c: '#ff7ad0', d: '맨 뒤 병사 앞에 나타나 크게 베고 돌아와요' },
    { id: 'sun', n: '검은 태양', m: 'bSun', t: 'all', x: .85, fl: .5, stun: .5, c: '#a45aff', d: '검은 태양을 떨어뜨려 모두를 치고 0.5초 기절시켜요' }] },
  '폭풍의 천왕': { c: '#ffe86a', rage: '폭풍의 천왕이 분노했다!', sk: [
    { id: 'judge', n: '번개 심판', m: 'bRaise', t: 'multi', ct: 3, x: .63, fl: .12, stun: .8, c: '#ffe86a', d: '세 명의 머리 위로 벼락을 내리꽂아 0.8초 기절시켜요' },
    { id: 'gale', n: '칼바람', m: 'bSpin', t: 'all', x: .23, ht: 4, gap: .25, fl: .08, slow: 2.5, c: '#bfe4ff', d: '날카로운 바람으로 모두를 네 번 베고 2.5초 동안 느리게 해요' },
    { id: 'storm', n: '하늘의 분노', m: 'bRoar', t: 'rand', x: .42, ht: 9, gap: .13, fl: .1, c: '#fff3a0', d: '벼락 아홉 줄기를 아무 데나 퍼부어요' }] },
  '태엽 군주': { c: '#ffb85a', rage: '태엽 군주가 폭주한다!', sk: [
    { id: 'saw', n: '톱니 투척', m: 'bThrow', t: 'multi', ct: 4, x: .52, fl: .34, c: '#ffc878', d: '커다란 톱니바퀴를 던져 네 명까지 갈라요' },
    { id: 'steam', n: '증기 분사', m: 'bBreath', t: 'all', x: .22, ht: 3, gap: .28, fl: .15, burn: .07, c: '#fff0e0', d: '뜨거운 증기로 모두를 세 번 치고 화상을 입혀요' },
    { id: 'core', n: '과열 폭발', m: 'bSun', t: 'all', x: .88, fl: .1, stun: .5, c: '#ff8a3a', d: '몸속 화로를 터뜨려 모두를 치고 0.5초 기절시켜요' }] },
  '심해 군주': { c: '#7ae0ff', rage: '심해 군주가 바다를 뒤집는다!', sk: [
    { id: 'orbs', n: '진주 포격', m: 'bCast', t: 'rand', x: .46, ht: 6, gap: .13, fl: .42, c: '#c8f0ff', d: '쫓아가는 진주 6개를 날려요' },
    { id: 'gale', n: '소용돌이', m: 'bSpin', t: 'all', x: .23, ht: 4, gap: .25, fl: .08, slow: 2.5, c: '#5ac8ff', d: '물살로 모두를 네 번 치고 2.5초 동안 느리게 해요' },
    { id: 'breath', n: '먹물 해일', m: 'bBreath', t: 'all', x: .3, ht: 3, gap: .28, fl: .15, slow: 3, c: '#6a5ae0', d: '검푸른 물결로 모두를 세 번 덮쳐 3초 동안 느리게 해요' }] },
  '과자 여왕': { c: '#ffb0dc', rage: '과자 여왕이 단단히 화났다!', sk: [
    { id: 'saw', n: '도넛 던지기', m: 'bThrow', t: 'multi', ct: 4, x: .52, fl: .34, c: '#ff9ac8', d: '커다란 도넛을 굴려 네 명까지 쳐요' },
    { id: 'wood', n: '달콤한 간식', m: 'bRaise', t: 'self', heal: .06, guard: 2.5, c: '#ffc8e8', d: '간식을 먹어 체력을 6% 되찾고 잠시 단단해져요' },
    { id: 'storm', n: '별사탕 소나기', m: 'bRoar', t: 'rand', x: .42, ht: 9, gap: .13, fl: .1, c: '#ffe0f4', d: '별사탕 아홉 개를 아무 데나 퍼부어요' }] },
  '호박 대왕': { c: '#ffb04a', rage: '호박 대왕의 눈에 불이 켜졌다!', sk: [
    { id: 'bomb', n: '호박 폭탄', m: 'bRoar', t: 'rand', x: .5, ht: 6, gap: .16, fl: .5, c: '#ff9a3a', d: '불붙은 호박 6개를 아무 데나 떨어뜨려요' },
    { id: 'blink', n: '유령 걸음', m: 'bBlink', t: 'blink', x: 1.25, fl: .2, c: '#9affb0', d: '맨 뒤 병사 앞에 나타나 크게 베고 돌아와요' },
    { id: 'sun', n: '핏빛 보름달', m: 'bSun', t: 'all', x: .85, fl: .5, stun: .5, c: '#ff5a3a', d: '붉은 달을 떨어뜨려 모두를 치고 0.5초 기절시켜요' }] },
  '태고의 용왕': { c: '#c8ff6a', rage: '태고의 용왕이 깨어났다!', sk: [
    { id: 'jump', n: '대지 짓밟기', m: 'bJump', t: 'all', x: .58, c: '#d8c07a', d: '높이 뛰어올라 땅을 울려 모두를 쳐요' },
    { id: 'steam', n: '태고의 숨결', m: 'bBreath', t: 'all', x: .22, ht: 3, gap: .28, fl: .15, burn: .09, c: '#ff9a4a', d: '불타는 숨으로 모두를 세 번 치고 화상을 입혀요' },
    { id: 'erupt', n: '용맥 폭발', m: 'bRoot', t: 'multi', ct: 4, x: .56, fl: .15, burn: .12, c: '#ff6a2a', d: '모두의 발밑에서 불기둥이 솟아 3초 동안 타올라요' }] },
  '도깨비 대왕': { c: '#7ab8ff', rage: '도깨비 대왕이 방망이를 고쳐 쥔다!', sk: [
    { id: 'coin', n: '금 나와라 뚝딱', m: 'bRaise', t: 'rand', x: .44, ht: 8, gap: .13, fl: .35, c: '#ffd84a', d: '하늘에서 금덩이 여덟 개를 아무 데나 쏟아요' },
    { id: 'steam', n: '푸른 도깨비불', m: 'bBreath', t: 'all', x: .22, ht: 3, gap: .28, fl: .15, burn: .09, c: '#6ab8ff', d: '파란 불길로 모두를 세 번 치고 화상을 입혀요' },
    { id: 'punch', n: '방망이 난타', m: 'bRush', t: 'one', x: .62, ht: 3, gap: .34, fl: 0, stun: .8, c: '#ffc87a', d: '맞서는 병사를 방망이로 세 번 두들기고 0.8초 기절시켜요' }] },
  '은하 함장': { c: '#6affe0', rage: '은하 함장이 총공격을 명령한다!', sk: [
    { id: 'beam', n: '광자포', m: 'bBeam', t: 'all', x: .62, fl: .25, c: '#6affe0', d: '한 줄기 빛으로 모두를 꿰뚫어요' },
    { id: 'bomb', n: '유도 폭격', m: 'bRoar', t: 'rand', x: .5, ht: 6, gap: .16, fl: .5, c: '#ff8a5a', d: '폭탄 6개를 아무 데나 떨어뜨려요' },
    { id: 'sun', n: '초신성', m: 'bSun', t: 'all', x: .86, fl: .5, stun: .5, c: '#c8a0ff', d: '별을 터뜨려 모두를 치고 0.5초 기절시켜요' }] },
  '곰인형 대장': { c: '#ffc88a', rage: '곰인형 대장의 단추 눈이 번쩍인다!', sk: [
    { id: 'saw', n: '팽이 던지기', m: 'bThrow', t: 'multi', ct: 4, x: .52, fl: .34, c: '#ff6a5a', d: '커다란 팽이를 돌려 네 명까지 쳐요' },
    { id: 'jump', n: '포근한 엉덩방아', m: 'bJump', t: 'all', x: .58, slow: 2, c: '#ffe0b0', d: '높이 뛰어 내려앉아 모두를 치고 2초 동안 느리게 해요' },
    { id: 'storm', n: '장난감 상자 쏟기', m: 'bRoar', t: 'rand', x: .42, ht: 9, gap: .13, fl: .1, c: '#8ad8ff', d: '장난감 아홉 개를 아무 데나 와르르 쏟아요' }] },
  '태초의 신': { c: '#fff0a0', rage: '태초의 신이 눈을 뜬다!', sk: [
    { id: 'judge', n: '하늘의 심판', m: 'bRaise', t: 'multi', ct: 4, x: .58, fl: .3, c: '#fff0a0', d: '빛기둥으로 네 명까지 내리쳐요' },
    { id: 'wood', n: '생명의 빛', m: 'bRaise', t: 'self', heal: .06, guard: 2.5, c: '#c8ffd0', d: '체력을 6% 되찾고 잠시 단단해져요' },
    { id: 'orbs', n: '창조의 별', m: 'bCast', t: 'rand', x: .46, ht: 7, gap: .13, fl: .42, c: '#e0c0ff', d: '쫓아가는 별 7개를 날려요' }] },
  '요정 여왕': { c: '#e0a0ff', rage: '요정 여왕의 날개가 활짝 펴진다!', sk: [
    { id: 'gale', n: '날개 돌풍', m: 'bSpin', t: 'all', x: .23, ht: 4, gap: .25, fl: .08, slow: 2.5, c: '#a0ffd8', d: '날개 바람으로 모두를 네 번 치고 2.5초 동안 느리게 해요' },
    { id: 'root', n: '가시덩굴', m: 'bRoot', t: 'multi', ct: 4, x: .56, fl: .15, stun: .5, c: '#5ad07a', d: '네 명까지 발밑에서 가시덩굴이 솟아 0.5초 묶어요' },
    { id: 'orbs', n: '요정 불빛', m: 'bCast', t: 'rand', x: .46, ht: 7, gap: .13, fl: .42, c: '#ffc8f4', d: '쫓아가는 빛 7개를 날려요' }] },
  '해골 선장': { c: '#7affd0', rage: '해골 선장이 총공격을 외친다!', sk: [
    { id: 'bomb', n: '함포 사격', m: 'bRoar', t: 'rand', x: .5, ht: 6, gap: .16, fl: .5, c: '#ff9a4a', d: '포탄 6개를 아무 데나 떨어뜨려요' },
    { id: 'blink', n: '저주받은 칼', m: 'bBlink', t: 'blink', x: 1.25, fl: .2, c: '#7affd0', d: '맨 뒤 병사 앞에 나타나 크게 베고 돌아와요' },
    { id: 'coin', n: '금화 폭우', m: 'bRaise', t: 'rand', x: .44, ht: 8, gap: .13, fl: .35, c: '#ffd84a', d: '금화 여덟 무더기를 아무 데나 쏟아요' }] },
  '기계 황제': { c: '#3af0e8', rage: '기계 황제가 최대 출력으로 돌아간다!', sk: [
    { id: 'beam', n: '섬멸 광선', m: 'bBeam', t: 'all', x: .62, fl: .25, c: '#ff4ac0', d: '한 줄기 광선으로 모두를 꿰뚫어요' },
    { id: 'armor', n: '방어막 가동', m: 'bRaise', t: 'self', heal: .05, guard: 3, c: '#3af0e8', d: '체력을 5% 되찾고 3초 동안 단단해져요' },
    { id: 'storm', n: '전류 방출', m: 'bRoar', t: 'rand', x: .42, ht: 9, gap: .13, fl: .1, c: '#ffe86a', d: '번개 아홉 줄기를 아무 데나 내리쳐요' }] },
  '금서의 마왕': { c: '#d08aff', rage: '금서의 마지막 장이 펼쳐진다!', sk: [
    { id: 'saw', n: '책장 칼날', m: 'bThrow', t: 'multi', ct: 4, x: .52, fl: .34, c: '#f4e0b0', d: '날카로운 책장을 날려 네 명까지 베어요' },
    { id: 'breath', n: '잉크 해일', m: 'bBreath', t: 'all', x: .3, ht: 3, gap: .28, fl: .15, slow: 3, c: '#5a5ae0', d: '검은 잉크로 모두를 세 번 덮쳐 3초 동안 느리게 해요' },
    { id: 'sun', n: '이야기의 끝', m: 'bSun', t: 'all', x: .86, fl: .5, stun: .5, c: '#c05aff', d: '검은 달을 떨어뜨려 모두를 치고 0.5초 기절시켜요' }] },
  /* 전직 시련의 탑 */
  '시련의 문지기': { c: '#bcd0f0', rage: '문지기가 힘을 드러낸다!', sk: [
    { id: 'rock', n: '돌덩이 던지기', m: 'bThrow', t: 'zone', r: 1.9, x: 1.2, fl: .42, c: '#d8e0f0', d: '큰 돌을 던져요' },
    { id: 'jump', n: '바닥 울리기', m: 'bJump', t: 'all', x: .9, c: '#ffd08a', d: '뛰어올라 바닥을 울려요' },
    { id: 'armor', n: '돌 갑옷', m: 'bGuard', t: 'self', guard: 4, c: '#bcd0f0', d: '4초 동안 피해를 절반만 받아요' }] },
  '거울의 기사': { c: '#bfeaff', rage: '거울이 깨어지며 본모습이 드러난다!', sk: [
    { id: 'spear', n: '거울 창', m: 'bThrow', t: 'one', x: 1.1, fl: .32, stun: .6, c: '#bff4ff', d: '거울 창을 던져 0.6초 기절시켜요' },
    { id: 'blink', n: '거울 넘기', m: 'bBlink', t: 'blink', x: 1.3, fl: .2, c: '#d8f0ff', d: '거울 속으로 사라졌다가 눈앞에 나타나 베어요' },
    { id: 'beam', n: '반사광', m: 'bBeam', t: 'all', x: .4, ht: 4, gap: .2, fl: .05, c: '#e8fbff', d: '빛을 모아 네 번 태워요' }] },
  '별의 심판자': { c: '#ffc8ff', rage: '별들이 심판자에게 모여든다!', sk: [
    { id: 'orbs', n: '별 구슬', m: 'bCast', t: 'rand', x: .34, ht: 6, gap: .13, fl: .42, c: '#d8a0ff', d: '쫓아가는 별 구슬 6개를 날려요' },
    { id: 'judge', n: '별의 벼락', m: 'bRaise', t: 'multi', ct: 1, x: 1.2, fl: .12, stun: .7, c: '#ffe8a0', d: '벼락을 내리꽂아 0.7초 기절시켜요' },
    { id: 'sun', n: '별의 종말', m: 'bSun', t: 'all', x: 1.7, fl: .5, c: '#ff9af0', d: '커다란 별을 떨어뜨려요' }] },
  '탑의 주인': { c: '#ffe07a', rage: '탑의 주인이 왕관을 벗는다!', sk: [
    { id: 'beam', n: '왕의 시선', m: 'bBeam', t: 'all', x: .36, ht: 4, gap: .2, fl: .05, c: '#ffe07a', d: '눈빛으로 네 번 태워요' },
    { id: 'blink', n: '왕의 걸음', m: 'bBlink', t: 'blink', x: 1.35, fl: .2, c: '#fff6d8', d: '눈앞에 나타나 크게 베어요' },
    { id: 'sun', n: '황금 태양', m: 'bSun', t: 'all', x: 1.75, fl: .5, c: '#ffc83a', d: '황금 태양을 떨어뜨려요' }] },
  '시간의 파수꾼': { c: '#7ae8e0', rage: '파수꾼의 바늘이 거꾸로 돈다!', sk: [
    { id: 'spear', n: '시곗바늘 던지기', m: 'bThrow', t: 'one', x: 1.1, fl: .32, slow: 2, c: '#ffe07a', d: '커다란 바늘을 던져 2초 느리게 해요' },
    { id: 'orbs', n: '흩어진 초침', m: 'bCast', t: 'rand', x: .34, ht: 6, gap: .13, fl: .42, c: '#7ae8e0', d: '쫓아가는 초침 6개를 날려요' },
    { id: 'judge', n: '열두 시 종', m: 'bRaise', t: 'all', x: 1, fl: .12, slow: 2.5, c: '#b8fff8', d: '종을 울려 모두 2.5초 느리게 해요' }] }
};
if (typeof module !== 'undefined') module.exports = B; else g.Bosses = B;
})(typeof window === 'undefined' ? globalThis : window);

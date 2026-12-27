/* 블록 스쿼드: 전직 표. 직업마다 네 번 전직한다. skills.js 다음에 읽어 스킬을 더한다.
   CUT 전직 레벨, NAME 이름, 스킬은 차수마다 주력기(짧은 대기, main) - 특수 - 강한 스킬 순서
   v: 화면 효과 조각(view.js 의 layer), 앞에 ! 가 붙으면 첫 타격에만. 소리(audio.js)도 같은 표에서 고른다 */
(function (g) {
'use strict';
const SK = typeof module !== 'undefined' ? require('./skills.js') : g.Skills;
const SWAP = [0, 1, 3, 4, 5], CUT = [0, 15, 30, 50, 80], BONUS = [0, 8, 16, 25, 36]; // 전직할 때마다 공격력·체력이 오르는 비율(%)
const NAME = { tank: ['탱커', '방패기사', '성기사', '수호신'], bow: ['궁수', '명사수', '바람사수', '신궁'], heal: ['힐러', '사제', '대주교', '빛의 사도'], mage: ['마법사', '원소술사', '대마도사', '별의 현자'], rogue: ['암살자', '그림자칼', '달그림자', '밤의 군주'], drag: ['용기사', '창기병', '비룡기사', '용왕'], gun: ['총잡이', '저격수', '포격수', '천둥 총왕'], chro: ['시간술사', '시계지기', '시공술사', '영원의 지배자'] };
/* [이름, 대기, 설명, 규칙, 색, 효과, 그림] */
const T = {
  tank: [
    [['연속 베기', 4, '앞의 적을 빠르게 세 번 벤다', { m: 'tankM', t: 'near', x: .8, ct: 3, gap: .15 }, '#9fd0ff', 'slash:1 spark', 'claw'],
     ['수호의 맹세', 28, '모두에게 보호막을 씌우고 8초 동안 방어력 25% 증가', { m: 'tankCry', t: 'ally', who: 'all', bf: { def: 25 }, bt: 8, sh: .12 }, '#7db8ff', 'dome rise', 'shield'],
     ['거인의 방패', 22, '하늘에서 거대한 방패가 떨어져 둘레를 1초 기절', { m: 'ultM', t: 'self', r: 3.4, x: 4.6, stun: 1, fl: .1 }, '#6aaeff', 'drop:shield ring:3 spikes', 'slam']],
    [['빛의 검격', 4, '빛의 칼날을 앞으로 두 번 날린다', { m: 'tankM', t: 'line', w: 2.6, x: 1.45, ct: 2, gap: .2, fl: .08 }, '#ffe88a', 'moon:1', 'crescent'],
     ['성역', 36, '6초 동안 모두가 매초 회복하고 2.5초 동안 피해 절반', { m: 'tankCry', t: 'ally', who: 'all', bf: { hot: 1.6 }, bt: 6, guard: 2.5, need: 'hurt' }, '#fff0a8', 'col halo rise', 'cross'],
     ['심판의 망치', 26, '황금 망치가 떨어져 둘레를 1.5초 기절', { m: 'ultM', t: 'zone', r: 2.8, x: 8, stun: 1.5, fl: .4 }, '#ffd23a', 'drop:hammer ring:3 cross', 'hammer']],
    [['천공 참격', 4.5, '하늘을 가르는 칼날로 모든 적을 세 번 벤다', { m: 'tankM', t: 'all', x: 1.15, ct: 3, gap: .15, fl: .06 }, '#a8c8ff', 'moon:3 slash:1', 'triple'],
     ['불멸의 방벽', 42, '모두 5초 동안 피해 절반, 체력 20% 회복', { m: 'tankCry', t: 'ally', who: 'all', guard: 5, hp: .2, need: 'hurt' }, '#ffe28a', 'dome col wings', 'castle'],
     ['신벌의 대검', 32, '하늘만 한 대검이 전장을 내리쳐 모두 1초 기절', { m: 'ultM', t: 'all', x: 11, stun: 1, fl: .45 }, '#fff0c0', '!dark !drop:gsword ring:4 col spikes', 'gsword']]],
  bow: [
    [['속사', 4, '화살 네 대를 눈 깜짝할 새 쏜다', { m: 'bowM', t: 'near', x: .85, ct: 4, gap: .09, fl: .14 }, '#8ff0b0', 'arrow:1', 'arrows'],
     ['약점 간파', 28, '모든 적이 6초 동안 받는 피해 20% 증가', { m: 'bowB', t: 'all', x: .6, vul: 6 }, '#ff9a5a', 'eye ring:1', 'target'],
     ['꿰뚫는 저격', 22, '한 줄로 선 적을 모두 꿰뚫는 강한 한 발', { m: 'bowP', t: 'line', w: 3, x: 6, fl: .06 }, '#fff0a0', 'ray flashup spark', 'snipe']],
    [['바람 화살', 4, '바람을 두른 화살이 적 넷을 한꺼번에 꿰뚫는다', { m: 'bowM', t: 'multi', ct: 4, x: 2.2, fl: .18 }, '#7ff0e8', 'arrow:1.6 swirl:s', 'windarrow'],
     ['질풍의 축복', 34, '8초 동안 모두의 공격 속도 25%, 치명타 10% 증가', { m: 'bowB', t: 'ally', who: 'all', bf: { spd: 25, cri: 10 }, bt: 8 }, '#b8fff0', 'swirl:s halo', 'feather'],
     ['폭풍의 눈', 26, '회오리가 적을 끌어모아 다섯 번 찢는다', { m: 'bowR', t: 'zone', r: 3, x: 2, ct: 5, gap: .18, pull: 1, fl: .1 }, '#5fe0d0', '!swirl:l ring:2 leaf', 'spiral']],
    [['빛살 연사', 4.5, '빛의 화살 여섯 대가 적 사이를 튕겨 다닌다', { m: 'bowM', t: 'chain', x: 1.28, ct: 6, gap: .07, fl: .12 }, '#ffe88a', 'arrow:1.4 spark', 'zigzag'],
     ['시간을 묶는 화살', 40, '모든 적을 2.5초 동안 멈춘다', { m: 'bowP', t: 'all', x: 1.6, stun: 2.5, fl: .3 }, '#c8b0ff', '!clock ring:2', 'clock'],
     ['하늘을 가르는 화살', 32, '태양을 실은 화살이 전장을 휩쓴다', { m: 'ultC', t: 'all', x: 10.5, fl: .35 }, '#ffd23a', '!dark !bird:sun col ring:4 spark', 'sunarrow']]],
  heal: [
    [['빛의 화살', 4, '빛줄기 세 개가 앞쪽 적을 쫓아간다', { m: 'healM', t: 'multi', ct: 3, x: 1.45, fl: .24, need: 'calm' }, '#ffe88a', 'orb:.24', 'orbs'],
     ['재생의 기도', 24, '6초 동안 모두가 매초 크게 회복', { m: 'healS', t: 'ally', who: 'all', bf: { hot: 3 }, bt: 6, need: 'hurt' }, '#8dffb0', 'rise ring:2 leaf', 'sprout'],
     ['신성 폭발', 22, '빛의 별이 떨어져 크게 터진다', { m: 'healP', t: 'zone', r: 2.8, x: 5.2, fl: .35 }, '#fff0a0', 'drop:star ring:3 cross', 'star']],
    [['성스러운 파동', 4.5, '빛의 물결이 모든 적을 덮친다', { m: 'healM', t: 'all', x: 1.5, fl: .1, need: 'calm' }, '#a8e8ff', '!wave spark', 'wave'],
     ['기적', 34, '모두를 크게 회복시키고 보호막을 씌운다', { m: 'healS', t: 'ally', who: 'all', heal: 4, hp: .15, sh: .15, need: 'hurt' }, '#ffd8f0', 'col dome halo', 'heart'],
     ['하늘의 기둥', 26, '빛기둥 여섯 개가 적을 골라 내리꽂힌다', { m: 'healS', t: 'rand', x: 2.1, ct: 6, gap: .13, fl: .08 }, '#fff6c0', 'col:big ring:1 cross', 'pillars']],
    [['별빛 세례', 4.5, '별이 두 번 쏟아져 모든 적을 친다', { m: 'healM', t: 'all', x: 1.05, ct: 2, gap: .2, fl: .22, need: 'calm' }, '#ffd0f0', 'rain:star', 'starfall'],
     ['천상의 가호', 40, '10초 동안 모두의 공격력과 방어력 30% 증가, 보호막', { m: 'ultC', t: 'ally', who: 'all', bf: { atk: 30, def: 30 }, bt: 10, sh: .2 }, '#fff0c8', 'wings col rise', 'wing'],
     ['최후의 심판', 34, '하늘이 열리고 빛이 모두를 심판해 1초 기절', { m: 'ultC', t: 'all', x: 9.5, stun: 1, fl: .4 }, '#ffffff', '!dark !sun:light col:big ring:3 cross', 'judge']]],
  mage: [
    [['화염탄 연발', 4, '불덩이 세 개를 잇달아 던져 태운다', { m: 'mageM', t: 'strong', x: 1.05, ct: 3, gap: .13, fl: .22, burn: .12, bs: 2 }, '#ff8a3a', 'orb:.3 fire', 'fireballs'],
     ['원소 공명', 30, '8초 동안 자신의 공격력 40% 증가', { m: 'mageC', t: 'ally', who: 'me', bf: { atk: 40 }, bt: 8 }, '#ff9ae0', 'halo rise ring:2', 'atom'],
     ['얼음 폭풍', 22, '얼음 기둥이 솟아 둘레를 얼리고 3초 느려짐', { m: 'mageS', t: 'zone', r: 3, x: 5, slow: 3, fl: .15 }, '#8fe8ff', 'spikes:big ring:3 snow', 'crystal']],
    [['마력 파동', 4, '넓은 마력 광선이 앞을 쓸어 버린다', { m: 'mageM', t: 'line', w: 4, x: 2.1, fl: .05 }, '#7ab0ff', 'ray spark', 'beam'],
     ['시간 왜곡', 34, '모든 적을 5초 동안 느리게 한다', { m: 'mageC', t: 'all', x: 1.4, slow: 5 }, '#a8a0ff', '!clock ring:1', 'hourglass'],
     ['불새', 26, '불새가 전장을 가로질러 모두를 태운다', { m: 'mageS', t: 'all', x: 6.2, burn: .3, bs: 4, fl: .4 }, '#ff7a2e', '!bird:fire fire ring:2', 'bird']],
    [['별똥별', 4.5, '별똥별 다섯 개가 무작위로 쏟아진다', { m: 'mageM', t: 'rand', x: 1.6, ct: 5, gap: .09, fl: .26 }, '#b8a0ff', 'drop:sstar ring:1', 'comet'],
     ['별의 인도', 40, '10초 동안 모두의 공격력 20%, 치명타 20% 증가', { m: 'mageC', t: 'ally', who: 'all', bf: { atk: 20, cri: 20 }, bt: 10 }, '#ffb0f0', 'halo stars rise', 'constel'],
     ['은하 붕괴', 34, '은하가 적을 빨아들이다 무너진다', { m: 'ultC', t: 'zone', r: 3.8, x: 2.3, ct: 6, gap: .18, pull: 1, fl: .1 }, '#8a6aff', '!dark !galaxy ring:2 stars', 'galaxy']]],
  rogue: [
    [['이연참', 4, '그림자와 함께 두 번 깊게 벤다', { m: 'rogueM', t: 'near', x: 1.25, ct: 2, gap: .16 }, '#c08aff', 'slash:2', 'twinblade'],
     ['그림자 숨기', 26, '4초 동안 피해 절반, 6초 동안 치명타 30% 증가', { m: 'rogueB', t: 'ally', who: 'me', guard: 4, bf: { cri: 30 }, bt: 6 }, '#8a6ad0', 'smoke halo', 'mask'],
     ['암영 난무', 20, '그림자 분신들이 둘레의 적을 여섯 번 벤다', { m: 'rogueS', t: 'self', r: 3.2, x: .95, ct: 6, gap: .11 }, '#a06ae0', 'clone slash:1', 'shadows']],
    [['초승달 베기', 4, '달빛 칼날이 앞의 적을 가른다', { m: 'rogueM', t: 'line', w: 2.6, x: 2.2, fl: .06 }, '#cfe0ff', 'moon:2', 'moonblade'],
     ['흡혈의 칼날', 28, '깊게 베고 준 피해의 60%만큼 회복', { m: 'rogueD', t: 'near', x: 3.4, dr: .6 }, '#ff5a7a', 'slash:3 drain', 'fang'],
     ['월광참', 24, '보름달이 떠오르고 가장 강한 적을 벤다', { m: 'ultM', t: 'strong', x: 8.5, fl: .3 }, '#e8f0ff', '!dark !sun:moon slash:5 ring:3', 'moon']],
    [['칠연격', 4.5, '눈에 보이지 않는 칼질 일곱 번', { m: 'rogueM', t: 'near', x: .72, ct: 7, gap: .06 }, '#ff6a8a', 'slash:1 spark', 'seven'],
     ['사신의 낙인', 36, '모든 적이 8초 동안 받는 피해 20% 증가', { m: 'rogueB', t: 'all', x: 2, vul: 8, fl: .15 }, '#ff4a6a', 'drop:skull eye', 'skull'],
     ['종말의 밤', 30, '밤이 내려앉고 칼날이 모두를 세 번 가른다', { m: 'ultM', t: 'all', x: 3.6, ct: 3, gap: .2, fl: .1 }, '#ff3a5a', '!dark slash:3 clone ring:3', 'night']]],
  drag: [
    [['삼단 찌르기', 4, '창끝이 앞줄을 세 번 꿰뚫는다', { m: 'dragM', t: 'line', x: .85, ct: 3, gap: .14 }, '#bcd8ff', 'poke spark', 'tripoke'],
     ['돌격 태세', 32, '8초 동안 모두의 공격력 20% 증가', { m: 'dragC', t: 'ally', who: 'all', bf: { atk: 20 }, bt: 8 }, '#ffb85a', 'ring:3 rise', 'banner'],
     ['대지 꿰뚫기', 22, '거대한 창이 땅에 박혀 둘레를 1초 기절', { m: 'dragJ', t: 'zone', r: 2.8, x: 5, stun: 1, fl: .2 }, '#8fb8ff', 'drop:spear ring:3 spikes', 'bigspear']],
    [['비룡 돌진', 4, '비룡의 기운을 두르고 앞줄을 밀어낸다', { m: 'dragD', t: 'line', w: 2.4, x: 2.1, push: .5 }, '#5fe0a8', 'poke bird:wyv', 'dash'],
     ['용비늘 갑주', 34, '5초 동안 피해 절반, 체력 30%만큼 보호막', { m: 'dragC', t: 'ally', who: 'me', guard: 5, sh: .3, need: 'hurt' }, '#6fe0b8', 'dome spikes', 'scale'],
     ['비룡 강림', 26, '비룡이 내려와 전장을 휩쓴다', { m: 'dragC', t: 'all', x: 6.6, fl: .45 }, '#4fdcb0', '!dragon:dive ring:3 swirl:s', 'wyvern']],
    [['용염참', 4.5, '용의 불길을 휘감아 둘레를 태운다', { m: 'dragM', t: 'zone', r: 2.4, x: 2.7, burn: .25, bs: 3, fl: .05 }, '#ff7a3a', 'moon:1 fire ring:2', 'firespear'],
     ['용의 심장', 42, '모두 체력 20% 회복, 10초 동안 공격력 25% 증가', { m: 'dragC', t: 'ally', who: 'all', hp: .2, bf: { atk: 25 }, bt: 10, need: 'hurt' }, '#ff5a5a', 'col rise ring:3', 'dheart'],
     ['용왕의 분노', 34, '황금 용이 네 번 전장을 뒤흔든다', { m: 'ultM', t: 'all', x: 2.8, ct: 4, gap: .22, fl: .25 }, '#ffc93d', '!dark !dragon:king ring:4 fire', 'dragon']]],
  gun: [
    [['점사', 4, '가장 튼튼한 적에게 네 발을 몰아 쏜다', { m: 'gunM', t: 'strong', x: .95, ct: 4, gap: .1, fl: .05 }, '#ffd08a', 'bullet:1 spark', 'burst'],
     ['집중 조준', 28, '8초 동안 자신의 공격력 25%, 치명타 25% 증가', { m: 'gunC', t: 'ally', who: 'me', bf: { atk: 25, cri: 25 }, bt: 8 }, '#7fd8ff', 'halo rise ring:1', 'scope'],
     ['철갑탄', 22, '두꺼운 탄이 한 줄을 모조리 꿰뚫는다', { m: 'gunP', t: 'line', w: 3.2, x: 6.2, fl: .05 }, '#ffb05a', 'ray flashup spark', 'shell']],
    [['산탄 세례', 4, '넓게 퍼지는 탄이 적 다섯을 한꺼번에 맞힌다', { m: 'gunM', t: 'multi', ct: 5, x: 2, fl: .06 }, '#ffe08a', 'bullet:1.5 spark', 'spread'],
     ['연막탄', 32, '모든 적을 5초 동안 느리게 하고 받는 피해 20% 증가', { m: 'gunP', t: 'all', x: .8, slow: 5, vul: 5, fl: .15 }, '#c8c0d8', 'smoke ring:2', 'fogs'],
     ['포격 지원', 26, '포탄 일곱 발이 무작위로 쏟아진다', { m: 'gunJ', t: 'rand', x: 2.5, ct: 7, gap: .12, fl: .24 }, '#ff8a3a', 'orb:.4 fire ring:1', 'cannon']],
    [['천둥 연사', 4.5, '번개를 두른 탄 여섯 발이 적 사이를 튕긴다', { m: 'gunM', t: 'chain', x: 1.45, ct: 6, gap: .07, fl: .06 }, '#8fe8ff', 'bullet:2 spark ring:1', 'thunder'],
     ['무한 탄창', 40, '10초 동안 자신의 공격력 30%, 공격 속도 60% 증가', { m: 'gunC', t: 'ally', who: 'me', bf: { atk: 30, spd: 60 }, bt: 10 }, '#ffe95a', 'col halo stars', 'magazine'],
     ['종말의 포화', 32, '하늘을 가르는 포화가 모든 적을 네 번 친다', { m: 'gunJ', t: 'all', x: 3, ct: 4, gap: .18, fl: .12 }, '#ff6a3a', '!dark bullet:3 fire ring:4', 'barrage']]],
  chro: [
    [['초침 찌르기', 4, '날카로운 초침이 적 넷 사이를 옮겨 다닌다', { m: 'chroM', t: 'chain', x: .95, ct: 4, gap: .09, fl: .1, slow: 1 }, '#ffb8e0', 'orb:.2 spark', 'needle'],
     ['시간 가속', 30, '8초 동안 모두의 공격 속도 25% 증가, 동료들의 스킬 대기 3초 감소', { m: 'chroT', t: 'ally', who: 'all', bf: { spd: 25 }, bt: 8, rw: 3 }, '#8fe0ff', '!clock halo rise', 'haste'],
     ['시계탑의 종', 22, '거대한 종소리가 둘레를 1초 기절시킨다', { m: 'chroT', t: 'zone', r: 3, x: 5, stun: 1, fl: .3 }, '#ffcf5a', '!clock ring:3 cross', 'bell']],
    [['시간의 칼날', 4, '시간을 가르는 칼날이 앞줄을 벤다', { m: 'chroM', t: 'line', w: 3.6, x: 2, fl: .06, slow: 1 }, '#c8b0ff', 'moon:2 spark', 'timeblade'],
     ['역행', 38, '모두 체력 18% 회복, 동료들의 스킬 대기 4초 감소', { m: 'chroT', t: 'ally', who: 'all', hp: .18, rw: 4, need: 'hurt' }, '#ff9ad5', '!clock col rise', 'rewind'],
     ['시공 균열', 26, '갈라진 틈이 적을 빨아들여 다섯 번 찢는다', { m: 'chroT', t: 'zone', r: 3.4, x: 2, ct: 5, gap: .17, pull: 1, slow: 2, fl: .1 }, '#8a6aff', '!galaxy ring:2 slash:1', 'rift']],
    [['별 톱니', 4.5, '빛나는 톱니 다섯 개가 무작위로 떨어진다', { m: 'chroM', t: 'rand', x: 1.6, ct: 5, gap: .09, fl: .22 }, '#ffd86a', 'drop:sstar ring:1', 'gear'],
     ['시간 정지', 42, '모든 적의 시간을 3초 동안 멈춘다', { m: 'ultC', t: 'all', x: 2, stun: 3, fl: .2 }, '#a8d8ff', '!dark !clock ring:3', 'pause'],
     ['영원의 끝', 34, '시간의 끝이 모든 적을 세 번 지운다', { m: 'ultC', t: 'all', x: 3.6, ct: 3, gap: .24, slow: 4, fl: .12 }, '#ff8fd0', '!dark !clock moon:3 ring:4 stars', 'eternity']]]
};
/* 스킬 그림: 16칸, x y w h 색(0 본색 1 밝게 2 어둡게 3 흰색) */
const G = {
  claw: '2 2 2 3 1,3 4 2 4 0,4 7 2 5 0,7 2 2 3 1,8 4 2 5 0,9 8 2 5 0,12 2 2 3 1,12 5 2 5 0', shield: '3 2 10 6 0,4 8 8 3 0,6 11 4 3 0,7 4 2 7 3,5 6 6 2 3', slam: '5 1 6 5 0,6 6 4 2 0,7 2 2 5 3,1 11 14 2 2,3 9 2 2 1,11 9 2 2 1,7 13 2 2 1',
  crescent: '5 1 5 2 0,3 3 4 3 0,2 6 4 4 0,3 10 4 3 0,5 13 5 2 0,10 2 2 1 3,10 13 2 1 3,11 7 3 2 1', cross: '6 1 4 14 0,2 4 12 4 0,7 2 2 12 3,3 5 10 2 3', hammer: '3 2 10 5 0,4 3 8 1 3,2 3 1 3 1,13 3 1 3 1,7 7 2 8 2',
  triple: '1 2 9 2 3,9 4 2 2 0,3 6 9 2 3,11 8 2 2 0,5 10 9 2 3,13 12 2 2 0', castle: '2 2 3 3 0,7 2 3 3 0,12 2 2 3 0,2 5 12 9 0,6 9 4 5 2,4 7 2 2 3,10 7 2 2 3', gsword: '6 0 4 11 3,7 0 2 11 1,2 10 12 2 0,7 12 2 3 2,1 3 2 2 1,13 3 2 2 1',
  arrows: '1 2 8 1 1,9 1 3 3 0,3 6 8 1 1,11 5 3 3 0,1 10 8 1 1,9 9 3 3 0,4 13 6 1 2', target: '5 1 6 2 0,1 5 2 6 0,13 5 2 6 0,5 13 6 2 0,3 3 2 2 0,11 3 2 2 0,3 11 2 2 0,11 11 2 2 0,6 6 4 4 3', snipe: '0 7 11 2 3,11 4 3 8 0,14 6 2 4 1,4 3 1 10 2',
  windarrow: '2 7 9 2 3,10 5 3 6 0,13 7 2 2 1,2 3 7 1 0,9 2 2 1 0,2 12 8 1 0,10 13 2 1 0', feather: '10 1 3 4 0,7 3 5 5 0,5 6 5 5 0,3 9 4 4 1,2 13 2 2 2,8 5 2 2 3,6 8 2 2 3', spiral: '3 2 10 2 0,12 4 2 7 0,4 11 8 2 0,3 6 2 5 0,5 5 5 2 1,9 7 2 3 1,6 8 2 2 3',
  zigzag: '1 2 5 2 0,5 4 2 3 3,6 6 5 2 0,10 8 2 3 3,11 10 4 2 0,13 12 2 2 1', clock: '4 1 8 2 0,2 4 2 8 0,12 4 2 8 0,4 13 8 2 0,3 2 1 2 1,12 2 1 2 1,7 4 2 5 3,8 8 3 2 3', sunarrow: '5 5 6 6 0,6 6 4 4 3,7 1 2 3 1,7 12 2 3 1,1 7 3 2 1,12 7 3 2 1,3 3 2 2 2,11 3 2 2 2,3 11 2 2 2,11 11 2 2 2',
  orbs: '2 3 4 4 0,3 4 2 2 3,9 1 4 4 0,10 2 2 2 3,9 9 5 5 0,10 10 3 3 3,3 11 2 2 1', sprout: '7 7 2 8 2,2 3 5 4 0,9 1 5 5 0,4 5 4 2 1,8 4 3 2 1,4 14 8 1 2', star: '7 0 2 4 0,5 4 6 8 0,1 6 14 3 0,3 12 3 3 0,10 12 3 3 0,6 6 4 4 3',
  wave: '0 9 4 5 0,3 6 4 8 0,6 3 5 4 0,10 5 3 3 1,7 8 9 6 0,2 11 10 1 3,11 9 3 1 3', heart: '2 3 5 4 0,9 3 5 4 0,2 6 12 3 0,4 9 8 2 0,6 11 4 2 0,7 13 2 1 0,4 4 2 2 3', pillars: '2 0 3 13 0,7 0 3 15 0,12 0 2 13 0,3 0 1 13 3,8 0 1 15 3,1 13 5 1 1,11 13 4 1 1',
  starfall: '2 2 3 3 0,3 1 1 5 3,8 4 3 3 0,9 3 1 5 3,4 9 3 3 0,5 8 1 5 3,11 10 3 3 0,12 9 1 5 3', wing: '1 2 12 2 0,3 4 11 2 0,5 6 9 2 1,7 8 7 2 0,9 10 5 2 1,11 12 3 2 0', judge: '7 0 2 15 3,1 3 14 2 0,1 5 1 4 1,4 5 1 4 1,0 9 6 2 0,11 5 1 4 1,14 5 1 4 1,10 9 6 2 0',
  fireballs: '2 8 6 6 0,3 10 3 3 1,8 2 6 6 0,9 4 3 3 1,10 5 2 2 3,4 11 2 2 3,3 6 2 2 0,9 0 2 2 0', atom: '6 6 4 4 3,1 7 4 2 0,11 7 4 2 0,3 3 3 2 0,10 11 3 2 0,10 3 3 2 1,3 11 3 2 1,7 1 2 3 0', crystal: '6 1 4 13 0,7 2 1 11 3,2 6 3 8 0,3 7 1 6 3,11 5 3 9 0,12 6 1 7 3,1 14 14 1 2',
  beam: '0 5 13 6 0,0 7 15 2 3,2 3 6 1 1,4 12 7 1 1,13 6 2 4 1', hourglass: '3 1 10 2 0,3 13 10 2 0,4 3 8 3 1,6 6 4 2 3,7 8 2 2 3,5 10 6 3 1', bird: '6 5 4 6 0,1 2 5 3 0,2 5 4 2 1,10 2 5 3 0,10 5 4 2 1,7 2 3 3 0,8 3 1 1 3,6 11 1 4 1,9 11 1 4 1,7 11 2 3 0',
  comet: '8 8 6 6 0,9 9 3 3 3,6 6 2 2 1,4 4 2 2 1,2 2 2 2 1,7 3 2 2 0,3 7 2 2 0', constel: '2 2 2 2 3,7 5 2 2 3,12 2 2 2 3,4 11 2 2 3,11 11 2 2 3,4 3 3 1 0,9 4 3 1 0,6 7 1 4 0,9 7 2 4 0', galaxy: '6 6 4 4 3,3 4 7 2 0,10 5 3 3 0,12 8 2 4 0,3 8 2 4 0,5 11 7 2 0,1 2 1 1 1,13 1 2 2 1,1 13 2 2 1',
  twinblade: '2 1 2 8 3,1 9 4 1 0,2 10 2 3 2,11 3 2 8 3,10 11 4 1 0,11 12 2 3 2,6 5 3 1 1,6 8 3 1 1', mask: '2 3 12 7 0,3 10 10 2 0,6 12 4 2 0,4 6 3 2 3,9 6 3 2 3,2 1 3 2 2,11 1 3 2 2', shadows: '1 4 4 9 2,6 2 4 12 0,11 4 4 9 2,7 5 1 1 3,9 5 1 1 3',
  moonblade: '6 0 6 2 0,4 2 4 2 0,3 4 3 6 0,4 10 4 2 0,6 12 6 2 0,8 5 7 1 3,8 7 6 1 3,8 9 7 1 3', fang: '2 2 12 3 0,3 5 3 6 3,10 5 3 6 3,4 11 1 2 3,11 11 1 2 3,7 8 2 3 1,7 12 2 2 1', moon: '5 1 6 2 0,3 3 10 3 0,2 5 12 6 0,3 11 10 2 0,5 13 6 2 0,5 5 2 2 2,9 8 3 3 2,0 7 16 1 3',
  seven: '1 1 6 1 3,3 3 8 1 0,1 5 9 1 3,5 7 9 1 0,2 9 10 1 3,6 11 8 1 0,8 13 7 1 3', skull: '3 2 10 7 0,5 9 6 4 0,4 5 3 3 2,9 5 3 3 2,6 11 1 2 2,9 11 1 2 2,7 8 2 1 2', night: '1 1 14 9 2,10 2 3 4 3,9 2 2 2 2,3 3 1 1 3,6 5 1 1 3,2 11 12 1 0,4 13 8 1 0,3 8 1 1 1',
  tripoke: '1 3 9 1 2,10 2 4 3 3,1 7 11 1 2,12 6 4 3 3,1 11 9 1 2,10 10 4 3 3', banner: '3 1 2 14 2,5 2 9 3 0,5 5 7 2 0,5 7 9 2 0,7 3 3 3 3', bigspear: '6 0 4 5 3,5 3 6 2 3,7 5 2 7 2,1 12 14 2 0,3 9 2 3 1,11 9 2 3 1',
  dash: '0 4 6 1 1,0 8 8 1 1,0 12 5 1 1,7 3 4 3 0,9 5 5 5 0,7 9 4 4 0,13 7 2 2 3', scale: '2 2 5 4 0,8 2 5 4 1,5 6 5 4 0,10 6 4 4 1,2 10 5 4 1,8 10 5 4 0,3 3 1 1 3,6 7 1 1 3,9 11 1 1 3',
  scope: '1 6 9 4 0,10 5 4 6 0,11 6 2 4 3,0 7 1 2 2,4 4 3 2 1,4 10 1 4 2,7 10 1 4 2,3 13 6 1 2', burst: '1 3 4 2 0,6 3 3 2 1,10 3 2 2 3,1 7 6 2 0,8 7 3 2 1,12 7 2 2 3,1 11 5 2 0,7 11 3 2 1,11 11 2 2 3', shell: '1 5 7 6 2,8 5 3 6 0,11 6 2 4 1,13 7 2 2 3,2 6 5 1 1', spread: '1 6 3 4 2,5 7 3 2 0,8 5 2 2 0,8 9 2 2 0,11 2 3 2 3,12 7 3 2 3,11 12 3 2 3', fogs: '2 7 5 5 0,6 4 5 7 1,10 6 5 6 0,4 12 9 2 2,7 6 2 2 3', cannon: '1 6 9 5 0,10 5 3 7 1,13 7 2 3 3,3 11 4 4 2,4 12 2 2 3,2 4 4 2 2',
  thunder: '8 0 4 3 0,6 3 4 3 0,4 6 8 2 3,8 8 3 3 0,6 11 3 2 0,5 13 2 2 1,1 3 2 2 1,13 10 2 2 1', magazine: '3 2 10 12 2,4 3 3 2 0,8 3 4 2 1,4 6 3 2 0,8 6 4 2 1,4 9 3 2 0,8 9 4 2 1,4 12 8 1 3', barrage: '7 0 2 5 3,2 2 2 5 1,12 2 2 5 1,4 8 8 5 0,2 10 12 4 0,6 9 4 3 3,1 14 14 1 2',
  needle: '7 0 2 11 0,8 0 1 11 3,6 11 4 2 1,7 13 2 2 2,3 4 2 1 1,11 6 2 1 1', haste: '1 3 5 2 1,3 7 5 2 1,1 11 5 2 1,8 3 6 2 0,8 11 6 2 0,12 5 3 6 0,10 6 1 3 3', bell: '7 1 2 2 1,5 3 6 3 0,4 6 8 5 0,3 11 10 2 0,7 13 2 2 3,6 5 1 5 1', timeblade: '9 0 4 3 0,7 3 4 3 0,5 6 4 3 0,3 9 4 3 1,2 12 2 2 2,8 2 2 5 3,11 9 4 1 1', rewind: '1 7 6 2 0,3 5 2 6 0,5 3 2 10 0,8 7 6 2 1,10 5 2 6 1,12 3 2 10 1',
  rift: '8 0 3 4 0,6 4 3 4 3,8 8 3 3 0,5 11 3 4 0,2 3 2 2 1,12 6 2 2 1,3 9 2 2 1', gear: '6 1 4 14 0,1 6 14 4 0,3 3 10 10 0,5 5 6 6 1,7 7 2 2 2', pause: '3 2 10 2 0,2 4 12 8 0,3 12 10 2 0,5 5 2 6 3,9 5 2 6 3', eternity: '1 5 5 2 0,1 7 2 3 0,1 10 5 2 0,5 7 3 3 3,8 6 3 3 3,10 4 5 2 0,13 6 2 4 0,10 10 5 2 0', wyvern: '6 4 4 4 0,8 2 5 3 0,11 3 1 1 3,0 3 6 2 1,1 5 5 2 0,10 6 6 2 1,11 8 3 2 0,6 8 3 4 0,4 11 3 3 0',
  firespear: '1 13 2 2 2,3 11 2 2 2,5 9 2 2 2,7 6 3 3 3,9 3 4 4 0,12 1 3 3 1,6 2 2 3 0,11 9 3 2 0', dheart: '2 4 4 5 0,10 4 4 5 0,4 3 8 8 0,6 11 4 3 0,6 5 4 4 1,7 6 2 2 3,1 1 2 3 2,13 1 2 3 2', dragon: '3 4 9 5 0,11 6 4 3 0,4 1 2 3 1,8 1 2 3 1,9 5 2 2 3,5 9 8 2 2,3 11 9 3 0,13 9 1 2 3'
};
const LV = [[15, 17, 20], [30, 33, 37], [50, 54, 59], [80, 84, 90]];
/* 스킬 하나를 표에 올린다. cl 은 갈래(classes.js), 기본 갈래는 0 */
const put = (r, i, j, [n, cd, d, o, c, v, ic], cl) => {
  const id = r[0] + (i + 1) + 'abc'[j] + (cl || ''), k = { id, n, lv: LV[i][j], cd, d, ...o, fx: 'job', c, v, job: r, jt: i + 1, cl, main: j === 0 ? 1 : 0, kind: ['주력기', '특수', '강한 스킬'][j] };
  if (!G[ic]) throw new Error('그림 없음 ' + ic); SK.SKILL[id] = k; SK.SLIST[r].push(k); SK.SICON[id] = G[ic];
};
for (const r in T) T[r].forEach((tr, i) => tr.forEach((s, j) => put(r, i, j, s, 0)));
for (const id in SK.SKILL) { const k = SK.SKILL[id]; if (k.jt === undefined) k.jt = k.lv < CUT[1] ? 0 : k.lv < CUT[2] ? 1 : 2 } // 높은 레벨의 기본 스킬도 그 차수로 전직해야 배운다
for (const r in SK.SLIST) SK.SLIST[r].sort((a, b) => a.jt - b.jt || a.lv - b.lv);

/* 시련: 혼자 세 라운드. 문지기는 차수마다 다르다. mon 은 THEMES 와 같은 모양 */
const TRIAL = [null,
  { n: '첫째 층', land: '돌의 방', mon: [['탑의 돌병정', 'golem', '#8f95a8'], ['등불 유령', 'ghost', '#ffc86a']], boss: ['시련의 문지기', 'golem', '#7f8aa8'] },
  { n: '가운데 층', land: '거울의 방', mon: [['거울 병정', 'golem', '#9fc8e8'], ['거울 유령', 'ghost', '#d8ecff']], boss: ['거울의 기사', 'golem', '#8fb4e0'] },
  { n: '꼭대기 층', land: '별의 방', mon: [['별 지킴이', 'golem', '#8a6ad8'], ['별 유령', 'ghost', '#ffd0f8']], boss: ['별의 심판자', 'golem', '#6a4ac0'] },
  { n: '하늘 위 층', land: '황금의 방', mon: [['황금 근위병', 'golem', '#e8c04a'], ['빛의 유령', 'ghost', '#fff0b0']], boss: ['탑의 주인', 'golem', '#d8a83a'] }];
const AURA = { tank: '#ffe28a', bow: '#ffb83a', heal: '#ffc8e8', mage: '#b8a0ff', rogue: '#ff4a6a', drag: '#ff9a3a', gun: '#ffd84a', chro: '#ff9ad5' };
const api = { SWAP, AURA, CUT, BONUS, NAME, TRIAL, put };
if (typeof module !== 'undefined') module.exports = api; else g.Jobs = api;
})(typeof window === 'undefined' ? globalThis : window);

/* 블록 스쿼드: 전직 갈래. 직업마다 셋 중 하나를 고른다. 0은 jobs.js 의 기본 갈래, 1과 2는 여기서 더한다.
   n 차수별 이름, d 한 줄 소개, b 기본 공격 설명, c 대표 색, ps 갈래 고유 능력(passive 와 같은 이름)
   A 기본 공격: m 동작, as 동작 빠르기, cd 간격 배수, x 피해 배수, n·gap 연달아 치는 수와 사이, k 날아가는 것, fl 날아가는 시간, range 사거리
     sp [범위, 비율] 둘레 피해, ch [수, 비율] 옮겨 가기, prc 관통 비율, slo·stn 둔화·기절 확률, brn 지속 피해, ls 흡혈(%), hb 다친 아군 회복, hl 이 비율 아래로 다치면 치료, ha 치료가 퍼지는 비율, v 효과
   T 스킬: jobs.js 와 같은 순서 [이름, 대기, 설명, 규칙, 색, 효과, 그림] */
(function (g) {
'use strict';
const nd = typeof module !== 'undefined', SK = nd ? require('./skills.js') : g.Skills, J = nd ? require('./jobs.js') : g.Jobs;
const me = (m, bf, bt, x) => ({ m, t: 'ally', who: 'me', bf, bt, ...x }), all = (m, bf, bt, x) => ({ m, t: 'ally', who: 'all', bf, bt, ...x });
const BASE = {
  tank: ['막고 버티는 수비형', '앞의 적 하나를 벤다'], bow: ['바람처럼 쏘는 치명타형', '화살 한 대를 빠르게 쏜다'], heal: ['치료에 집중하는 회복형', '빛을 쏘고, 다친 아군이 있으면 치료한다'], mage: ['불, 얼음, 별을 고루 쓰는 광역형', '마력 구슬이 터져 둘레까지 친다'],
  rogue: ['그림자에서 찌르는 치명타형', '두 단검으로 앞의 적을 벤다'], drag: ['동료를 이끄는 돌격형', '창으로 앞줄을 함께 꿰뚫는다'], gun: ['한 발이 묵직한 저격과 포격', '총알이 뒤에 선 적까지 꿰뚫는다'], chro: ['시간을 다루는 가속형', '시곗바늘이 적을 자주 느리게 한다']
};
const T = {
  tank: [{ n: ['광전사', '분노전사', '전쟁의 화신'], d: '방패보다 힘. 때리면서 회복하는 공격형', b: '크게 휘둘러 둘레까지 베고 피해의 일부를 회복한다', c: '#ff5a3a', ps: { atk: 20, def: -15 },
    A: { m: 'tankX', x: 1.35, cd: 1.05, sp: [2.2, .6], ls: 5, v: 'slash:1' }, T: [
      [['분노의 난타', 4, '앞의 적을 빠르게 네 번 찍는다', { m: 'tankM', t: 'near', x: .95, ct: 4, gap: .12 }, '#ff7a4a', 'slash:1 spark', 'seven'],
       ['피의 함성', 28, '8초 동안 자신의 공격력 40%, 공격 속도 25% 증가', me('tankCry', { atk: 40, spd: 25 }, 8), '#ff4a3a', 'ring:3 rise', 'banner'],
       ['회오리 칼날', 22, '빙글 돌며 둘레를 다섯 번 벤다', { m: 'tankSpin', t: 'self', r: 3.4, x: 1.25, ct: 5, gap: .14 }, '#ff9a5a', 'slash:1 !swirl:l', 'spiral']],
      [['피바람 가르기', 4, '핏빛 칼날이 앞줄을 가르고 준 피해의 15%만큼 회복', { m: 'tankM', t: 'line', w: 2.6, x: 2.6, dr: .15, fl: .06 }, '#ff4a5a', 'moon:2 spark', 'moonblade'],
       ['불타는 투혼', 34, '체력 25%를 회복하고 10초 동안 공격력 35% 증가', me('tankCry', { atk: 35 }, 10, { hp: .25, need: 'hurt' }), '#ff8a2a', 'fire rise', 'dheart'],
       ['대지 분쇄', 26, '땅을 부수어 둘레를 1초 기절', { m: 'ultM', t: 'zone', r: 3.2, x: 8.2, stun: 1, fl: .3 }, '#ff8a3a', 'spikes:big ring:4 fire', 'bigspear']],
      [['멸절 연격', 4.5, '모든 적을 네 번 난도질한다', { m: 'tankM', t: 'all', x: .9, ct: 4, gap: .1 }, '#ff5a4a', 'slash:1 spark', 'twinblade'],
       ['불사의 분노', 42, '6초 동안 피해 절반, 공격력 50% 증가', me('tankCry', { atk: 50 }, 6, { guard: 6 }), '#ff2a3a', 'dome fire', 'skull'],
       ['전쟁의 심판', 32, '불타는 대검이 전장을 세 번 내리친다', { m: 'ultM', t: 'all', x: 3.9, ct: 3, gap: .22, fl: .3 }, '#ff6a2a', '!dark !drop:gsword fire slash:3 ring:3', 'barrage']]] },
  { n: ['바위기사', '대지기사', '산의 군주'], d: '적을 묶고 동료를 지키는 방해형', b: '땅을 내리쳐 둘레까지 치고 가끔 기절시킨다', c: '#d8a860', ps: { hp: 12 },
    A: { m: 'tankT', x: 1, cd: 1.2, sp: [2.2, .7], stn: [15, .6], v: 'spikes' }, T: [
      [['바위 치기', 4, '땅을 내리쳐 둘레를 치고 2초 느리게 한다', { m: 'tankM', t: 'zone', r: 2.3, x: 2, slow: 2, fl: .05 }, '#d8b070', 'spikes ring:1', 'crystal'],
       ['돌 갑옷', 26, '모두에게 최대 체력 15% 보호막, 8초 동안 방어력 20% 증가', all('tankCry', { def: 20 }, 8, { sh: .15 }), '#c8b890', 'dome spikes', 'scale'],
       ['지진', 22, '땅이 세 번 흔들리며 모든 적을 느리게 한다', { m: 'ultM', t: 'all', x: 1.3, ct: 3, gap: .2, slow: 3, fl: .1 }, '#c89050', 'spikes ring:4', 'wave']],
      [['모래 돌풍', 4, '모래바람이 앞줄을 휩쓸고 밀어낸다', { m: 'tankM', t: 'line', w: 3.6, x: 2, push: .4, fl: .05 }, '#e8c880', 'wave spark', 'beam'],
       ['거인의 부름', 34, '모든 적을 끌어당기고 5초 동안 피해 절반', { m: 'tankCry', t: 'all', x: 1, tr: 5, guard: 5 }, '#ffc070', 'ring:4 rise', 'judge'],
       ['산사태', 26, '바위 여섯 개가 쏟아지고 맞은 적은 0.5초 기절', { m: 'tankCry', t: 'rand', x: 1.8, ct: 6, gap: .12, fl: .24, stun: .5 }, '#b08a5a', 'drop:rock ring:1', 'comet']],
      [['대지의 맥박', 4.5, '땅이 솟구쳐 모든 적을 두 번 친다', { m: 'tankM', t: 'all', x: 1.45, ct: 2, gap: .2, slow: 1, fl: .05 }, '#ffb85a', 'spikes ring:2', 'pillars'],
       ['산의 수호', 42, '모두에게 최대 체력 25% 보호막, 6초 동안 매초 회복', all('tankCry', { hot: 1.5 }, 6, { sh: .25, need: 'hurt' }), '#a8d880', 'col dome leaf', 'atom'],
       ['천지 붕괴', 32, '산이 무너지며 모든 적을 1.5초 기절', { m: 'ultM', t: 'all', x: 9, stun: 1.5, fl: .4 }, '#e8a050', '!dark spikes:big ring:4 col', 'galaxy']]] }],
  bow: [{ n: ['덫사냥꾼', '맹독사냥꾼', '숲의 지배자'], d: '독으로 녹이는 지속 피해형', b: '독 묻은 화살로 적을 3초 동안 중독시킨다', c: '#9ae04a', ps: { atk: 20 },
    A: { x: .8, k: 'arrow', brn: .2, fl: .16, v: 'poison' }, T: [
      [['독침 연사', 4, '독 화살 세 대가 적을 5초 동안 중독시킨다', { m: 'bowM', t: 'multi', ct: 3, x: 1, burn: .32, bs: 5, fl: .16 }, '#a8e85a', 'arrow:1 poison', 'claw'],
       ['가시 덫', 28, '덫이 터져 둘레를 2초 묶고 4초 동안 중독', { m: 'bowB', t: 'zone', r: 2.8, x: 1.5, stun: 2, burn: .3, bs: 4 }, '#7ac84a', 'vine ring:2', 'scale'],
       ['맹독 폭발', 22, '독 주머니가 터져 넓게 퍼진다', { m: 'bowP', t: 'zone', r: 3, x: 3.2, burn: .55, bs: 5, fl: .3 }, '#b85aff', 'poison:big ring:3 spark', 'atom']],
      [['독안개 화살', 4, '독안개가 모든 적을 4초 동안 감싼다', { m: 'bowM', t: 'all', x: .85, burn: .4, bs: 4, fl: .16 }, '#8fd84a', 'arrow:1 poison', 'fogs'],
       ['사냥 개시', 34, '모든 적이 8초 동안 받는 피해 20% 증가', { m: 'bowB', t: 'all', x: .8, vul: 8, slow: 3 }, '#ffb04a', 'eye ring:2', 'fang'],
       ['덩굴 감옥', 26, '덩굴이 모두를 세 번 조이며 묶어 둔다', { m: 'bowS', t: 'all', x: 1.6, ct: 3, gap: .3, stun: 1, fl: .1 }, '#5ab84a', 'vine leaf', 'sprout']],
      [['맹독 소나기', 4.5, '독 화살이 두 번 쏟아져 모든 적을 중독시킨다', { m: 'bowM', t: 'all', x: .8, ct: 2, gap: .18, burn: .48, bs: 4, fl: .14 }, '#b8f05a', 'arrow:1.2 poison', 'starfall'],
       ['숲의 숨결', 40, '10초 동안 모두의 공격력 20% 증가, 매초 회복', all('bowB', { atk: 20, hot: 1 }, 10), '#8fe07a', 'leaf rise', 'wing'],
       ['세계수의 뿌리', 32, '거대한 뿌리가 솟아 모든 적을 꿰뚫고 중독시킨다', { m: 'ultC', t: 'all', x: 6.6, burn: .8, bs: 5, stun: 1, fl: .35 }, '#6ad05a', '!dark vine spikes:big poison:big ring:4', 'dragon']]] },
  { n: ['서리사수', '빙궁', '겨울의 눈'], d: '얼려서 늦추는 광역형', b: '얼음 화살이 터져 둘레까지 치고 자주 느리게 한다', c: '#8fe0ff', ps: { atk: 12 },
    A: { x: .85, cd: 1.1, k: 'arrow', sp: [1.8, .5], slo: 35, fl: .16, v: 'ice' }, T: [
      [['얼음 화살비', 4, '얼음 화살로 적 다섯까지 치고 느리게 한다', { m: 'bowM', t: 'multi', ct: 5, x: 1.3, slow: 1, fl: .16 }, '#a8ecff', 'arrow:1 ice', 'crystal'],
       ['빙결', 28, '모든 적을 1.5초 얼리고 5초 느리게 한다', { m: 'bowB', t: 'all', x: .8, stun: 1.5, slow: 5, fl: .1 }, '#c8f4ff', 'snow ice', 'pause'],
       ['고드름 낙하', 22, '고드름 여덟 개가 무작위로 떨어진다', { m: 'bowR', t: 'rand', x: 1.4, ct: 8, gap: .08, fl: .24 }, '#7fd0ff', 'drop:ice ring:1', 'pillars']],
      [['빙하 관통', 4, '얼음 화살이 앞줄을 꿰뚫고 2초 느리게 한다', { m: 'bowM', t: 'line', w: 3.2, x: 2.1, slow: 2, fl: .05 }, '#8fdcff', 'ray ice', 'beam'],
       ['겨울의 가호', 34, '모두에게 최대 체력 18% 보호막, 8초 동안 공격력 12% 증가', all('bowB', { atk: 12 }, 8, { sh: .18 }), '#d8f4ff', 'dome snow', 'shield'],
       ['칼바람', 26, '눈보라가 모든 적을 다섯 번 할퀸다', { m: 'bowR', t: 'all', x: 1.35, ct: 5, gap: .18, slow: 3, fl: .1 }, '#b0e0ff', 'snow ring:2 swirl:s', 'bird']],
      [['별서리 연사', 4.5, '서리 화살 일곱 대가 적 사이를 튕겨 다닌다', { m: 'bowM', t: 'chain', x: 1.05, ct: 7, gap: .07, slow: 1, fl: .12 }, '#bfe8ff', 'arrow:1.3 ice', 'constel'],
       ['절대 영도', 40, '모든 적을 3초 동안 얼린다', { m: 'bowB', t: 'all', x: 1.8, stun: 3, fl: .25 }, '#e8fbff', '!dark snow ice ring:3', 'hourglass'],
       ['겨울의 끝', 32, '얼음 산이 솟아 모든 적을 세 번 친다', { m: 'ultC', t: 'all', x: 3.4, ct: 3, gap: .2, slow: 4, fl: .3 }, '#8fd0ff', '!dark spikes:big ice ring:4 snow', 'bigspear']]] }],
  heal: [{ n: ['전투사제', '심문관', '심판자'], d: '때려서 치료하는 공격형', b: '빛을 쏠 때마다 가장 다친 아군을 회복시킨다', c: '#ffc83a',
    A: { x: 1.9, cd: .85, k: 'holy', hb: .8, hl: .5, fl: .22, v: 'cross' }, T: [
      [['심판의 빛', 4, '빛줄기 두 개가 적을 치고 다친 아군을 회복시킨다', { m: 'healM', t: 'multi', ct: 2, x: 2.3, hb: .7, fl: .2 }, '#ffe05a', 'orb:.3 cross', 'cross'],
       ['신념의 불꽃', 28, '8초 동안 모두의 공격력 18% 증가', all('healS', { atk: 18 }, 8), '#ffa03a', 'fire rise', 'sunarrow'],
       ['정의의 망치', 22, '망치가 둘레를 1초 기절시키고 다친 아군을 회복시킨다', { m: 'healP', t: 'zone', r: 2.8, x: 6, stun: 1, hb: 1, fl: .4 }, '#ffd23a', 'drop:hammer ring:3', 'hammer']],
      [['단죄의 사슬', 4, '빛의 사슬이 적 넷을 옮겨 다니며 아군을 회복시킨다', { m: 'healM', t: 'chain', x: 1.5, ct: 4, gap: .1, hb: .4, fl: .02 }, '#fff08a', 'bolt spark', 'zigzag'],
       ['성전', 34, '10초 동안 모두의 공격력과 공격 속도 15% 증가, 보호막 10%', all('healS', { atk: 15, spd: 15 }, 10, { sh: .1 }), '#ffcf5a', 'wings rise', 'banner'],
       ['천벌', 26, '하늘의 벼락이 모든 적을 치고 다친 아군을 회복시킨다', { m: 'healS', t: 'all', x: 5.6, hb: .8, fl: .15 }, '#fff6b0', 'zap col ring:2', 'thunder']],
      [['백색 섬광', 4.5, '눈부신 빛이 앞줄을 두 번 태우고 아군을 회복시킨다', { m: 'healM', t: 'line', w: 4, x: 1.7, ct: 2, gap: .16, hb: .4 }, '#ffffff', 'ray spark', 'beam'],
       ['구원의 서약', 40, '모두 체력 25% 회복, 10초 동안 공격력 25% 증가', all('ultC', { atk: 25 }, 10, { hp: .25, need: 'hurt' }), '#ffe08a', 'col halo rise', 'dheart'],
       ['최후의 재판', 34, '빛의 대검이 모든 적을 세 번 내리친다', { m: 'ultC', t: 'all', x: 3.6, ct: 3, gap: .22, hb: .5, fl: .35 }, '#ffd84a', '!dark !drop:gsword cross ring:3', 'gsword']]] },
  { n: ['드루이드', '숲의 현자', '세계수의 사도'], d: '오래가는 재생과 보호형', b: '치료가 모두에게 퍼지고, 씨앗이 적을 가끔 느리게 한다', c: '#7ad86a',
    A: { x: 1.1, k: 'orb', slo: 20, ha: .35, fl: .24, v: 'leaf' }, T: [
      [['나뭇잎 칼날', 4, '나뭇잎이 적 넷까지 벤다', { m: 'healM', t: 'multi', ct: 4, x: 1.15, fl: .2, need: 'calm' }, '#9ae87a', 'orb:.2 leaf', 'feather'],
       ['새싹의 노래', 24, '10초 동안 모두가 매초 회복', all('healS', { hot: 2.2 }, 10, { need: 'hurt' }), '#8dffb0', 'leaf rise', 'atom'],
       ['가시덤불', 22, '가시덤불이 둘레를 네 번 찌르고 3초 느리게 한다', { m: 'healP', t: 'zone', r: 3, x: 1.3, ct: 4, gap: .2, slow: 3 }, '#5ac05a', 'vine ring:2', 'scale']],
      [['꽃가루 폭풍', 4.5, '꽃가루가 모든 적을 덮쳐 느리게 한다', { m: 'healM', t: 'all', x: 1.4, slow: 1.5, fl: .1, need: 'calm' }, '#ffc8e0', 'swirl:s leaf', 'spiral'],
       ['나무껍질 갑옷', 34, '모두에게 최대 체력 20% 보호막, 10초 동안 방어력 30% 증가', all('healS', { def: 30 }, 10, { sh: .2 }), '#b8905a', 'dome leaf', 'shield'],
       ['숲의 분노', 26, '숲의 정령이 모든 적을 덮쳐 3초 느리게 한다', { m: 'healS', t: 'all', x: 5, slow: 3, fl: .4 }, '#5fd08a', '!bird:wyv vine leaf', 'bird']],
      [['생명의 파도', 4.5, '초록 물결이 모든 적을 치고 다친 아군을 회복시킨다', { m: 'healM', t: 'all', x: 1.5, hb: .4, fl: .1 }, '#7af0a0', '!wave leaf', 'windarrow'],
       ['세계수의 품', 40, '모두 체력 20% 회복, 10초 동안 매초 회복, 공격 속도 15% 증가', all('ultC', { hot: 1.6, spd: 15 }, 10, { hp: .2, need: 'hurt' }), '#a8ffb8', 'col leaf rise', 'castle'],
       ['대자연의 심판', 34, '뿌리가 모든 적을 다섯 번 조이며 묶어 둔다', { m: 'ultC', t: 'all', x: 1.8, ct: 5, gap: .2, stun: .6, fl: .1 }, '#4fc06a', '!dark vine leaf ring:4', 'dragon']]] }],
  mage: [{ n: ['빙뢰술사', '폭풍술사', '천둥의 군주'], d: '번개와 얼음. 옮겨 가며 치고 얼린다', b: '번개가 적 셋을 옮겨 가며 친다', c: '#6ac8ff',
    A: { x: .95, k: 'bolt', ch: [2, .65], slo: 15, fl: .04, v: 'spark' }, T: [
      [['연쇄 전격', 4, '번개가 적 다섯 번을 옮겨 가며 친다', { m: 'mageM', t: 'chain', x: 1.15, ct: 5, gap: .07, fl: .02 }, '#9ae0ff', 'bolt spark', 'zigzag'],
       ['얼음 감옥', 30, '모든 적을 2초 동안 얼린다', { m: 'mageC', t: 'all', x: 1, stun: 2, fl: .1 }, '#c8f0ff', 'ice snow', 'pause'],
       ['서리 벼락', 22, '벼락이 둘레를 세 번 치고 3초 느리게 한다', { m: 'mageS', t: 'zone', r: 3, x: 1.95, ct: 3, gap: .16, slow: 3, fl: .05 }, '#7ab8ff', 'zap ice ring:2', 'thunder']],
      [['얼음 창 연발', 4, '얼음 창이 적 넷까지 꿰뚫는다', { m: 'mageM', t: 'multi', ct: 4, x: 1.8, slow: 1, fl: .2 }, '#a8ecff', 'orb:.24 ice', 'tripoke'],
       ['전류 폭주', 34, '10초 동안 공격력 25%, 공격 속도 40% 증가', me('mageC', { atk: 25, spd: 40 }, 10), '#ffe95a', 'zap halo', 'haste'],
       ['폭풍 소환', 26, '벼락 열 줄기가 무작위로 내리친다', { m: 'mageS', t: 'rand', x: 2, ct: 10, gap: .09, fl: .03 }, '#8fb0ff', 'zap ring:1', 'pillars']],
      [['뇌전 폭풍', 4.5, '번개가 모든 적을 두 번 휩쓴다', { m: 'mageM', t: 'all', x: 1.4, ct: 2, gap: .14, fl: .03 }, '#8fe8ff', 'bolt spark', 'wave'],
       ['빙하기', 40, '모든 적을 2.5초 얼리고 6초 동안 받는 피해 20% 증가', { m: 'mageC', t: 'all', x: 2, stun: 2.5, vul: 6, fl: .2 }, '#e0f8ff', '!dark snow ice ring:4', 'crescent'],
       ['천둥신의 창', 34, '하늘을 찢는 벼락이 모든 적을 꿰뚫는다', { m: 'ultC', t: 'all', x: 11, stun: .5, fl: .3 }, '#ffe95a', '!dark zap col:big ring:4 spikes:big', 'bigspear']]] },
  { n: ['화독술사', '역병술사', '지옥불의 군주'], d: '불과 독. 오래 태우는 지속 피해형', b: '불덩이가 터져 둘레를 치고 적을 3초 동안 태운다', c: '#ff6a2a',
    A: { x: .9, k: 'orb', sp: [1.8, .5], brn: .24, fl: .26, v: 'fire' }, T: [
      [['독불 구슬', 4, '구슬이 터져 둘레를 치고 4초 동안 태운다', { m: 'mageM', t: 'zone', r: 2.2, x: 1.3, burn: .4, bs: 4, fl: .24 }, '#ff8a3a', 'orb:.3 fire poison', 'fang'],
       ['부식의 안개', 30, '모든 적이 7초 동안 받는 피해 20% 증가, 5초 동안 중독', { m: 'mageC', t: 'all', x: .6, vul: 7, burn: .3, bs: 5 }, '#a8d84a', 'smoke poison', 'fogs'],
       ['화염 기둥', 22, '불기둥이 둘레를 세 번 태운다', { m: 'mageS', t: 'zone', r: 3, x: 1.7, ct: 3, gap: .2, burn: .5, bs: 4, fl: .1 }, '#ff6a2a', 'fire col ring:2', 'firespear']],
      [['맹독 폭탄', 4, '독 폭탄을 적 넷까지 던져 4초 동안 중독시킨다', { m: 'mageM', t: 'multi', ct: 4, x: 1.2, burn: .45, bs: 4, fl: .24 }, '#9ad83a', 'orb:.3 poison', 'skull'],
       ['불길의 계약', 34, '10초 동안 자신의 공격력 45% 증가', me('mageC', { atk: 45 }, 10), '#ff5a3a', 'fire halo', 'dheart'],
       ['역병', 26, '역병이 모든 적에게 번져 6초 동안 녹인다', { m: 'mageS', t: 'all', x: 2.8, burn: .8, bs: 6, fl: .2 }, '#8ac83a', 'poison:big smoke ring:3', 'mask']],
      [['지옥불 세례', 4.5, '불비가 모든 적을 두 번 덮쳐 태운다', { m: 'mageM', t: 'all', x: 1, ct: 2, gap: .2, burn: .5, bs: 4, fl: .22 }, '#ff7a2a', 'orb:.2 fire', 'cannon'],
       ['영혼 연소', 40, '모든 적이 8초 동안 받는 피해 20% 증가, 6초 동안 탄다', { m: 'mageC', t: 'all', x: 2.2, vul: 8, burn: .65, bs: 6, fl: .1 }, '#c85aff', 'eye fire', 'target'],
       ['지옥문', 34, '지옥문이 열려 모든 적을 다섯 번 태운다', { m: 'ultC', t: 'all', x: 1.9, ct: 5, gap: .2, burn: .9, bs: 5, fl: .15 }, '#ff3a1a', '!dark !galaxy fire ring:3 spikes', 'sunarrow']]] }],
  rogue: [{ n: ['표창술사', '폭풍표창', '만월의 표창'], d: '멀리서 표창을 뿌리는 원거리형', b: '멀리서 표창 두 개를 잇달아 던진다', c: '#b8ccff', ps: { atk: -8, hp: -10 },
    A: { m: 'rogueT', as: 1.25, range: 6.2, x: .58, n: 2, gap: .1, k: 'star', fl: .16, v: '' }, T: [
      [['세 갈래 표창', 4, '표창이 적 셋까지 맞힌다', { m: 'rogueM', t: 'multi', ct: 3, x: 1.3, fl: .16 }, '#d0dcff', 'shur:1 spark', 'star'],
       ['바람 은신', 26, '8초 동안 공격 속도 35%, 치명타 15% 증가', me('rogueB', { spd: 35, cri: 15 }, 8), '#a8e0d8', 'smoke swirl:s', 'dash'],
       ['표창 폭풍', 20, '표창이 모든 적을 네 번 할퀸다', { m: 'rogueS', t: 'all', x: 1.15, ct: 4, gap: .12, fl: .14 }, '#a8b8ff', 'shur:1 !swirl:s', 'spiral']],
      [['튕기는 표창', 4, '표창이 적 사이를 여섯 번 튕긴다', { m: 'rogueM', t: 'chain', x: 1.05, ct: 6, gap: .08, fl: .1 }, '#e0e8ff', 'shur:1 spark', 'zigzag'],
       ['허점 포착', 28, '모든 적이 6초 동안 받는 피해 20% 증가', { m: 'rogueB', t: 'all', x: 1, vul: 6 }, '#ffb85a', 'eye ring:2', 'target'],
       ['거대 표창', 24, '커다란 표창이 앞줄을 세 번 갈아 버린다', { m: 'ultM', t: 'line', w: 3.4, x: 2.6, ct: 3, gap: .14, fl: .12 }, '#c0d0ff', 'shur:2.4 spark', 'galaxy']],
      [['표창 소나기', 4.5, '표창이 모든 적에게 세 번 쏟아진다', { m: 'rogueM', t: 'all', x: .95, ct: 3, gap: .1, fl: .14 }, '#e8f0ff', 'shur:1.2 spark', 'starfall'],
       ['만월의 가호', 36, '10초 동안 모두의 치명타 20%, 공격 속도 15% 증가', all('rogueB', { cri: 20, spd: 15 }, 10), '#fff0c0', '!sun:moon halo rise', 'wing'],
       ['만월 난무', 30, '달빛 표창이 모든 적을 여섯 번 가른다', { m: 'ultM', t: 'all', x: 1.75, ct: 6, gap: .1, fl: .12 }, '#f0f4ff', '!dark !sun:moon shur:1.6 ring:3', 'barrage']]] },
  { n: ['피의 칼날', '흡혈귀', '피의 군주'], d: '베면서 회복하는 흡혈형', b: '둘레까지 베고 준 피해의 일부를 회복한다', c: '#ff2a4a', ps: { atk: -10, hp: 15 },
    A: { x: .95, sp: [2, .45], ls: 10, v: 'slash:1' }, T: [
      [['핏빛 할퀴기', 4, '세 번 할퀴고 준 피해의 20%만큼 회복', { m: 'rogueM', t: 'near', x: .95, ct: 3, gap: .12, dr: .2 }, '#ff4a6a', 'slash:1 drain', 'claw'],
       ['피의 안개', 26, '4초 동안 피해 절반, 체력 25% 회복', me('rogueB', { def: 20 }, 4, { guard: 4, hp: .25, need: 'hurt' }), '#c83a5a', 'smoke rise', 'fogs'],
       ['피의 폭발', 20, '둘레의 피를 터뜨리고 준 피해의 20%만큼 회복', { m: 'rogueS', t: 'self', r: 3.4, x: 4.6, dr: .2 }, '#ff2a4a', 'ring:3 spikes drain', 'atom']],
      [['흡혈 박쥐', 4, '박쥐 떼가 적 넷까지 물어뜯는다', { m: 'rogueM', t: 'multi', ct: 4, x: 1.5, dr: .12, fl: .18 }, '#b83a6a', 'orb:.2 drain', 'bird'],
       ['피의 계약', 30, '10초 동안 자신의 공격력 35% 증가', me('rogueB', { atk: 35 }, 10), '#ff5a5a', 'col ring:2', 'dheart'],
       ['붉은 장막', 24, '모든 적을 세 번 베고 피를 빨아들인다', { m: 'rogueS', t: 'all', x: 2, ct: 3, gap: .16, dr: .08 }, '#ff3a5a', 'slash:2 drain', 'wave']],
      [['혈조', 4.5, '핏빛 칼날이 앞줄을 두 번 가른다', { m: 'rogueM', t: 'line', w: 3.2, x: 1.8, ct: 2, gap: .14, dr: .1, fl: .05 }, '#ff5a7a', 'moon:2 spark', 'crescent'],
       ['군주의 갈증', 36, '8초 동안 모두의 공격력 20% 증가, 매초 회복', all('rogueB', { atk: 20, hot: .8 }, 8), '#ff7a8a', 'halo rise', 'heart'],
       ['핏빛 월식', 30, '붉은 달 아래 모든 적을 가르고 크게 회복', { m: 'ultM', t: 'all', x: 9.8, dr: .12, fl: .3 }, '#ff1a3a', '!dark !sun:moon slash:4 ring:4 drain', 'sunarrow']]] }],
  drag: [{ n: ['투창병', '용사냥꾼', '하늘의 창'], d: '멀리서 창을 던지는 보스 사냥꾼', b: '멀리서 창을 던져 뒤에 선 적까지 꿰뚫는다', c: '#7ac0ff', ps: { bos: 12, hp: -8 },
    A: { m: 'dragT', range: 6, x: 1.05, cd: 1.1, k: 'spear', prc: .5, fl: .16, v: 'spark' }, T: [
      [['연속 투창', 4, '가장 튼튼한 적에게 창 두 자루를 던진다', { m: 'dragM', t: 'strong', x: 1.7, ct: 2, gap: .14, fl: .16 }, '#c8e4ff', 'spear:1 spark', 'snipe'],
       ['사냥의 표식', 32, '모든 적이 8초 동안 받는 피해 20% 증가', { m: 'dragC', t: 'all', x: .8, vul: 8 }, '#ffb04a', 'eye ring:1', 'target'],
       ['낙뢰의 창', 22, '벼락 두른 창이 떨어져 둘레를 0.8초 기절', { m: 'dragJ', t: 'zone', r: 2.8, x: 5.4, stun: .8, fl: .3 }, '#8fd0ff', 'drop:spear zap ring:3', 'thunder']],
      [['꿰뚫는 창', 4, '곧게 뻗은 창이 앞줄을 꿰뚫는다', { m: 'dragM', t: 'line', w: 2.8, x: 2.4, fl: .05 }, '#a8dcff', 'ray spark', 'beam'],
       ['용잡이 함성', 34, '8초 동안 모두의 공격력 18%, 치명타 12% 증가', all('dragC', { atk: 18, cri: 12 }, 8), '#ffcf6a', 'ring:3 rise', 'judge'],
       ['창의 비', 26, '창 여덟 자루가 무작위로 쏟아진다', { m: 'dragC', t: 'rand', x: 2.1, ct: 8, gap: .09, fl: .24 }, '#b8e0ff', 'drop:lance ring:1', 'pillars']],
      [['번개 투창', 4.5, '번개 두른 창이 적 사이를 다섯 번 튕긴다', { m: 'dragM', t: 'chain', x: 1.5, ct: 5, gap: .08, fl: .08 }, '#8fe8ff', 'spear:1 spark', 'zigzag'],
       ['천공의 집중', 42, '10초 동안 자신의 공격력 35%, 치명타 25% 증가', me('dragC', { atk: 35, cri: 25 }, 10), '#e8f8ff', 'col halo', 'scope'],
       ['하늘을 꿰는 창', 34, '하늘에서 내린 창이 모든 적을 꿰뚫는다', { m: 'ultM', t: 'all', x: 11.4, fl: .35 }, '#8fc8ff', '!dark !drop:spear zap ring:4 col', 'gsword']]] },
  { n: ['화룡기사', '용염기사', '용의 화신'], d: '용의 불을 뿜는 광역형', b: '창끝에서 불을 뿜어 둘레까지 태운다', c: '#ff6a2a', ps: { hp: 5 },
    A: { x: .9, range: 2.8, sp: [2.6, .55], brn: .12, v: 'breath' }, T: [
      [['화룡의 숨결', 4, '불길이 앞줄을 덮쳐 3초 동안 태운다', { m: 'dragM', t: 'line', w: 3, x: 1.8, burn: .25, bs: 3 }, '#ff8a3a', 'breath fire', 'fireballs'],
       ['용의 껍질', 32, '모두에게 최대 체력 12% 보호막, 8초 동안 방어력 20% 증가', all('dragC', { def: 20 }, 8, { sh: .12 }), '#ffb85a', 'dome fire', 'shield'],
       ['화염 강타', 22, '불타는 창이 둘레를 태운다', { m: 'dragJ', t: 'zone', r: 2.9, x: 4.4, burn: .5, bs: 4, fl: .2 }, '#ff6a2a', 'fire spikes ring:3', 'slam']],
      [['불길 휩쓸기', 4, '불의 칼날이 둘레를 휩쓸어 태운다', { m: 'dragM', t: 'zone', r: 2.6, x: 2, burn: .35, bs: 3, fl: .05 }, '#ff7a3a', 'moon:1 fire', 'claw'],
       ['불의 포효', 34, '모든 적이 1.2초 기절하고 5초 동안 받는 피해 20% 증가', { m: 'dragC', t: 'all', x: 1, stun: 1.2, vul: 5 }, '#ffb04a', 'ring:4 fire', 'skull'],
       ['용암 분출', 26, '용암이 네 번 솟아 모든 적을 태운다', { m: 'dragS', t: 'all', x: 1.4, ct: 4, gap: .2, burn: .5, bs: 3, fl: .1 }, '#ff5a1a', 'fire spikes', 'crystal']],
      [['쌍룡 화염', 4.5, '두 갈래 불길이 모든 적을 두 번 태운다', { m: 'dragM', t: 'all', x: 1.15, ct: 2, gap: .18, burn: .4, bs: 3 }, '#ff8a2a', 'breath fire', 'bird'],
       ['용의 혈맹', 42, '모두 체력 15% 회복, 10초 동안 공격력 15%, 방어력 25% 증가', all('dragC', { atk: 15, def: 25 }, 10, { hp: .15, need: 'hurt' }), '#ff6a5a', 'col rise', 'heart'],
       ['종말의 화염', 34, '붉은 용이 네 번 불바다를 만든다', { m: 'ultM', t: 'all', x: 2.4, ct: 4, gap: .24, burn: .7, bs: 5, fl: .3 }, '#ff4a1a', '!dark !dragon:king fire ring:4', 'sunarrow']]] }],
  gun: [{ n: ['쌍권총사', '속사수', '무법자'], d: '쉴 새 없이 쏘는 연사형', b: '권총 두 자루로 빠르게 두 발씩 쏜다', c: '#ffe05a', ps: { atk: 20 },
    A: { m: 'gun', as: 1.6, cd: .6, x: .4, n: 2, gap: .09, k: 'bullet', fl: .06, v: '' }, T: [
      [['난사', 4, '가까운 적에게 여섯 발을 퍼붓는다', { m: 'gunM', t: 'near', x: .72, ct: 6, gap: .06, fl: .05 }, '#ffe89a', 'bullet:1 spark', 'seven'],
       ['아드레날린', 28, '8초 동안 공격 속도 50%, 치명타 15% 증가', me('gunC', { spd: 50, cri: 15 }, 8), '#ff8a5a', 'halo rise', 'haste'],
       ['회전 사격', 22, '빙글 돌며 모든 적을 네 번 쏜다', { m: 'gunJ', t: 'all', x: 1.25, ct: 4, gap: .12, fl: .05 }, '#ffd05a', 'bullet:1 !ring:3', 'spiral']],
      [['도탄 사격', 4, '탄환이 적 사이를 여섯 번 튕긴다', { m: 'gunM', t: 'chain', x: 1.2, ct: 6, gap: .06, fl: .05 }, '#fff0a0', 'bullet:1 spark', 'zigzag'],
       ['현상 수배', 32, '모든 적이 7초 동안 받는 피해 20% 증가', { m: 'gunP', t: 'all', x: .8, vul: 7 }, '#ff9a4a', 'eye ring:1', 'target'],
       ['탄환 세례', 26, '탄환 열두 발이 무작위로 꽂힌다', { m: 'gunJ', t: 'rand', x: 1.4, ct: 12, gap: .07, fl: .06 }, '#ffd87a', 'bullet:1.5 spark', 'starfall']],
      [['석양의 결투', 4.5, '가장 튼튼한 적에게 다섯 발을 꽂아 넣는다', { m: 'gunM', t: 'strong', x: 1.5, ct: 5, gap: .07, fl: .05 }, '#ffa04a', 'bullet:2 spark', 'sunarrow'],
       ['무법지대', 40, '10초 동안 모두의 공격 속도 20%, 치명타 15% 증가', all('gunC', { spd: 20, cri: 15 }, 10), '#ffcf5a', 'smoke rise', 'skull'],
       ['마지막 한 판', 32, '총알 폭풍이 모든 적을 여덟 번 친다', { m: 'gunJ', t: 'all', x: 1.5, ct: 8, gap: .1, fl: .06 }, '#ffb03a', '!dark bullet:2 spark ring:3', 'night']]] },
  { n: ['마탄사수', '원소탄사', '마탄의 왕'], d: '마법 탄환이 터지는 광역형', b: '마탄이 터져 둘레까지 치고 살짝 태운다', c: '#a87aff', ps: { atk: 14 },
    A: { x: .85, cd: 1.05, k: 'orb', sp: [1.9, .6], slo: 15, brn: .05, fl: .12, v: 'spark' }, T: [
      [['폭렬 마탄', 4, '마탄이 크게 터져 둘레를 친다', { m: 'gunM', t: 'zone', r: 2.3, x: 2.1, fl: .14 }, '#c09aff', 'orb:.35 ring:2 spark', 'comet'],
       ['마력 장전', 28, '8초 동안 자신의 공격력 40% 증가', me('gunC', { atk: 40 }, 8), '#d8a8ff', 'halo stars', 'atom'],
       ['삼색 마탄', 22, '불, 얼음, 번개 탄이 적 다섯까지 맞힌다', { m: 'gunP', t: 'multi', ct: 5, x: 3, burn: .3, bs: 3, slow: 2, fl: .12 }, '#8fd0ff', 'orb:.3 fire ice zap', 'orbs']],
      [['번개 마탄', 4, '번개 탄이 적 사이를 다섯 번 옮겨 간다', { m: 'gunM', t: 'chain', x: 1.35, ct: 5, gap: .07, fl: .04 }, '#a8d8ff', 'bolt spark', 'beam'],
       ['마력 결계', 32, '모두에게 최대 체력 15% 보호막, 8초 동안 공격력 12% 증가', all('gunC', { atk: 12 }, 8, { sh: .15 }), '#b8a0ff', 'dome stars', 'shield'],
       ['중력탄', 26, '적을 끌어모아 다섯 번 짓누른다', { m: 'gunP', t: 'zone', r: 3.4, x: 1.9, ct: 5, gap: .17, pull: 1, fl: .1 }, '#8a5aff', '!galaxy ring:2', 'galaxy']],
      [['별빛 마탄', 4.5, '별빛 탄이 모든 적을 두 번 친다', { m: 'gunM', t: 'all', x: 1.3, ct: 2, gap: .14, fl: .1 }, '#e0c0ff', 'orb:.25 stars', 'constel'],
       ['금단의 탄환', 40, '모든 적이 6초 동안 느려지고 받는 피해 20% 증가', { m: 'gunP', t: 'all', x: 2, slow: 6, vul: 6, fl: .1 }, '#ff7ad8', 'eye stars', 'eternity'],
       ['세계의 종점', 32, '모든 마탄이 한 점에서 터져 모든 적을 태운다', { m: 'ultC', t: 'all', x: 10.2, burn: .45, bs: 4, fl: .35 }, '#b06aff', '!dark !sun:moon ray col:big ring:4', 'moon']]] }],
  chro: [{ n: ['공허술사', '차원술사', '심연의 문'], d: '적을 빨아들여 부수는 피해형', b: '공허 구슬이 터져 둘레까지 치고 자주 느리게 한다', c: '#8a4aff', ps: { atk: -6 },
    A: { x: 1.05, cd: 1.05, k: 'orb', sp: [1.9, .5], slo: 25, fl: .24, v: 'spark' }, T: [
      [['공허 구체', 4, '구체가 둘레를 끌어당기며 터진다', { m: 'chroM', t: 'zone', r: 2.3, x: 1.9, pull: 1, fl: .2 }, '#a06aff', 'orb:.35 ring:1', 'atom'],
       ['공허의 시선', 30, '모든 적이 7초 동안 받는 피해 20% 증가', { m: 'chroT', t: 'all', x: 1, vul: 7 }, '#d85aff', 'eye ring:2', 'target'],
       ['검은 소용돌이', 22, '소용돌이가 적을 모아 다섯 번 부순다', { m: 'chroT', t: 'zone', r: 3.2, x: 1.4, ct: 5, gap: .16, pull: 1 }, '#6a4ad8', '!galaxy ring:1', 'spiral']],
      [['차원 칼날', 4, '공간이 갈라져 모든 적을 벤다', { m: 'chroM', t: 'all', x: 1.4, fl: .05 }, '#c89aff', 'slash:1 spark', 'zigzag'],
       ['위상 변화', 38, '모두 3초 동안 피해 절반, 8초 동안 공격력 15% 증가', all('chroT', { atk: 15 }, 8, { guard: 3 }), '#9a8aff', 'dome smoke', 'mask'],
       ['차원 붕괴', 26, '차원이 무너져 모든 적을 덮치고 3초 느리게 한다', { m: 'chroT', t: 'all', x: 6.2, slow: 3, fl: .35 }, '#7a5aff', '!galaxy spikes ring:3', 'crystal']],
      [['심연의 손', 4.5, '어둠의 손 여섯 개가 솟아 적을 움켜쥔다', { m: 'chroM', t: 'rand', x: 1.4, ct: 6, gap: .08, slow: 2, fl: .1 }, '#8a3aff', 'vine spark', 'claw'],
       ['영겁의 굴레', 42, '모든 적이 2.5초 멈추고 5초 동안 받는 피해 20% 증가', { m: 'ultC', t: 'all', x: 2, stun: 2.5, vul: 5, fl: .2 }, '#b07aff', '!dark !galaxy ring:3', 'night'],
       ['심연 개방', 34, '심연이 열려 모든 적을 여섯 번 집어삼킨다', { m: 'ultC', t: 'all', x: 1.9, ct: 6, gap: .18, pull: 1 }, '#6a2aff', '!dark !galaxy slash:2 ring:4', 'galaxy']]] },
  { n: ['별점술사', '별읽는 자', '운명의 별'], d: '동료를 키우는 강화형', b: '별빛이 적 셋을 옮겨 가고 다친 아군을 조금 회복시킨다', c: '#ffd85a',
    A: { x: .85, k: 'tick', ch: [2, .6], hb: .4, fl: .2, v: 'stars' }, T: [
      [['별똥 카드', 4, '별 카드가 적 셋까지 맞힌다', { m: 'chroM', t: 'multi', ct: 3, x: 1.35, fl: .18 }, '#ffe88a', 'orb:.22 stars', 'star'],
       ['행운의 점괘', 30, '8초 동안 모두의 치명타 20% 증가, 동료들의 스킬 대기 3초 감소', all('chroT', { cri: 20 }, 8, { rw: 3 }), '#ffc8f0', 'stars halo', 'feather'],
       ['유성 낙하', 22, '유성이 떨어져 크게 터진다', { m: 'chroT', t: 'zone', r: 3, x: 5, fl: .35 }, '#ffd05a', 'drop:star ring:3', 'comet']],
      [['별자리 잇기', 4, '별빛 줄이 적 사이를 다섯 번 잇는다', { m: 'chroM', t: 'chain', x: 1.1, ct: 5, gap: .09, fl: .08 }, '#fff0a8', 'bolt stars', 'constel'],
       ['달의 축복', 38, '모두 체력 12% 회복, 8초 동안 공격력 20% 증가', all('chroT', { atk: 20 }, 8, { hp: .12 }), '#d8e0ff', '!sun:moon rise', 'moon'],
       ['은하수', 26, '별비가 모든 적에게 세 번 쏟아진다', { m: 'chroT', t: 'all', x: 1.95, ct: 3, gap: .2, fl: .22 }, '#b8c8ff', 'rain:star ring:2', 'starfall']],
      [['운명의 별빛', 4.5, '별빛이 모든 적을 두 번 치고 다친 아군을 회복시킨다', { m: 'chroM', t: 'all', x: 1.05, ct: 2, gap: .18, hb: .2, fl: .2 }, '#fff4c0', 'rain:star spark', 'sunarrow'],
       ['운명의 수레바퀴', 42, '10초 동안 모두의 공격력 20%, 속도와 치명타 15% 증가, 스킬 대기 4초 감소', all('ultC', { atk: 20, spd: 15, cri: 15 }, 10, { rw: 4 }), '#ffcf5a', '!clock wings rise', 'judge'],
       ['별의 강림', 34, '가장 큰 별이 떨어져 모든 적을 1초 기절', { m: 'ultC', t: 'all', x: 9.8, stun: 1, fl: .4 }, '#ffe05a', '!dark drop:star col:big ring:4 stars', 'pillars']]] }]
};
const CLS = {};
for (const r in T) {
  CLS[r] = [{ n: J.NAME[r].slice(1), d: BASE[r][0], b: BASE[r][1], c: J.AURA[r] }, ...T[r].map(({ T, ...o }) => o)];
  T[r].forEach((c, q) => c.T.forEach((tr, i) => tr.forEach((s, j) => J.put(r, i, j, s, q + 1))));
}
for (const r in SK.SLIST) SK.SLIST[r].sort((a, b) => a.jt - b.jt || (a.cl || 0) - (b.cl || 0) || a.lv - b.lv);
Object.assign(J, { CLS, nm: (r, t, cl) => t ? CLS[r][cl || 0].n[t - 1] : J.NAME[r][0] });
if (nd) module.exports = J;
})(typeof window === 'undefined' ? globalThis : window);

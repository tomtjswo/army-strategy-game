'use strict';
// ───────── 게임 데이터: 지역 · 몬스터 · 보스 · 직업 · 스킬 · 퀘스트 · 장비 ─────────
// 수치나 콘텐츠를 바꾸고 싶으면 거의 이 파일만 고치면 된다.

const ZS = 2400, COLS = 4, ROWS = 3, WW = ZS * COLS, WH = ZS * ROWS;

// g: 땅 색 [기본, 얼룩, 진한 얼룩], pool: 웅덩이 색, det: 바닥 장식, props: [종류, 비중], air: 떠다니는 입자
const ZONES = [
  { n: '아르덴 초원', gx: 1, gy: 1, lv: 1, g: ['#6fa845', '#83b850', '#5c963d'], det: 'flower', props: [['oak', 5], ['bush', 3], ['rock', 1]], air: 'leaf',
    mobs: ['slimeG', 'rabbit', 'goblin'], boss: 'bSlime', camp: '아르덴 마을', npc: '촌장 하벨', look: { hr: '#e8e4da', top: '#6b4d8a', trim: '#e0b95a', beard: 1, w: 'staff', wc: '#8a6238' } },
  { n: '황금 들판', gx: 2, gy: 1, lv: 4, g: ['#c9a748', '#d9ba5c', '#b18f3a'], det: 'wheat', props: [['autumn', 4], ['hay', 3], ['bush', 1], ['rock', 1]], air: 'leaf',
    mobs: ['boar', 'bandit', 'scare'], boss: 'bBoar', camp: '밀밭 농장', npc: '농부 마르타', look: { hr: '#a3542a', top: '#4c7a9c', trim: '#f0e3c0', h: 'straw' } },
  { n: '바람 언덕', gx: 1, gy: 0, lv: 7, g: ['#8fb765', '#a5c77a', '#789f55'], det: 'grass', props: [['pine', 3], ['rock', 4], ['oak', 1], ['bush', 1]], air: 'wind',
    mobs: ['hawk', 'wolf', 'spear'], boss: 'bHarpy', camp: '풍차 야영지', npc: '정찰병 로웬', look: { hr: '#3a2a20', top: '#3e7a56', trim: '#d9c48a', h: 'hood', hc: '#2f5f45' } },
  { n: '산호 해안', gx: 1, gy: 2, lv: 10, g: ['#e5d09a', '#efdfb2', '#d4b97e'], pool: '#4fb7c4', det: 'shell', props: [['palm', 5], ['rock', 2], ['coral', 2]], air: 'wind',
    mobs: ['crab', 'pirate', 'water'], boss: 'bCrab', camp: '산호 항구', npc: '선장 이레네', look: { hr: '#1f1b2b', top: '#8c2f3a', trim: '#e8c566', h: 'pirate', hc: '#2a2030' } },
  { n: '속삭이는 숲', gx: 0, gy: 0, lv: 13, g: ['#3d6b45', '#48794c', '#2f5638'], det: 'fern', props: [['dark', 7], ['bush', 2], ['shroom', 2], ['rock', 1]], air: 'spore',
    mobs: ['spider', 'dwolf', 'treant'], boss: 'bSpider', camp: '엘프 초소', npc: '숲지기 엘라인', look: { hr: '#e6d58a', top: '#2f6b4c', trim: '#cfe0a0', ear: 1, w: 'bow', wc: '#7a5a30' } },
  { n: '독안개 늪', gx: 0, gy: 1, lv: 16, g: ['#66703f', '#747d48', '#535c36'], pool: '#6f8f3a', det: 'reed', props: [['dead', 4], ['shroom', 3], ['willow', 3], ['rock', 1]], air: 'spore',
    mobs: ['slimeP', 'snake', 'mush'], boss: 'bHydra', camp: '늪지 오두막', npc: '약초사 모르가', look: { hr: '#8a9a7a', top: '#5a4a6a', trim: '#a6c25a', h: 'witch', hc: '#3d3350' } },
  { n: '태양 사막', gx: 2, gy: 2, lv: 19, g: ['#e0b46a', '#ebc684', '#cc9c54'], det: 'dune', props: [['cactus', 5], ['rock', 3], ['pillar', 1], ['bones', 1]], air: 'sand',
    mobs: ['scorp', 'sandit', 'mummy'], boss: 'bScorp', camp: '오아시스', npc: '상단주 자히르', look: { hr: '#2a1a10', top: '#d9dfe2', trim: '#3f86a8', h: 'turban', hc: '#f0ead8', beard: 1, bc: '#2a1a10' } },
  { n: '붉은 협곡', gx: 3, gy: 1, lv: 22, g: ['#b8643f', '#c8774d', '#9c4f33'], det: 'crack', props: [['redrock', 6], ['dead', 2], ['bones', 1], ['cactus', 1]], air: 'sand',
    mobs: ['golem', 'orc', 'eagle'], boss: 'bGolem', camp: '협곡 요새', npc: '용병대장 브론', look: { hr: '#6a3a20', top: '#6e7680', trim: '#b0463a', h: 'helm', beard: 1, bc: '#6a3a20', w: 'axe', wc: '#c8ced6' } },
  { n: '서리 고원', gx: 2, gy: 0, lv: 25, g: ['#dfe9ee', '#edf4f7', '#c6d6e0'], pool: '#a4d3e6', det: 'snow', props: [['snowpine', 6], ['icerock', 3], ['rock', 1]], air: 'snow',
    mobs: ['swolf', 'ice', 'yeti'], boss: 'bWolf', camp: '설원 관측소', npc: '연구자 실비아', look: { hr: '#c8d8ea', top: '#47688c', trim: '#f2f2f2', h: 'fur', hc: '#f0f0ee' } },
  { n: '잊힌 폐허', gx: 0, gy: 2, lv: 28, g: ['#8b9483', '#9aa392', '#767f70'], det: 'tile', props: [['pillar', 6], ['statue', 1], ['dead', 2], ['bush', 1]], air: 'spirit',
    mobs: ['ghost', 'statue', 'priest'], boss: 'bLich', camp: '탐사대 진지', npc: '고고학자 테오', look: { hr: '#7a5a3a', top: '#a08050', trim: '#e8dcc0', h: 'straw' } },
  { n: '얼어붙은 왕릉', gx: 3, gy: 0, lv: 31, g: ['#7d8797', '#8b95a5', '#677082'], pool: '#8cc0d6', det: 'bone', props: [['tomb', 6], ['icerock', 2], ['dead', 3], ['pillar', 1]], air: 'snow',
    mobs: ['skel', 'skelA', 'wraith'], boss: 'bKing', camp: '성기사단 전초', npc: '성기사 카일', look: { hr: '#e8d090', top: '#dfe3e8', trim: '#d8b450', cape: '#a83a3a', w: 'sword', wc: '#e8eef4' } },
  { n: '잿불 화산', gx: 3, gy: 2, lv: 35, g: ['#51424a', '#5e4c53', '#40333b'], pool: '#ff7a2a', det: 'ember', props: [['blackrock', 6], ['dead', 2], ['bones', 1]], air: 'ember',
    mobs: ['fire', 'lava', 'drake'], boss: 'bDragon', camp: '최후의 보루', npc: '용사냥꾼 세라', look: { hr: '#c23a2a', top: '#3a3038', trim: '#e8803a', cape: '#7a2020', w: 'sword', wc: '#ffb060' } },
];

// a: 그림 종류, r: 사거리, hp/atk/sp: 배율, rng: 원거리 투사체 색, ag: 선공
const MOBS = {
  slimeG: { n: '초록 슬라임', a: 'slime', c: '#7ed957', s: .9, hp: .8, sp: .8 },
  rabbit: { n: '뿔토끼', a: 'quad', k: 'rabbit', c: '#e9dcc4', c2: '#c9b48e', s: .8, hp: .75, sp: 1.15 },
  goblin: { n: '꼬마 고블린', a: 'human', s: .85, o: { sk: '#8fbf4f', top: '#8a5a35', trim: '#5a3a22', ear: 1, w: 'club', wc: '#8a6238' }, ag: 1 },
  boar: { n: '성난 멧돼지', a: 'quad', k: 'boar', c: '#8a5b3c', c2: '#5d3b26', s: 1.05, hp: 1.2, ag: 1 },
  bandit: { n: '도적 졸개', a: 'human', o: { sk: '#e0b088', top: '#5a5f45', trim: '#b04a3a', h: 'mask', hc: '#b04a3a', w: 'sword', wc: '#c6cdd4' }, ag: 1 },
  scare: { n: '허수아비 병사', a: 'human', hp: 1.1, o: { sk: '#e6c87a', top: '#b0553a', trim: '#e6c87a', h: 'straw', w: 'fork', wc: '#8a6238', eye: '#e8412a' } },
  hawk: { n: '바람매', a: 'bird', c: '#a87c4f', c2: '#f0e6d2', s: .9, hp: .8, sp: 1.3, ag: 1 },
  wolf: { n: '들늑대', a: 'quad', k: 'wolf', c: '#8d8f96', c2: '#5f626b', sp: 1.25, ag: 1 },
  spear: { n: '고블린 투창병', a: 'human', s: .9, hp: .85, rng: '#c8a060', o: { sk: '#8fbf4f', top: '#4f6f8a', trim: '#d9c48a', ear: 1, w: 'spear', wc: '#b9c0c8' }, ag: 1 },
  crab: { n: '붉은 집게', a: 'crab', c: '#e0563f', c2: '#a83628', hp: 1.25, sp: .85 },
  pirate: { n: '산호 해적', a: 'human', o: { sk: '#d8a578', top: '#f0ead8', trim: '#33507a', h: 'pirate', hc: '#2a2a38', w: 'sword', wc: '#d6dde4' }, ag: 1 },
  water: { n: '물의 정령', a: 'elem', c: '#48b4e0', c2: '#c8f0ff', rng: '#6fd0f5', hp: .9 },
  spider: { n: '독거미', a: 'spider', c: '#4b3a63', c2: '#b45ad0', sp: 1.15, ag: 1 },
  dwolf: { n: '그림자 늑대', a: 'quad', k: 'wolf', c: '#3f4358', c2: '#262a3c', eye: '#ff5a5a', sp: 1.35, ag: 1 },
  treant: { n: '썩은 나무정령', a: 'treant', c: '#6d5138', c2: '#6f8f3f', s: 1.15, hp: 1.5, sp: .75 },
  slimeP: { n: '맹독 슬라임', a: 'slime', c: '#a95ad0', s: 1.1, hp: 1.1, ag: 1 },
  snake: { n: '늪지 독사', a: 'snake', c: '#5f9a4a', c2: '#d6d67a', rng: '#b4e04a', hp: .9, ag: 1 },
  mush: { n: '버섯 괴물', a: 'mush', c: '#d0503f', c2: '#f3e6cc', hp: 1.3, sp: .8 },
  scorp: { n: '사막 전갈', a: 'crab', k: 'scorp', c: '#c98a3a', c2: '#8a5a22', sp: 1.1, ag: 1 },
  sandit: { n: '모래 도적', a: 'human', sp: 1.15, o: { sk: '#c98f5f', top: '#d8c090', trim: '#7a4a2a', h: 'turban', hc: '#a83a32', w: 'dagger', wc: '#e6ecf0' }, ag: 1 },
  mummy: { n: '되살아난 미라', a: 'human', hp: 1.4, sp: .8, o: { sk: '#ddd0a8', top: '#d6c89c', trim: '#b8a878', h: 'wrap', hc: '#e2d6b0', eye: '#4fd8d0' }, ag: 1 },
  golem: { n: '바위 골렘', a: 'golem', c: '#a9765a', c2: '#ffb648', s: 1.15, hp: 1.7, sp: .7 },
  orc: { n: '오크 전사', a: 'human', s: 1.2, hp: 1.3, o: { sk: '#6f9a55', top: '#6a3b2c', trim: '#3a2a26', h: 'horn', hc: '#8a8f96', w: 'axe', wc: '#c8ced6' }, ag: 1 },
  eagle: { n: '협곡 독수리', a: 'bird', c: '#7a3f34', c2: '#f3dcb0', s: 1.1, sp: 1.35, ag: 1 },
  swolf: { n: '눈늑대', a: 'quad', k: 'wolf', c: '#f1f5f8', c2: '#a9c0d2', eye: '#3fa8ff', sp: 1.35, ag: 1 },
  ice: { n: '얼음 정령', a: 'elem', c: '#8fd8f2', c2: '#ffffff', rng: '#bdf0ff', ag: 1 },
  yeti: { n: '설인', a: 'golem', k: 'yeti', c: '#e8eef4', c2: '#5a86b0', s: 1.2, hp: 1.6, sp: .85, ag: 1 },
  ghost: { n: '떠도는 유령', a: 'ghost', c: '#bfe8dc', c2: '#3f8f86', hp: .9, sp: 1.1, ag: 1 },
  statue: { n: '석상 병사', a: 'human', s: 1.1, hp: 1.6, sp: .8, o: { sk: '#a9b0a6', top: '#8d958b', trim: '#6c746b', h: 'helm', hc: '#9aa298', w: 'sword', wc: '#b9c0b6', eye: '#58e0c0' } },
  priest: { n: '타락한 사제', a: 'human', rng: '#c05aff', o: { sk: '#c8b8a8', top: '#3d2a55', trim: '#b98be0', h: 'hood', hc: '#2d1f42', w: 'staff', wc: '#6a4a8a', robe: 1, eye: '#e070ff' }, ag: 1 },
  skel: { n: '해골 병사', a: 'human', o: { sk: '#ece6d2', top: '#5a5f6e', trim: '#8c3a3a', h: 'skull', w: 'sword', wc: '#aeb8c2' }, ag: 1 },
  skelA: { n: '해골 궁수', a: 'human', hp: .85, rng: '#e8e0c0', o: { sk: '#ece6d2', top: '#54603f', trim: '#8a7a4a', h: 'skull', w: 'bow', wc: '#6a4a30' }, ag: 1 },
  wraith: { n: '망령 기사', a: 'human', s: 1.2, hp: 1.6, o: { sk: '#4a5a78', top: '#2f3850', trim: '#6fb8e8', h: 'horn', hc: '#3a4562', cape: '#1f2638', w: 'sword', wc: '#8fd8ff', eye: '#8fe8ff' }, ag: 1 },
  fire: { n: '화염 정령', a: 'elem', c: '#ff7a2a', c2: '#ffe27a', rng: '#ffa03a', ag: 1 },
  lava: { n: '용암 골렘', a: 'golem', c: '#4a3a42', c2: '#ff6a2a', s: 1.25, hp: 1.8, sp: .7, ag: 1 },
  drake: { n: '용족 전사', a: 'human', s: 1.2, hp: 1.3, o: { sk: '#c0503a', top: '#3a2c34', trim: '#ffb04a', h: 'horn', hc: '#5a3a3a', w: 'spear', wc: '#ffcf7a', eye: '#ffe04a', tail: 1 }, ag: 1 },
};
// p: 보스 기술 순서
const BOSSES = {
  bSlime: { n: '왕 슬라임 푸딩', a: 'slime', c: '#5ec4e8', s: 2.6, crown: 1, p: ['slam', 'spawn', 'multi'], add: 'slimeG' },
  bBoar: { n: '핏빛 엄니', a: 'quad', k: 'boar', c: '#7a2f2a', c2: '#451a1a', s: 2.3, p: ['charge', 'slam', 'charge'] },
  bHarpy: { n: '폭풍날개 여왕', a: 'bird', c: '#5a6fb8', c2: '#e6ecff', s: 2.2, crown: 1, p: ['barrage', 'cone', 'multi'], pc: '#a8c8ff' },
  bCrab: { n: '심해 집게왕', a: 'crab', c: '#3d6fae', c2: '#254a7c', s: 2.3, crown: 1, p: ['slam', 'line', 'spawn'], add: 'crab', pc: '#6fd0f5' },
  bSpider: { n: '거미 여왕 아라크', a: 'spider', c: '#2c2038', c2: '#ff4a7a', s: 2.3, crown: 1, p: ['multi', 'spawn', 'barrage'], add: 'spider', pc: '#c86aff' },
  bHydra: { n: '늪의 히드라', a: 'snake', k: 'hydra', c: '#4a7f5a', c2: '#d8c85a', s: 2.1, p: ['barrage', 'multi', 'cone'], pc: '#b4e04a' },
  bScorp: { n: '전갈 황제 케프리', a: 'crab', k: 'scorp', c: '#2f2a4a', c2: '#e0a83a', s: 2.4, crown: 1, p: ['line', 'charge', 'multi'], pc: '#ffd070' },
  bGolem: { n: '바위 거신 타르곤', a: 'golem', c: '#8c4f3c', c2: '#ffd04a', s: 2.5, p: ['quake', 'slam', 'line'] },
  bWolf: { n: '서리 늑대왕 펜리르', a: 'quad', k: 'wolf', c: '#cfe4f2', c2: '#5f8fb8', eye: '#3fa8ff', s: 2.5, p: ['charge', 'cone', 'spawn'], add: 'swolf', pc: '#bdf0ff' },
  bLich: { n: '망각의 대마도사', a: 'human', s: 2, o: { sk: '#d8e0c8', top: '#1f4a4a', trim: '#5ae0c0', h: 'skull', cr: 1, w: 'staff', wc: '#3a6a60', robe: 1, cape: '#143030', eye: '#5affd0' }, p: ['multi', 'line', 'spawn', 'barrage'], add: 'ghost', pc: '#5ae0c0' },
  bKing: { n: '해골왕 발타자르', a: 'human', s: 2.2, o: { sk: '#ece6d2', top: '#3a3f55', trim: '#e0b84a', h: 'skull', cr: 1, w: 'great', wc: '#9fd8ff', cape: '#6a1f2f', eye: '#5ac8ff' }, p: ['cone', 'spawn', 'quake', 'line'], add: 'skel', pc: '#9fd8ff' },
  bDragon: { n: '화염룡 이그니스', a: 'dragon', c: '#c23a2a', c2: '#ffb648', s: 2.1, p: ['cone', 'multi', 'barrage', 'quake'], pc: '#ff9a3a' },
};
for (const k in BOSSES) { MOBS[k] = BOSSES[k]; BOSSES[k].boss = 1; BOSSES[k].ag = 1; }
for (const k in MOBS) { const m = MOBS[k]; m.id = k; m.s = m.s || 1; m.hp = m.hp || 1; m.sp = m.sp || 1; }

// ───────── 직업과 스킬 ─────────
// t: cone 부채꼴 / nova 주변 / dash 돌진 / blink 순간이동 / proj 투사체 / aoe 지점 / chain 연쇄 / strikes 연속 암습 / buff / heal / shield / summon
// m: 공격력 배율, st 기절초, sl 둔화초, dot [초당배율,초], ls 흡혈, kb 밀치기, vu 받는피해증가초
const KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F'];
const UNLOCK = [1, 2, 3, 6, 9, 12, 16, 20];
const CLASSES = {
  war: { n: '전사', sub: '최전선의 검투사', role: '근접 · 폭딜', d: '큰 검으로 적진 한가운데를 휩쓴다. 단순하고 강하며 여러 적을 상대할 때 빛난다.', c: '#d8493a', hp: 1.15, atk: 1.05, def: 1.1, as: 1, r: 85, diff: 1,
    o: { sk: '#f0c49a', hr: '#7a3320', top: '#b8392e', trim: '#e6c065', cape: '#7a1f22', w: 'great', wc: '#dfe7ee', h: 'band', hc: '#e6c065' }, wn: ['장검', '대검', '파쇄검', '용살검'],
    sk: [
      { n: '강타', i: 'slash', t: 'cone', cd: 4, mp: 8, m: 2.2, r: 140, a: 1.7, kb: 30, d: '전방을 크게 베어 피해를 주고 밀쳐낸다.' },
      { n: '회전 베기', i: 'spin', t: 'nova', cd: 8, mp: 16, m: .8, r: 150, reps: 4, iv: .22, d: '빙글빙글 돌며 주변을 네 번 벤다.' },
      { n: '맹렬한 돌진', i: 'dash', t: 'dash', cd: 10, mp: 14, m: 1.6, len: 330, st: 1, d: '일직선으로 돌진해 부딪힌 적을 기절시킨다.' },
      { n: '대지 분쇄', i: 'quake', t: 'nova', cd: 40, mp: 40, m: 5.5, r: 260, st: 1.8, wind: .35, big: 1, d: '땅을 내리쳐 넓은 범위의 적을 기절시키고 큰 피해를 준다.' },
      { n: '전투의 함성', i: 'shout', t: 'buff', cd: 24, mp: 20, b: { atk: .3, def: .2 }, dur: 10, d: '10초 동안 공격력과 방어력이 오른다.' },
      { n: '검기 방출', i: 'wave', t: 'proj', cd: 9, mp: 20, m: 2.6, sp: 620, pierce: 1, w: 46, len: 620, look: 'wave', d: '검기를 날려 일직선의 적을 모두 꿰뚫는다.' },
      { n: '피의 갈증', i: 'drop', t: 'buff', cd: 32, mp: 24, b: { ls: .2, as: .3 }, dur: 9, d: '9초 동안 공격 속도가 오르고 입힌 피해만큼 회복한다.' },
      { n: '처형', i: 'skull', t: 'cone', cd: 14, mp: 28, m: 4.5, r: 160, a: 1.1, exec: 1, d: '강력한 일격. 체력이 낮은 적에게 두 배 피해.' },
    ], pv: [{ n: '무기 숙련', b: { atk: .04 }, d: '공격력 증가' }, { n: '강철 피부', b: { def: .06, hp: .03 }, d: '방어력과 체력 증가' }] },
  pal: { n: '성기사', sub: '빛의 수호자', role: '근접 · 탱커', d: '방패와 신성력으로 버티는 불사신. 스스로 치유하며 보스전에 특히 강하다.', c: '#e0b33c', hp: 1.35, atk: .88, def: 1.45, as: .92, r: 80, diff: 1,
    o: { sk: '#f3d0a8', hr: '#e6c76a', top: '#e6e9ee', trim: '#dcb044', cape: '#2f5fa8', w: 'mace', wc: '#e8c860', shield: '#2f5fa8', h: 'helm', hc: '#e6e9ee' }, wn: ['철퇴', '전투망치', '성스러운 철퇴', '심판의 망치'],
    sk: [
      { n: '방패 강타', i: 'shield', t: 'cone', cd: 5, mp: 8, m: 1.9, r: 125, a: 1.6, st: 1, d: '방패로 후려쳐 전방의 적을 기절시킨다.' },
      { n: '신성한 빛', i: 'heal', t: 'heal', cd: 12, mp: 24, pct: .28, d: '체력을 크게 회복한다.' },
      { n: '심판의 돌격', i: 'dash', t: 'dash', cd: 10, mp: 14, m: 1.7, len: 300, endR: 130, d: '돌격 후 도착 지점에 충격파를 일으킨다.' },
      { n: '천상의 강림', i: 'star', t: 'aoe', cd: 42, mp: 42, m: 5.5, r: 240, range: 420, delay: .7, st: 1.5, look: 'light', big: 1, d: '하늘에서 빛의 기둥을 떨어뜨려 심판한다.' },
      { n: '수호 방벽', i: 'guard', t: 'shield', cd: 20, mp: 22, pct: .3, dur: 8, d: '최대 체력에 비례한 보호막을 두른다.' },
      { n: '신성 지대', i: 'zone', t: 'aoe', self: 1, cd: 14, mp: 26, m: .75, r: 190, reps: 7, iv: .5, delay: .1, look: 'holy', d: '축복받은 땅이 적을 계속 불태운다.' },
      { n: '정의의 망치', i: 'hammer', t: 'proj', cd: 8, mp: 18, m: 2.8, sp: 520, ex: 110, st: .6, look: 'hammer', homing: 1, d: '적을 쫓아가는 망치를 던져 폭발시킨다.' },
      { n: '불굴', i: 'crown', t: 'buff', cd: 34, mp: 26, b: { def: .6, atk: .25, reg: .025 }, dur: 10, d: '10초 동안 방어력이 치솟고 매초 회복한다.' },
    ], pv: [{ n: '신앙의 갑옷', b: { def: .07 }, d: '방어력 증가' }, { n: '생명의 축복', b: { hp: .06 }, d: '최대 체력 증가' }] },
  arc: { n: '궁수', sub: '숲의 저격수', role: '원거리 · 지속딜', d: '가장 먼 거리에서 화살을 쏟아붓는다. 거리를 유지하면 맞을 일이 없다.', c: '#4f9e4a', hp: .92, atk: 1.02, def: .85, as: 1.2, r: 330, proj: 'arrow', diff: 2,
    o: { sk: '#f3d0a8', hr: '#d9a84a', top: '#3f7a45', trim: '#d8c07a', cape: '#2d5a38', w: 'bow', wc: '#8a5a2c', h: 'hood', hc: '#2d5a38', ear: 1 }, wn: ['사냥 활', '장궁', '바람 활', '별빛 활'],
    sk: [
      { n: '관통 화살', i: 'arrow', t: 'proj', cd: 4, mp: 8, m: 2.1, sp: 900, pierce: 1, w: 26, len: 620, look: 'arrow', d: '적을 꿰뚫는 강한 화살을 쏜다.' },
      { n: '다발 사격', i: 'multi', t: 'proj', cd: 7, mp: 15, m: 1.15, ct: 7, spread: .95, sp: 780, len: 460, look: 'arrow', d: '부채꼴로 화살 일곱 발을 쏜다.' },
      { n: '구르기', i: 'boot', t: 'dash', back: 1, cd: 7, mp: 8, m: 0, len: 230, b: { as: .4 }, dur: 4, d: '재빨리 물러나며 4초 동안 공격 속도가 오른다.' },
      { n: '별의 화살', i: 'star', t: 'proj', cd: 38, mp: 40, m: 6, sp: 640, ex: 210, st: 2, len: 1100, w: 40, look: 'star', big: 1, d: '거대한 별빛 화살. 맞은 적과 주변을 기절시킨다.' },
      { n: '화살비', i: 'rain', t: 'aoe', cd: 14, mp: 24, m: .65, r: 170, range: 480, reps: 8, iv: .25, delay: .3, look: 'arrows', d: '지정한 곳에 화살비를 퍼붓는다.' },
      { n: '매의 눈', i: 'eye', t: 'buff', cd: 26, mp: 18, b: { crit: .3, atk: .15 }, dur: 10, d: '10초 동안 치명타 확률이 크게 오른다.' },
      { n: '빙결 화살', i: 'snow', t: 'proj', cd: 10, mp: 18, m: 2.2, sp: 700, ex: 150, sl: 3, look: 'ice', d: '터지며 주변 적을 느리게 만든다.' },
      { n: '폭풍 연사', i: 'burst', t: 'proj', cd: 18, mp: 32, m: .95, sp: 950, reps: 12, iv: .1, homing: 1, look: 'arrow', d: '순식간에 화살 열두 발을 퍼붓는다.' },
    ], pv: [{ n: '정밀 사격', b: { crit: .02, atk: .02 }, d: '치명타와 공격력 증가' }, { n: '신속한 손놀림', b: { as: .04 }, d: '공격 속도 증가' }] },
  mag: { n: '마법사', sub: '원소의 지배자', role: '원거리 · 광역', d: '불, 얼음, 번개를 다룬다. 몸은 약하지만 몰려온 적을 한꺼번에 지운다.', c: '#4a7fd6', hp: .85, atk: 1.12, def: .75, as: .85, r: 300, proj: 'arcane', mpx: 1.35, diff: 2,
    o: { sk: '#f5d6b4', hr: '#5a3a7a', top: '#3558a8', trim: '#e8c860', w: 'staff', wc: '#8a6238', gem: '#6fd8ff', h: 'witch', hc: '#2a4488', robe: 1 }, wn: ['수습 지팡이', '원소 지팡이', '현자의 지팡이', '별의 지팡이'],
    sk: [
      { n: '화염구', i: 'fire', t: 'proj', cd: 4, mp: 10, m: 2.2, sp: 560, ex: 115, dot: [.3, 3], look: 'fire', d: '폭발하는 불덩이. 맞은 적은 불탄다.' },
      { n: '서리 고리', i: 'snow', t: 'nova', cd: 10, mp: 18, m: 1.7, r: 200, st: 1.1, sl: 3, look: 'ice', d: '주변을 얼려 적을 묶고 느리게 한다.' },
      { n: '점멸', i: 'blink', t: 'blink', cd: 12, mp: 14, m: 1.2, len: 320, r: 120, d: '순간이동하며 도착 지점에 비전 폭발을 일으킨다.' },
      { n: '유성 낙하', i: 'meteor', t: 'aoe', cd: 40, mp: 45, m: 7, r: 240, range: 520, delay: .9, dot: [.5, 4], look: 'meteor', big: 1, d: '하늘에서 유성을 떨어뜨려 초토화한다.' },
      { n: '연쇄 번개', i: 'bolt', t: 'chain', cd: 7, mp: 18, m: 2, ct: 6, range: 420, d: '번개가 적 여섯을 타고 튄다.' },
      { n: '눈보라', i: 'rain', t: 'aoe', cd: 16, mp: 28, m: .7, r: 200, range: 460, reps: 9, iv: .35, delay: .2, sl: 1, look: 'blizzard', d: '눈보라가 몰아쳐 계속 피해를 주고 느리게 한다.' },
      { n: '마나 보호막', i: 'guard', t: 'shield', cd: 20, mp: 24, pct: .35, dur: 8, d: '마력으로 보호막을 만든다.' },
      { n: '비전 폭주', i: 'orb', t: 'proj', cd: 18, mp: 34, m: 1.1, ct: 10, spread: 6.28, sp: 420, homing: 1, look: 'arcane', d: '사방으로 퍼진 비전 구체가 적을 쫓아간다.' },
    ], pv: [{ n: '마력 증폭', b: { atk: .045 }, d: '공격력 증가' }, { n: '명상', b: { mreg: .08, mp: .04 }, d: '마나와 마나 회복 증가' }] },
  asn: { n: '암살자', sub: '밤의 칼날', role: '근접 · 치명타', d: '그림자처럼 파고들어 급소를 찌른다. 치명타와 기동력이 최고 수준.', c: '#8a4fb0', hp: .95, atk: 1, def: .85, as: 1.35, r: 75, crit: .12, ms: 20, diff: 3,
    o: { sk: '#eec39a', hr: '#2a2433', top: '#352c44', trim: '#a45fd0', cape: '#241c30', w: 'dual', wc: '#dfe3ee', h: 'mask', hc: '#a45fd0' }, wn: ['단검', '쌍단검', '그림자 비수', '월식의 칼날'],
    sk: [
      { n: '표창 투척', i: 'shuriken', t: 'proj', cd: 4, mp: 8, m: 1.3, ct: 3, spread: .4, sp: 800, len: 480, look: 'shuriken', d: '표창 세 개를 던진다.' },
      { n: '그림자 밟기', i: 'blink', t: 'blink', strike: 1, cd: 7, mp: 12, m: 2.6, len: 420, r: 90, d: '적의 등 뒤로 순간이동해 벤다.' },
      { n: '맹독 칼날', i: 'poison', t: 'cone', cd: 7, mp: 14, m: 1.4, r: 130, a: 1.8, dot: [.6, 5], d: '전방을 베어 5초 동안 중독시킨다.' },
      { n: '죽음의 무도', i: 'skull', t: 'strikes', cd: 38, mp: 40, m: 1.35, ct: 9, r: 340, big: 1, d: '무적 상태로 주변 적들을 아홉 번 벤다.' },
      { n: '연막', i: 'smoke', t: 'buff', cd: 22, mp: 18, b: { eva: .5, ms: .3 }, dur: 5, d: '5초 동안 공격을 절반 확률로 피하고 빨라진다.' },
      { n: '칼날 폭풍', i: 'spin', t: 'proj', cd: 11, mp: 24, m: 1.1, ct: 14, spread: 6.28, sp: 620, len: 260, look: 'shuriken', pierce: 1, d: '사방으로 칼날을 뿌린다.' },
      { n: '급소 찌르기', i: 'dagger', t: 'cone', cd: 9, mp: 20, m: 3, r: 110, a: .9, sure: 1, d: '반드시 치명타로 들어가는 일격.' },
      { n: '그림자 분신', i: 'ghost', t: 'summon', cd: 30, mp: 34, kind: 'shade', ct: 2, dur: 14, d: '함께 싸우는 분신 둘을 부른다.' },
    ], pv: [{ n: '급소 연구', b: { crit: .025 }, d: '치명타 확률 증가' }, { n: '날렵함', b: { ms: .015, as: .025 }, d: '이동·공격 속도 증가' }] },
  nec: { n: '강령술사', sub: '죽음의 인도자', role: '원거리 · 소환', d: '해골 군대를 앞세우고 뒤에서 저주를 퍼붓는다. 자동사냥에 잘 맞는다.', c: '#3f9c86', hp: .92, atk: .9, def: .85, as: .85, r: 290, proj: 'soul', mpx: 1.25, diff: 2,
    o: { sk: '#d8d4c4', hr: '#e4e8e2', top: '#26433f', trim: '#6fd8b4', cape: '#182c2c', w: 'scythe', wc: '#c6d6d2', h: 'hood', hc: '#182c2c', robe: 1, eye: '#4fe0b0' }, wn: ['뼈 낫', '영혼 낫', '망자의 낫', '종언의 낫'],
    sk: [
      { n: '뼈 창', i: 'spear', t: 'proj', cd: 4, mp: 9, m: 2.1, sp: 720, pierce: 1, w: 28, len: 560, look: 'bone', d: '적을 꿰뚫는 뼈 창을 던진다.' },
      { n: '해골 소환', i: 'skull', t: 'summon', cd: 14, mp: 24, kind: 'skel', ct: 3, dur: 25, d: '해골 병사 셋을 불러낸다.' },
      { n: '영혼 흡수', i: 'ghost', t: 'chain', cd: 9, mp: 16, m: 1.6, ct: 4, range: 380, ls: .35, col: '#6fe8c0', d: '여러 적의 영혼을 빨아들여 회복한다.' },
      { n: '죽음의 손아귀', i: 'quake', t: 'aoe', cd: 40, mp: 42, m: 1.3, r: 250, range: 460, reps: 6, iv: .4, delay: .4, sl: 2, look: 'hands', big: 1, d: '땅에서 망자의 손이 솟아 적을 붙잡고 찢는다.' },
      { n: '쇠약의 저주', i: 'eye', t: 'aoe', cd: 15, mp: 18, m: .8, r: 210, range: 460, delay: .25, vu: 8, sl: 2, look: 'curse', d: '저주받은 적은 8초 동안 피해를 30% 더 받는다.' },
      { n: '뼈 갑옷', i: 'guard', t: 'shield', cd: 20, mp: 22, pct: .32, dur: 9, d: '뼈로 된 보호막을 두른다.' },
      { n: '시체 폭발', i: 'burst', t: 'aoe', cd: 10, mp: 24, m: 3, r: 170, range: 440, delay: .35, dot: [.4, 4], look: 'boom', d: '적의 발밑을 터뜨리고 역병을 남긴다.' },
      { n: '골렘 소환', i: 'golem', t: 'summon', cd: 36, mp: 40, kind: 'golem', ct: 1, dur: 30, d: '적의 주의를 끄는 거대한 뼈 골렘을 부른다.' },
    ], pv: [{ n: '사령술', b: { min: .1 }, d: '소환수 공격력·체력 증가' }, { n: '어둠의 계약', b: { atk: .03, hp: .025 }, d: '공격력과 체력 증가' }] },
};
for (const c in CLASSES) CLASSES[c].sk.forEach((s, i) => { s.key = KEYS[i]; s.lv = UNLOCK[i]; });

// ───────── 메인 퀘스트: 지역마다 4개 [이름, 대사, 종류, 몬스터 번호, 수량, 전리품] ─────────
const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const QTEXT = [
  [['첫걸음', '어서 오게, 젊은이. 요즘 슬라임이 우물가까지 내려온다네. 몸도 풀 겸 좀 치워 주겠나?', 'kill', 0, 6],
   ['뿔토끼 스튜', '고맙네! 배고프지? 뿔토끼 고기를 구해 오면 마을 최고의 스튜를 끓여 주지.', 'item', 1, 5, '토끼 고기'],
   ['사라진 공물', '고블린들이 창고를 털어 갔어. 누군가 놈들을 부추기는 것 같군. 혼쭐을 내 주게.', 'kill', 2, 8],
   ['왕 슬라임 푸딩', '세상에, 집채만 한 슬라임이 나타났네! 녀석 몸속에서 검은 파편이 빛나더군. 부디 조심하게.', 'boss']],
  [['밭을 지켜라', '촌장님이 보내셨다고? 마침 잘됐네! 멧돼지들이 밭을 다 뒤엎고 있어.', 'kill', 0, 8],
   ['도둑맞은 씨앗', '이번엔 도적들이야. 내년 농사지을 씨앗 주머니를 통째로 들고 갔지 뭐야.', 'item', 1, 6, '씨앗 주머니'],
   ['움직이는 허수아비', '밤마다 허수아비가 걸어 다녀. 농담 아니야! 검은 파편이 박혀 있더라니까.', 'kill', 2, 9],
   ['핏빛 엄니', '멧돼지 우두머리가 파편을 삼켰어. 저 붉은 눈을 봐. 이제 그냥 짐승이 아니야.', 'boss']],
  [['하늘의 위협', '쉿, 고개 숙여. 바람매가 전령을 전부 떨어뜨리고 있어. 길을 열어 줘.', 'kill', 0, 9],
   ['늑대 가죽 외투', '밤바람이 뼛속까지 스며. 늑대 가죽이면 야영지 전체가 버틸 수 있어.', 'item', 1, 6, '늑대 가죽'],
   ['투창병 소탕', '고블린 투창병이 언덕을 차지했어. 멀리서 던지니 옆으로 피하면서 붙어.', 'kill', 2, 10],
   ['폭풍날개 여왕', '하피 여왕이 폭풍을 부르고 있어. 땅에 붉은 표시가 보이면 무조건 벗어나!', 'boss']],
  [['게판이 된 해변', '하, 항구에 온 걸 환영하지. 보다시피 게판이야. 말 그대로.', 'kill', 0, 10],
   ['해적의 지도', '옛 부하들이 내 해도를 훔쳐 갔어. 조각을 모아 오면 뱃삯은 평생 공짜다.', 'item', 1, 7, '해도 조각'],
   ['성난 바다', '물의 정령이 배를 뒤집고 있어. 원래 온순한 녀석들인데… 바다 밑에 뭔가 있다.', 'kill', 2, 10],
   ['심해 집게왕', '그래, 저놈이었군! 등딱지에 검은 파편이 박혀 있어. 바다를 되찾아 줘.', 'boss']],
  [['거미줄 걷어내기', '인간이 여기까지 오다니. 숲이 비명을 지르고 있어요. 먼저 거미들을 막아 주세요.', 'kill', 0, 10],
   ['그림자 송곳니', '그림자 늑대의 송곳니가 있으면 정화 의식을 할 수 있어요.', 'item', 1, 7, '그림자 송곳니'],
   ['썩어 가는 수호자', '나무정령은 우리의 친구였어요. 이제는… 편히 쉬게 해 주세요.', 'kill', 2, 10],
   ['거미 여왕 아라크', '숲의 심장에 여왕이 둥지를 틀었어요. 새끼를 부르기 전에 서둘러야 해요.', 'boss']],
  [['끈적한 재료', '이히히, 손님이네. 맹독 슬라임부터 치워. 발 디딜 틈이 없거든.', 'kill', 0, 11],
   ['해독제의 비밀', '독사의 독이 바로 해독제 재료지. 물리지 말고 잘 뽑아 와.', 'item', 1, 7, '독주머니'],
   ['포자 구름', '저 버섯들이 안개를 뿜고 있어. 없애면 숨 좀 쉬겠구먼.', 'kill', 2, 11],
   ['늪의 히드라', '늪 바닥에서 머리 셋 달린 게 올라왔어. 파편을 품은 놈이지. 해독제 챙겼나?', 'boss']],
  [['사막의 환영 인사', '물과 그늘, 그리고 전갈! 사막의 세 가지 선물이지. 마지막은 사양하고 싶군.', 'kill', 0, 11],
   ['빼앗긴 향신료', '모래 도적이 내 향신료를 가져갔네. 금보다 비싼 물건이야!', 'item', 1, 8, '향신료 상자'],
   ['깨어난 망자', '무덤이 열렸네. 미라들이 왕의 이름을 부르며 걷고 있어.', 'kill', 2, 11],
   ['전갈 황제 케프리', '왕의 무덤을 지키던 전갈이 미쳐 버렸네. 꼬리가 가리키는 직선을 조심하게.', 'boss']],
  [['무너지는 협곡', '용병 일은 간단하다. 골렘을 부수고, 돈을 받는다. 시작해라.', 'kill', 0, 11],
   ['오크의 전쟁 문장', '오크 놈들 문장을 뜯어 와라. 어느 부족이 움직이는지 알아야 한다.', 'item', 1, 8, '전쟁 문장'],
   ['하늘길 확보', '독수리 때문에 보급이 끊겼다. 떨어뜨려.', 'kill', 2, 12],
   ['바위 거신 타르곤', '협곡 자체가 일어섰다. 웃기는 소리 같지? 직접 봐라.', 'boss']],
  [['눈 덮인 발자국', '관측소 주변에 눈늑대가 너무 많아요. 연구를 할 수가 없어요!', 'kill', 0, 12],
   ['영원한 얼음', '얼음 정령의 핵을 분석하면 파편의 정체를 알 수 있을 거예요.', 'item', 1, 8, '얼음 핵'],
   ['설인의 비밀', '설인들이 파편을 산 위로 옮기고 있어요. 막아야 해요!', 'kill', 2, 12],
   ['서리 늑대왕 펜리르', '분석이 끝났어요. 파편은 용의 비늘이에요. 펜리르가 지키는 게 바로 그거예요!', 'boss']],
  [['폐허의 속삭임', '용의 비늘이라고? 그 기록이 이 폐허에 있을 걸세. 유령들만 어떻게 해 준다면.', 'kill', 0, 12],
   ['고대의 석판', '석상 병사들이 석판 조각을 품고 있네. 깨뜨려서 모아 주게나.', 'item', 1, 8, '석판 조각'],
   ['타락한 교단', '사제들이 화염룡을 부활시키려 하네! 의식을 멈춰야 해.', 'kill', 2, 13],
   ['망각의 대마도사', '교단을 이끄는 자는 천 년 전에 죽은 대마도사일세. 이번에야말로 끝내 주게.', 'boss']],
  [['왕의 군대', '성기사단에 합류해 주어 고맙소. 용을 봉인한 왕이 언데드로 되살아났소.', 'kill', 0, 13],
   ['저주받은 화살촉', '해골 궁수의 화살촉을 녹여 봉인검을 다시 벼려야 하오.', 'item', 1, 9, '저주받은 화살촉'],
   ['망령 기사단', '한때는 우리의 선배 기사들이었소. 명예롭게 보내 드리시오.', 'kill', 2, 13],
   ['해골왕 발타자르', '왕께서는 용과 마지막 계약을 맺으셨소. 그 계약을 끊어 주시오.', 'boss']],
  [['타오르는 대지', '드디어 왔군. 난 평생 이 용을 쫓았어. 우선 길부터 열자.', 'kill', 0, 14],
   ['용암의 심장', '골렘의 심장이 있으면 용의 불길을 견디는 갑옷을 만들 수 있어.', 'item', 1, 9, '용암 심장'],
   ['용의 군세', '용족 전사들이 둥지를 지키고 있어. 마지막 관문이야.', 'kill', 2, 14],
   ['화염룡 이그니스', '여기까지 함께 와 줘서 고마워. 자, 아르덴의 마지막 밤을 끝내자.', 'boss']],
];
const MQ = [];
ORDER.forEach(z => QTEXT[z].forEach((q, k) => {
  const b = q[2] === 'boss';
  MQ.push({ z, k, n: b ? q[0] + ' 처치' : q[0], txt: q[1], t: q[2], m: b ? ZONES[z].boss : ZONES[z].mobs[q[3]], c: b ? 1 : q[4], it: q[5], lv: ZONES[z].lv + Math.min(k, 2) });
}));

// ───────── 장비 ─────────
const RAR = [{ n: '일반', c: '#c9cdc8', m: 1 }, { n: '고급', c: '#6cc75a', m: 1.18 }, { n: '희귀', c: '#4aa0f0', m: 1.4 }, { n: '영웅', c: '#b66ae8', m: 1.7 }, { n: '전설', c: '#ff9a3a', m: 2.15 }];
const SLOTS = { wp: { n: '무기', i: 'sword' }, hd: { n: '투구', i: 'helm' }, ar: { n: '갑옷', i: 'armor' }, bt: { n: '장화', i: 'boot' }, rg: { n: '반지', i: 'ring' }, am: { n: '목걸이', i: 'amulet' } };
const GEARN = { hd: ['가죽 두건', '철 투구', '기사 투구', '용비늘 투구'], ar: ['가죽 갑옷', '사슬 갑옷', '판금 갑옷', '용비늘 갑옷'], bt: ['가죽 장화', '철 장화', '바람 장화', '용비늘 장화'], rg: ['구리 반지', '은 반지', '금 반지', '용의 반지'], am: ['나무 목걸이', '은 목걸이', '수정 목걸이', '용의 심장'] };
const PRE = [[''], ['튼튼한 ', '날카로운 ', '단단한 '], ['빛나는 ', '폭풍의 ', '서리 내린 '], ['영웅의 ', '달빛의 ', '심판의 '], ['불멸의 ', '창세의 ', '용왕의 ']];
const STN = { atk: '공격력', def: '방어력', hp: '체력', mp: '마나', crit: '치명타', as: '공격 속도', ms: '이동 속도', ls: '흡혈' };
const PCT = { crit: 1, as: 1, ls: 1 };

const mobXp = l => 8 + 5 * l;
const need = l => Math.round(mobXp(l) * (7 + 2.7 * l));
const mobHp = l => 36 + 22 * l + 3.3 * l * l;
const mobAtk = l => 8 + 3.8 * l + .19 * l * l;

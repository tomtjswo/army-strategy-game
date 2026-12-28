/* 블록 스쿼드: 게임 규칙 (화면과 무관, node 에서도 돌아감) */
(function (g) {
'use strict';
const SK = typeof module !== 'undefined' ? require('./skills.js') : g.Skills, { SKILL, SLIST, SMAX } = SK;
const JOB = typeof module !== 'undefined' ? require('./classes.js') : g.Jobs;
const BOSS = typeof module !== 'undefined' ? require('./bosses.js') : g.Bosses;
const ROLES = ['tank', 'bow', 'heal', 'mage', 'rogue', 'drag', 'gun', 'chro'], ROLE4 = ['tank', 'heal', 'bow', 'mage']; // ROLE4: 네 명이던 때의 순서. 옛 저장을 읽을 때만 쓴다
/* 함께하는 스테이지, 한 번에 나가는 인원, 쉬는 동안의 경험치와 장비 드랍 비율 */
const OPEN = { tank: 1, bow: 1, heal: 13, mage: 26, rogue: 41, drag: 56, gun: 71, chro: 91 }, OPEN0 = { heal: 11, mage: 21, rogue: 36, drag: 51 }, SQUAD = 4, REST = .25, RDROP = .5, MELEE = { tank: 1, rogue: 1, drag: 1 };
const ROLE = {
  tank: { name: '탱커', wpn: '검과 방패', atk: .75, hp: 2.3, def: 2.2, range: 1.5, cd: 1.1, adv: '지키기', pas: '맨 앞에서 적을 붙잡아요' },
  heal: { name: '힐러', wpn: '치유봉', atk: .7, hp: 1.15, def: 1, range: 7, cd: 1.3, adv: '회복', pas: '다친 아군을 치료해요' },
  bow: { name: '궁수', wpn: '활', atk: 1.2, hp: .95, def: .8, range: 7.2, cd: .75, adv: '보스 사냥', pas: '대장과 보스를 특히 잘 잡아요. 멀리서 한 적을 빠르게 쏴요' },
  mage: { name: '마법사', wpn: '마법봉', atk: 1.35, hp: .85, def: .7, range: 7.1, cd: 1.6, adv: '무리 사냥', pas: '일반 괴물 무리를 특히 잘 잡아요. 모인 적을 한꺼번에 쳐요' },
  rogue: { name: '암살자', wpn: '쌍단검', atk: 1.75, hp: 1.75, def: 1.4, range: 1.4, cd: .7, cri: 15, exe: .35, adv: '보스 마무리', pas: '대장과 보스를 특히 잘 잡아요. 치명타 확률 15% 추가, 체력이 35% 아래인 적에게 피해 1.6배' },
  drag: { name: '용기사', wpn: '용창', atk: 1.8, hp: 2.2, def: 2, range: 2.2, cd: 1, aura: 15, adv: '모두 강하게', pas: '앞에 선 적을 함께 꿰뚫어요. 살아 있는 동안 모두의 공격력 15% 증가' },
  gun: { name: '총잡이', wpn: '장총', atk: 1.6, hp: 1.1, def: .9, range: 7.4, cd: 1.3, prc: .6, adv: '고루 강함', pas: '보스도 무리도 고루 잘 잡아요. 총알이 뒤에 선 적까지 꿰뚫어요' },
  chro: { name: '시간술사', wpn: '시계 지팡이', atk: 1.65, hp: 1.25, def: 1, range: 7, cd: 1.35, haste: 25, slo: 40, adv: '스킬 빠르게', pas: '살아 있는 동안 동료들의 스킬이 25% 빨리 돌아와요. 기본 공격이 적을 자주 느리게 해요' }
};
const SLOTS = ['weapon', 'helm', 'armor', 'ring'];
const SLOT = { weapon: '무기', helm: '투구', armor: '갑옷', ring: '장신구' };
const RAR = [
  { n: '일반', c: '#8b95a5', m: 1, lines: 0, w: 58 }, { n: '고급', c: '#3fae5a', m: 1.25, lines: 1, w: 27 },
  { n: '희귀', c: '#3b86f0', m: 1.5, lines: 2, w: 11.5 }, { n: '영웅', c: '#a254ec', m: 1.85, lines: 3, w: 3 }, { n: '전설', c: '#f39a1f', m: 2.3, lines: 4, w: .5 }];
const TIER = ['나무', '구리', '강철', '은빛', '수정', '용암', '서리', '용비늘', '태양', '달빛', '별빛', '심연'];
const TCOL = ['#b98a55', '#d9824a', '#a9b8cc', '#dfe8f5', '#5fd6e8', '#f0603a', '#9cd4ff', '#4fb57a', '#ffc93d', '#b9a4f5', '#ff8fd0', '#6d4bd8'];
/* 직업 x 부위 x 형태(레벨마다 돌아감) 이름 */
const NOUN = {
  tank: { weapon: ['기사검', '대검', '전투도끼', '철퇴'], helm: ['투구', '뿔투구', '대투구', '날개투구'], armor: ['흉갑', '판금갑옷', '가시갑옷', '성채갑옷'], ring: ['망토', '깃발 망토', '갈기 망토', '용날개 망토'] },
  heal: { weapon: ['치유봉', '고리 지팡이', '꽃 지팡이', '해돋이 지팡이'], helm: ['머리띠', '사제 두건', '후광관', '화관'], armor: ['사제복', '순례복', '은총 예복', '성녀 예복'], ring: ['작은 날개', '천사 날개', '꽃잎 날개', '빛의 고리'] },
  bow: { weapon: ['단궁', '곡궁', '칼날활', '날개활'], helm: ['깃털모자', '추적자 두건', '바람 머리띠', '사슴뿔 관'], armor: ['사냥 조끼', '추적자 옷', '바람 옷', '매 깃털옷'], ring: ['화살통', '쌍둥이 화살통', '덩굴 화살통', '매발톱 화살통'] },
  mage: { weapon: ['마법봉', '초승달 지팡이', '결정 지팡이', '세별 지팡이'], helm: ['고깔모자', '별 모자', '현자 두건', '마도 왕관'], armor: ['로브', '띠무늬 로브', '현자 로브', '마도 로브'], ring: ['보주', '쌍둥이 보주', '마도서', '별 고리'] },
  rogue: { weapon: ['단검', '쌍칼날', '초승 낫', '톱니 비수'], helm: ['복면', '까마귀 두건', '여우 가면', '그림자 관'], armor: ['가죽옷', '밤도둑 옷', '비늘 야행복', '그림자 옷'], ring: ['목도리', '쌍갈래 목도리', '박쥐 망토', '표창 띠'] },
  drag: { weapon: ['장창', '미늘창', '삼지창', '용아창'], helm: ['용기사 투구', '용뿔 투구', '용머리 투구', '비룡 관'], armor: ['비늘 흉갑', '용린갑', '용골 갑옷', '용왕 갑주'], ring: ['어린 용날개', '비룡 날개', '화룡 날개', '용의 꼬리'] },
  gun: { weapon: ['장총', '나팔총', '쌍열총', '톱니포'], helm: ['챙모자', '삼각모', '고글 두건', '강철 모자'], armor: ['총잡이 조끼', '긴 외투', '화약 외투', '철갑 외투'], ring: ['탄띠', '화약통', '보급 배낭', '증기 배낭'] },
  chro: { weapon: ['시계 지팡이', '모래시계 지팡이', '톱니 지팡이', '추 지팡이'], helm: ['점술 모자', '시계 관', '톱니 두건', '성반 관'], armor: ['수습 예복', '태엽 예복', '시간 예복', '영원 예복'], ring: ['회중시계', '모래시계', '톱니바퀴', '쌍둥이 시계'] }
};
const EPI = ['', '정교한 ', '빛나는 ', '영웅의 '], LEG = { tank: '불멸의 ', heal: '여신의 ', bow: '폭풍의 ', mage: '대현자의 ', rogue: '그림자왕의 ', drag: '용왕의 ', gun: '천둥의 ', chro: '영원의 ' };
/* 직업마다 다른 기본 능력치. 합친 가치는 부위별로 비슷하다. */
const BASE = {
  tank: { weapon: { atk: 7.4, def: 1.2 }, helm: { hp: 45, def: 1.6 }, armor: { hp: 70, def: 3.8 }, ring: { atk: 1, hp: 40, def: 1.6 } },
  heal: { weapon: { atk: 7.2, hp: 10 }, helm: { hp: 50, def: 1.1 }, armor: { hp: 78, def: 2.8 }, ring: { atk: 3, hp: 36 } },
  bow: { weapon: { atk: 8 }, helm: { atk: 1.5, hp: 36, def: 1 }, armor: { atk: 1.8, hp: 62, def: 2.6 }, ring: { atk: 4.8, hp: 18 } },
  mage: { weapon: { atk: 8.2 }, helm: { atk: 2.1, hp: 31, def: .9 }, armor: { atk: 2.5, hp: 59, def: 2.2 }, ring: { atk: 5.1, hp: 14 } },
  rogue: { weapon: { atk: 8.3 }, helm: { atk: 1.8, hp: 34, def: 1 }, armor: { atk: 2.2, hp: 62, def: 2.3 }, ring: { atk: 5, hp: 16 } },
  drag: { weapon: { atk: 7.8, hp: 8 }, helm: { hp: 46, def: 1.5 }, armor: { atk: 1, hp: 68, def: 3.3 }, ring: { atk: 3.2, hp: 32, def: .6 } },
  gun: { weapon: { atk: 8.4 }, helm: { atk: 1.8, hp: 34, def: 1 }, armor: { atk: 2.2, hp: 61, def: 2.4 }, ring: { atk: 5, hp: 16 } },
  chro: { weapon: { atk: 7.8, hp: 6 }, helm: { atk: 1.2, hp: 38, def: 1 }, armor: { atk: 1.4, hp: 68, def: 2.5 }, ring: { atk: 4, hp: 26 } }
};
/* 희귀 이상에 붙는 고유 효과 */
const INN = { tank: { weapon: 'ls', helm: 'hp', armor: 'def', ring: 'cdr' }, heal: { weapon: 'cdr', helm: 'hp', armor: 'def', ring: 'spd' }, bow: { weapon: 'cri', helm: 'spd', armor: 'atk', ring: 'crd' }, mage: { weapon: 'crd', helm: 'cdr', armor: 'hp', ring: 'atk' }, rogue: { weapon: 'cri', helm: 'spd', armor: 'ls', ring: 'crd' }, drag: { weapon: 'atk', helm: 'def', armor: 'hp', ring: 'cdr' }, gun: { weapon: 'crd', helm: 'cri', armor: 'hp', ring: 'atk' }, chro: { weapon: 'cdr', helm: 'spd', armor: 'hp', ring: 'cri' } };
const INM = [0, 0, .4, .7, 1.1];
const OPT = {
  atk: ['공격력', 15], hp: ['체력', 15], def: ['방어력', 20], cri: ['치명타 확률', 8], crd: ['치명타 피해', 30],
  spd: ['공격 속도', 10], ls: ['흡혈', 3], cdr: ['스킬 대기 감소', 8], exp: ['경험치', 10], mat: ['재료 획득', 12]
};
/* 능력 부여 수치 배율: 장비 레벨과 등급이 높을수록 같은 '최상'이어도 더 크다 */
const OPQ = [.6, .7, .85, 1, 1.25], optMul = it => OPQ[it.q] * Math.min(2, .7 + .06 * it.t), optMax = (k, it) => Math.max(.1, Math.round(OPT[k][1] * optMul(it) * 10) / 10);
const OPTK = Object.keys(OPT), OPTCAP = { cri: 80, spd: 100, ls: 15, cdr: 50 };
const GRADE = [['하', 50, .2], ['중', 31, .4], ['상', 14, .6], ['최상', 5, .8]];
const OK = [100, 95, 90, 82, 74, 62, 54, 46, 38, 32, 27, 22, 17, 13, 9];
const BOOM = [0, 0, 0, 0, 0, 3, 5, 7, 10, 12, 15, 18, 21, 24, 27];
const MAXP = 15, BAG = 80, AREA = 10;
/* kind: 몸 모양, r: 원거리 */
const THEMES = [
  { n: '초록 숲', mon: [['잎새 젤리', 'slime', '#6fd65a'], ['뿔멧돼지', 'beast', '#a9714a'], ['꼬마 덩굴', 'plant', '#4ca85a', 1]], boss: ['고목 거인', 'golem', '#8a6a45'] },
  { n: '메아리 동굴', mon: [['동굴 박쥐', 'bat', '#9a62e0', 1], ['돌멩이 병정', 'golem', '#a39d95'], ['이끼 젤리', 'slime', '#4fb59a']], boss: ['바위 군주', 'golem', '#7b8494'] },
  { n: '노을 사막', mon: [['모래 도마뱀', 'beast', '#e0a94a'], ['가시 선인장', 'plant', '#5fae62', 1], ['모래 젤리', 'slime', '#f0c46a']], boss: ['황금 골렘', 'golem', '#f2b632'] },
  { n: '하얀 설원', mon: [['눈뭉치', 'slime', '#e8f4ff'], ['서리 늑대', 'beast', '#8fb4dc'], ['얼음 박쥐', 'bat', '#7fd0f0', 1]], boss: ['빙하 거인', 'golem', '#9adcf5'] },
  { n: '불타는 협곡', mon: [['불꽃 젤리', 'slime', '#ff7a3a'], ['재투성이 개', 'beast', '#5a4648'], ['불씨 유령', 'ghost', '#ffb04a', 1]], boss: ['용암 거인', 'golem', '#d8442e'] },
  { n: '수정 심연', mon: [['떠도는 유령', 'ghost', '#b9c4ff', 1], ['수정 병정', 'golem', '#7f6be8'], ['그림자 박쥐', 'bat', '#4d3a86', 1]], boss: ['심연의 왕', 'golem', '#5a35b8'] },
  { n: '천공 왕국', mon: [['구름 젤리', 'slime', '#d8e8ff'], ['바람 늑대', 'beast', '#9ab4e8'], ['번개 박쥐', 'bat', '#f0c83a', 1]], boss: ['폭풍의 천왕', 'golem', '#6f93dc'] },
  { n: '태엽 도시', mon: [['태엽 병정', 'golem', '#c08a4a'], ['고철 사냥개', 'beast', '#8a8490'], ['증기 유령', 'ghost', '#d8d0c8', 1]], boss: ['태엽 군주', 'golem', '#b0703a'] },
  { n: '산호 바다', mon: [['해파리 젤리', 'slime', '#8ad8f0'], ['소라 병정', 'golem', '#e8a08a'], ['밤바다 가오리', 'bat', '#4a7ac8', 1]], boss: ['심해 군주', 'golem', '#3f6ac0'] },
  { n: '과자 왕국', mon: [['딸기 푸딩', 'slime', '#ff8ab0'], ['쿠키 병정', 'golem', '#c8864a'], ['솜사탕 유령', 'ghost', '#ffc8f0', 1]], boss: ['과자 여왕', 'golem', '#ff9ac8'] },
  { n: '유령 마을', mon: [['꼬마 호박', 'slime', '#f08a2a'], ['그림자 고양이', 'beast', '#3a3248'], ['촛불 유령', 'ghost', '#c8ffd0', 1]], boss: ['호박 대왕', 'golem', '#e8741a'] },
  { n: '고대 정글', mon: [['꼬마 공룡', 'beast', '#5ab84a'], ['식인 꽃', 'plant', '#c84a7a', 1], ['이끼 석상', 'golem', '#7a9a6a']], boss: ['태고의 용왕', 'golem', '#4a9a4a'] },
  { n: '달빛 기와성', mon: [['꼬마 도깨비불', 'ghost', '#6ab8ff', 1], ['복주머니 젤리', 'slime', '#e84a5a'], ['장승 병정', 'golem', '#a8704a']], boss: ['도깨비 대왕', 'golem', '#3f6ac8'] },
  { n: '별빛 기지', mon: [['초록 외계 젤리', 'slime', '#5ae88a'], ['정찰 비행정', 'bat', '#b0bcd8', 1], ['로봇 개', 'beast', '#d8dce8']], boss: ['은하 함장', 'golem', '#5a6ac0'] },
  { n: '장난감 나라', mon: [['태엽 생쥐', 'beast', '#b8a0d8'], ['블록 병정', 'golem', '#e8b83a'], ['풍선 유령', 'ghost', '#ff8ac0', 1]], boss: ['곰인형 대장', 'golem', '#c0824e'] },
  { n: '신들의 정원', mon: [['황금 새끼 사자', 'beast', '#f0c860'], ['천상의 꽃', 'plant', '#f0a0d8', 1], ['대리석 파수병', 'golem', '#ece4d4']], boss: ['태초의 신', 'golem', '#f4ead0'] },
  { n: '요정 버섯숲', mon: [['꼬마 버섯', 'slime', '#f0708a'], ['장난꾸러기 요정', 'bat', '#7ae8b8'], ['가시 장미', 'plant', '#d84a9a', 1]], boss: ['요정 여왕', 'golem', '#b07ae8'] },
  { n: '해적 섬', mon: [['선창 쥐', 'beast', '#8a746a'], ['술통 병정', 'golem', '#b0703c'], ['유령 선원', 'ghost', '#7ae0c0', 1]], boss: ['해골 선장', 'golem', '#e8dcc0'] },
  { n: '네온 도시', mon: [['형광 젤리', 'slime', '#3ae8d8'], ['감시 드론', 'bat', '#ff6ac8', 1], ['경비 로봇', 'golem', '#7a88b8']], boss: ['기계 황제', 'golem', '#4a4a8a'] },
  { n: '이야기 도서관', mon: [['잉크 방울', 'slime', '#4a4a9a'], ['종이 호랑이', 'beast', '#f0d8a0'], ['날아다니는 책', 'bat', '#c8643a', 1]], boss: ['금서의 마왕', 'golem', '#5a2a5a'] }
];

const rnd = Math.random, pickW = (a, w) => { let s = 0; for (const x of a) s += w(x); let r = rnd() * s; for (let i = 0; i < a.length; i++) { r -= w(a[i]); if (r < 0) return i } return a.length - 1 };
const mlv = s => 1 + Math.floor((s - 1) / 2);
const tierOf = s => Math.floor((s - 1) / AREA);
const tierLv = t => t ? t * 5 : 1;
const theme = s => THEMES[tierOf(s) % THEMES.length];
const stageName = s => (tierOf(s) + 1) + '-' + ((s - 1) % AREA + 1);
/* 성장 곡선. it 장비 레벨마다, lv 캐릭터 레벨마다, p·q 강화 단계, m 등급 배수. OLDG 는 2.16까지의 값으로, 그때부터 하던 저장을 옮길 때만 쓴다 */
const OLDG = { it: 1.1, lv: 1.055, p: .08, q: .006, m: [1, 1.25, 1.6, 2.1, 2.8] }, NEWG = { it: 1.05, lv: 1.03, p: .05, q: .003, m: RAR.map(r => r.m) };
let GR = NEWG;
const plusMul = p => 1 + GR.p * p + GR.q * p * p;

function fresh() {
  const eq = {}; ROLES.forEach(r => { eq[r] = {}; SLOTS.forEach(s => eq[r][s] = null) });
  const sk = {}; ROLES.forEach(r => sk[r] = [SLIST[r][0].id]);
  const hs = {}; ROLES.forEach(r => hs[r] = { lv: 1, exp: 0, job: 0, free: 0 });
  return { v: 1, bal: 4, sk, hs, sq: ['tank', 'bow'], met: ['tank', 'bow'], all4: 0, lv: 1, stage: 1, stones: 0, dust: 0, bag: [], eq, nid: 1, dry: 0, tower: 0, twn: 0, tt: 0, sp: 0, htn: 0, ns: [], kps: 0, wps: 0, hr: 0, kills: 0, broken: 0, t: Date.now(), set: { auto: -1, gear: 1, safe: 0, snd: 1, shadow: 1 } };
}
/* 지금까지 함께하는 캐릭터. all4: 네 명으로 시작했던 옛 저장은 그 넷을 그대로 쓴다. kept: 합류가 늦춰지기 전에 이미 함께하던 동료 */
const isOpen = (S, r) => S.stage >= OPEN[r] || !!S.all4 && ROLE4.includes(r) || !!S.kept && S.kept.includes(r), opened = S => ROLES.filter(r => isOpen(S, r)), lvOf = (S, r) => S.hs[r].lv;
/* 넣기·빼기. at: 꽉 찼을 때 대신 뺄 캐릭터 */
function setSquad(S, r, at) {
  if (!isOpen(S, r)) return false; const i = S.sq.indexOf(r); if (i >= 0) { if (S.sq.length < 2) return false; S.sq.splice(i, 1); return true }
  if (at && S.sq.includes(at)) S.sq[S.sq.indexOf(at)] = r; else if (S.sq.length < SQUAD) S.sq.push(r); else return false; return true;
}
const tierName = t => TIER[t % TIER.length] + (t >= TIER.length ? ' ' + (Math.floor(t / TIER.length) + 1) + '식' : '');
const innate = it => INM[it.q] ? { k: INN[it.r][it.s], v: Math.round(OPT[INN[it.r][it.s]][1] * INM[it.q] * 10) / 10 } : null;
const itemName = it => (it.q === 4 ? LEG[it.r] : EPI[it.q]) + tierName(it.t) + ' ' + NOUN[it.r][it.s][it.t % 12 % 4] + (it.p ? ' +' + it.p : '');
function itemStats(it, p = it.p) {
  const q = Math.pow(GR.it, tierLv(it.t) - 1) * GR.m[it.q] * plusMul(p);
  const b = BASE[it.r][it.s], o = {}; for (const k in b) o[k] = b[k] * q; return o;
}
function score(it) {
  if (!it) return 0;
  const b = itemStats(it); let o = 0; it.o.forEach(l => o += l.v / OPT[l.k][1] * (l.k === 'exp' || l.k === 'mat' ? .04 : .09)); const n = innate(it); if (n) o += n.v / OPT[n.k][1] * .09;
  return ((b.atk || 0) * 10 + (b.hp || 0) + (b.def || 0) * 10) * (1 + o);
}
const reinCost = it => Math.ceil((3 + it.t * 2) * (1.4 + it.p * 1.1 + it.p * it.p * .15));
/* 능력 줄 l: k 종류, g 등급, v 수치, x 잠금(다시 뽑아도 그대로). 잠근 줄마다 비용이 두 배가 된다. it.b 는 떨어질 때부터 붙어 있던 기본 능력 */
const locks = it => it.o.filter(l => l.x).length, lockMax = it => Math.max(0, Math.min(RAR[it.q].lines, it.o.length) - 1);
const enchCost = it => Math.ceil((8 + it.t * 5) * (.5 + it.q * .6)) * Math.pow(2, locks(it));
const paid = it => !!it.o.length && !it.b; // 직접 능력을 부여한 장비
const rollLine = (it, k, g) => ({ k, g, v: Math.max(.1, Math.round(OPT[k][1] * optMul(it) * (GRADE[g][2] + rnd() * .2) * 10) / 10) });
function basic(it) { // 처음부터 붙는 기본 능력: 줄은 다 차 있고 모두 가장 낮은 등급
  const ks = OPTK.slice(); it.o = Array.from({ length: RAR[it.q].lines }, () => rollLine(it, ks.splice(Math.floor(rnd() * ks.length), 1)[0], 0)); if (it.o.length) it.b = 1; return it;
}
function lockLine(S, id, i) { const it = find(S, id), l = it && it.o[i]; if (!l) return false; if (l.x) { delete l.x; return true } if (locks(it) >= lockMax(it)) return false; l.x = 1; return true }
const scrap = it => ({ stones: Math.ceil((1 + it.t * .7) * (it.q + 1) + it.p * (1 + it.t * .5)), dust: Math.ceil((1 + it.t * .6) * (it.q * .8 + .5)) });

/* 분해: 강화에 실제로 쓴 강화석(u)의 절반을 돌려받는다. 터졌을 때는 scrap만 남는다. */
const refund = it => it.p ? Math.floor((it.u || 0) / 2) : 0;
const salvage = it => { const m = scrap(it.p ? { ...it, p: 0 } : it); return { stones: m.stones + refund(it), dust: m.dust } };
/* 기록이 없는 옛 장비: 1.8까지의 비용에 평균 시도 횟수를 곱해 어림한다 */
const guessSpent = it => { let n = 0; for (let p = 0; p < it.p; p++) n += Math.ceil((1 + it.t * .8) * (2 + p * 1.5)) * 100 / OK[p]; return Math.round(n) };

/* 장비 주인은 함께하는 캐릭터 중에서만. 쉬는 캐릭터는 절반 확률. 재질은 주인이 낄 수 있는 것보다 한 단계 위까지만 나온다 */
function makeItem(S, t, luck = 0) {
  const op = opened(S), r = op[pickW(op, x => S.sq.includes(x) ? 1 : RDROP)]; t = Math.min(t, Math.floor(lvOf(S, r) / 5) + (rnd() < .3 ? 1 : 0));
  const s = SLOTS[Math.floor(rnd() * 4)];
  const q = pickW(RAR, x => x.w * (RAR.indexOf(x) >= 2 ? 1 + luck : 1));
  return basic({ id: S.nid++, s, r, t, q, p: 0, o: [], n: 1, k: 0 });
}
const equipped = S => ROLES.flatMap(r => SLOTS.map(s => S.eq[r][s]).filter(Boolean));
const find = (S, id) => S.bag.find(i => i.id === id) || equipped(S).find(i => i.id === id);
const owner = (S, id) => ROLES.find(r => SLOTS.some(s => S.eq[r][s] && S.eq[r][s].id === id));
function gain(S, m) { S.stones += m.stones; S.dust += m.dust }
/* 알아서 챙기기(set.gear): 더 좋은 장비는 바로 끼우고, 남는 장비는 분해한다.
   잠근 것, 영웅·전설, 레벨이 모자라 아직 못 끼는 더 좋은 장비는 남긴다 */
/* a 가 b 보다 좋은가: 레벨과 등급이 모두 같거나 높고 하나라도 높으면 강화와 상관없이 a.
   등급이 낮은 a 는 한 등급 아래이면서 5레벨 이상 높고 능력치도 나을 때만. 두 등급 이상 낮으면 레벨이 아무리 높아도 안 바꾼다.
   등급이 높고 레벨이 낮은 a 는 능력치로 */
const over = (a, b) => a.t >= b.t && a.q >= b.q && (a.t > b.t || a.q > b.q);
/* 견줄 때 쓰는 능력치: 강화가 같으면 한 등급 낮고 5레벨 높은 쪽이 이기도록 등급마다 조금 더한다 */
const worth = i => i ? score(i) * Math.pow(1.04, 4 - i.q) : 0;
const better = (a, b) => !b || over(a, b) || !over(b, a) && (a.q >= b.q || b.q - a.q === 1 && a.t > b.t) && worth(a) > worth(b);
const spare = (S, i) => !i.k && i.q < 3 && !!S.eq[i.r][i.s] && !better(i, S.eq[i.r][i.s]);
function tidy(S) { const n = autoEquip(S), m = dismantle(S, S.bag.filter(i => spare(S, i)).map(i => i.id)); return { n, k: m.n } }
/* 가방에 넣기. 자동 분해 등급이거나 가방이 꽉 차면 재료로 바뀐다. */
function addItem(S, it) {
  const up = tierLv(it.t) <= lvOf(S, it.r) && better(it, S.eq[it.r][it.s]);
  if (S.set.gear) {
    if (up) { const old = S.eq[it.r][it.s]; it.n = 0; it.w = 1; S.eq[it.r][it.s] = it; if (!old) return 'wear'; if (spare(S, old)) { gain(S, salvage(old)); return 'wear' } it = old; it.n = 0 }
    else if (spare(S, it)) { gain(S, scrap(it)); return 'scrap' }
  }
  if (it.q <= S.set.auto && !up) { gain(S, scrap(it)); return 'scrap' }
  S.bag.push(it);
  if (S.bag.length > BAG) {
    const c = S.bag.filter(i => !i.k && !i.p && !paid(i) && i.q < 3).sort((a, b) => score(a) - score(b))[0] || S.set.gear && S.bag.filter(i => !i.k && S.eq[i.r][i.s] && !better(i, S.eq[i.r][i.s])).sort((a, b) => score(a) - score(b))[0] || it;
    S.bag.splice(S.bag.indexOf(c), 1); gain(S, salvage(c)); if (c === it && !(S.set.gear && better)) return 'scrap';
  }
  return S.set.gear && better ? 'wear' : 'bag';
}
function dismantle(S, ids) {
  const m = { stones: 0, dust: 0, n: 0 };
  S.bag = S.bag.filter(i => { if (!ids.includes(i.id) || i.k) return true; const x = salvage(i); m.stones += x.stones; m.dust += x.dust; m.n++; return false });
  gain(S, m); return m;
}
function canWear(S, it, r) { return tierLv(it.t) <= lvOf(S, r) && it.r === r && isOpen(S, r) }
function equip(S, id, r) {
  const i = S.bag.findIndex(x => x.id === id); if (i < 0) return false;
  const it = S.bag[i]; if (!canWear(S, it, r)) return false;
  const old = S.eq[r][it.s]; it.n = 0; delete it.w; S.eq[r][it.s] = it;
  if (old) S.bag[i] = old; else S.bag.splice(i, 1);
  return true;
}
function autoEquip(S) {
  let n = 0;
  SLOTS.forEach(s => {
    ROLES.forEach(r => {
      const old = S.eq[r][s], w = S.bag.filter(i => i.s === s && i.r === r && tierLv(i.t) <= lvOf(S, r)).concat(old || []);
      const all = w.filter(i => !w.some(o => over(o, i))).sort((a, b) => worth(b) - worth(a));
      let it = old; for (let k = 0; k < 50; k++) { const b = all.find(i => i !== it && better(i, it)); if (!b) break; it = b }
      if (it === old) return;
      S.bag = S.bag.filter(i => i !== it); if (old) S.bag.push(old); it.n = 0; it.w = 1; S.eq[r][s] = it; n++;
    });
  });
  return n;
}
/* 저절로 끼웠는데 장비 탭에서 아직 안 본 장비(w) */
const newWorn = (S, r) => (r ? [r] : ROLES).flatMap(q => isOpen(S, q) ? SLOTS.map(s => S.eq[q][s]).filter(i => i && i.w) : []);
function removeItem(S, id) {
  S.bag = S.bag.filter(i => i.id !== id);
  ROLES.forEach(r => SLOTS.forEach(s => { if (S.eq[r][s] && S.eq[r][s].id === id) S.eq[r][s] = null }));
}
/* 자체 강화: ok 성공 / keep 유지 / boom 파괴 / poor 재료 부족 / max */
const SAFE = 5; // 안전 강화: 비용이 다섯 배인 대신 터지지 않는다
const safeOn = (S, it) => !!S.set.safe && BOOM[it.p] > 0;
const upCost = (S, it) => reinCost(it) * (safeOn(S, it) ? SAFE : 1);
function reinforce(S, id, roll = rnd() * 100) {
  const it = find(S, id); if (!it) return 'none'; if (it.p >= MAXP) return 'max';
  const c = upCost(S, it), safe = safeOn(S, it); if (S.stones < c) return 'poor';
  S.stones -= c; it.u = (it.u || 0) + c;
  if (roll < OK[it.p]) { it.p++; return 'ok' }
  if (!safe && roll >= 100 - BOOM[it.p]) { gain(S, scrap(it)); removeItem(S, id); S.broken++; return 'boom' }
  return 'keep';
}
/* 낀 장비 모두 강화: 터질 일이 없는 단계까지만, 낮은 것부터(전투에 나간 동료 먼저) 강화석이 되는 만큼 올린다 */
const SAFEP = BOOM.findIndex(x => x > 0), upList = S => equipped(S).filter(i => isOpen(S, i.r) && i.p < SAFEP);
function upAll(S) {
  const m = { n: 0, up: 0, stones: S.stones };
  for (;;) { const it = upList(S).filter(i => reinCost(i) <= S.stones).sort((a, b) => S.sq.includes(b.r) - S.sq.includes(a.r) || a.p - b.p || (b.s === 'weapon') - (a.s === 'weapon'))[0]; if (!it) break; m.n++; if (reinforce(S, it.id) === 'ok') m.up++ }
  m.stones -= S.stones; return m;
}
/* 능력 부여: 잠근 줄은 두고 나머지를 새로 뽑아 후보(c)로 둔다. 붙은 능력이 없으면 바로 적용. */
function enchant(S, id) {
  const it = find(S, id); if (!it || !RAR[it.q].lines) return 'none'; const c = enchCost(it); if (S.dust < c) return 'poor';
  S.dust -= c; const N = RAR[it.q].lines, o = Array(N).fill(null), far = [];
  it.o.forEach((l, i) => { if (!l.x) return; if (i < N) o[i] = { ...l }; else far.push({ ...l }) }); far.forEach(l => { const i = o.indexOf(null); if (i >= 0) o[i] = l });
  const ks = OPTK.filter(k => !o.some(l => l && l.k === k));
  for (let i = 0; i < N; i++) if (!o[i]) o[i] = rollLine(it, ks.splice(Math.floor(rnd() * ks.length), 1)[0], pickW(GRADE, x => x[1]));
  if (it.o.length) { it.c = o; return 'choose' } it.o = o; return 'ok';
}
function choose(S, id, take) { const it = find(S, id); if (it && it.c) { if (take) { it.o = it.c; delete it.b } delete it.c } }

/* 직업마다 다른 장점: 클래스별 [대장·보스에게 주는 피해, 일반 괴물에게 주는 피해] 배수. 모두 합친 힘은 비슷하고 잘하는 상대만 다르다 */
const EDGE = { bow: [[1.5, 1.4], [1.9, 1.2], [1.6, 1.5]], mage: [[.75, 1.5], [1.1, 1.7], [1.25, 1.3]], rogue: [[1.05, .75], [.88, .98], [1.08, .85]], drag: [[.9, .85], [.85, .5], [.8, 1]], gun: [[.95, .7], [.9, 1.1], [.75, 1.1]], chro: [[1.15, 1.05], [1.45, 1.05], [.9, .8]] }, edge = (S, r) => (EDGE[r] || [])[clsOf(S, r)] || [1, 1];
/* 무한의 탑: 깬 층수 S.tower. 열 층마다 모두의 공격력·체력 +1% */
/* 한 번 열린 탑(twn, htn: 열렸다고 알린 적 있음)은 다시 잠그지 않는다 */
const TOWER_OPEN = 31, towerUp = S => Math.floor((S.tower || 0) / 10), towerOpen = S => S.stage >= TOWER_OPEN || S.tower > 0 || !!S.twn;
function heroStats(S, r) {
  const R = ROLE[r], f = Math.pow(GR.lv, lvOf(S, r) - 1), a = { atk: 8 * f, hp: 95 * f, def: 4 * f }, jb = (1 + JOB.BONUS[S.hs[r].job] / 100) * (1 + towerUp(S) / 100), o = {}; OPTK.forEach(k => o[k] = 0);
  SLOTS.forEach(s => { const it = S.eq[r][s]; if (!it) return; const b = itemStats(it); for (const k in b) a[k] += b[k]; it.o.forEach(l => o[l.k] += l.v); const u = innate(it); if (u) o[u.k] += u.v });
  for (const k in OPTCAP) o[k] = Math.min(OPTCAP[k], o[k]);
  const p = passive(S, r), P = k => p[k] || 0;
  const ci = clsInfo(S, r), st = { eg: edge(S, r), at: ci && ci.A, ps: p, atk: a.atk * R.atk * jb * (1 + (o.atk + P('atk')) / 100), hp: a.hp * R.hp * jb * (1 + (o.hp + P('hp')) / 100), def: a.def * R.def * (1 + (o.def + P('def')) / 100), cri: 5 + o.cri + (R.cri || 0) + P('cri'), crd: 150 + o.crd + P('crd'), spd: 1 + (o.spd + P('spd')) / 100, ls: (o.ls + P('ls')) / 100, cdr: 1 - (o.cdr + P('cdr')) / 100, exp: o.exp, mat: o.mat };
  st.power = Math.round((st.atk * 10 * st.spd * (1 + st.cri / 100 * (st.crd / 100 - 1)) + st.hp * .5 + st.def * 5));
  return st;
}
/* 2.16까지 하던 저장: 줄어든 능력치만큼 그 자리의 괴물도 약하게(ez) 해서 이어 하게 한다. 100 스테이지에 걸쳐 제 난이도로 돌아온다 */
const ease = (S, s) => { const z = S && S.ez; if (!z) return [1, 1]; const k = Math.max(0, Math.min(1, 1 - (s - z.s) / 100)); return [Math.pow(z.h, k), Math.pow(z.a, k)] };
const SOFT = .8, SWAPC = [2000, 2000];
const oldG = s => Math.pow(1.058, s - 1) * (1 + Math.min(s - 1, 12) * .012 + 1.15 * Math.min(1, (s - 1) / 8) * Math.max(0, Math.min(1, (60 - s) / 48))) * (s < 11 ? .74 : s < 21 ? .88 : 1);
function easeFor(S) {
  const sum = () => S.sq.reduce((a, r) => { const h = heroStats(S, r); return [a[0] + h.atk, a[1] + h.hp] }, [0, 0]); let o; GR = OLDG; try { o = sum() } finally { GR = NEWG }
  const n = sum(), g = Battle.stat(S.stage, 0, 0).hp / 36 / oldG(S.stage), f = i => Math.max(.02, Math.min(1, n[i] / o[i] / g)); return { s: S.stage, h: f(0), a: f(1) };
}
const needExp = l => Math.round(1.75 * (l + 2) * (10 + 1.5 * Math.pow(l, 1.75)) * (1.35 + 1.25 * Math.exp(-l / 14)));
/* 배운 스킬은 빈 칸이 있으면 저절로 들어간다 */
/* 스킬은 레벨과 전직 차수를 모두 채워야 배운다. free: 전직이 생기기 전에 이미 도달한 레벨까지의 기본 스킬은 그대로 쓴다 */
const clsOf = (S, r) => S.hs[r].job ? S.hs[r].cl || 0 : 0, clsInfo = (S, r) => S.hs[r].job ? JOB.CLS[r][clsOf(S, r)] : null;
const lookOf = (S, r) => S.hs[r].job + clsOf(S, r) * 10; // 모습 번호
const jobSk = (r, t, cl) => SLIST[r].filter(k => k.jt === t && k.cl === cl), skList = (S, r) => SLIST[r].filter(k => k.cl === undefined || k.cl === clsOf(S, r)); // 한 갈래에서 볼 수 있는 스킬
const canUse = (S, k) => (k.cl === undefined || k.cl === clsOf(S, k.job)) && k.lv <= lvOf(S, k.job) && (k.jt <= S.hs[k.job].job || k.fx !== 'job' && k.lv <= S.hs[k.job].free);
const learned = (S, r) => SLIST[r].filter(k => canUse(S, k));
/* 배운 패시브의 효과를 모두 더한다 */
const passive = (S, r) => { const p = { au: {} }, ci = clsInfo(S, r); if (ci) for (const q in ci.ps || {}) p[q] = ci.ps[q]; learned(S, r).forEach(k => { for (const q in k.ps || {}) if (q === 'au') for (const a in k.ps.au) p.au[a] = (p.au[a] || 0) + k.ps.au[a]; else p[q] = (p[q] || 0) + k.ps[q] }); return p };
/* 주력기는 캐릭터마다 하나만 낀다. mainAt: 지금 낀 주력기의 칸(없으면 -1) */
const mainAt = (S, r) => S.sk[r].findIndex(id => SKILL[id].main);
function learn(S, r, had) { const n = learned(S, r).filter(k => !had.includes(k)); n.forEach(k => { if (!k.ps && S.sk[r].length < SMAX && !S.sk[r].includes(k.id) && !(k.main && mainAt(S, r) >= 0)) S.sk[r].push(k.id); if (!S.ns.includes(k.id)) S.ns.push(k.id) }); return n }
/* 새로 배웠는데 스킬 탭에서 아직 안 본 스킬. r 은 직업, ps 는 패시브만(1) 또는 쓰는 스킬만(0) */
const unseen = (S, r, ps) => S.ns.filter(id => { const k = SKILL[id]; return k && isOpen(S, k.job) && canUse(S, k) && (!r || k.job === r) && (ps === undefined || !!k.ps === !!ps) });
/* 전직: 다음 차수(없으면 0), 도전할 수 있는지, 이름 */
const nextJob = (S, r) => S.hs[r].job < 4 ? S.hs[r].job + 1 : 0, canTry = (S, r) => { const t = nextJob(S, r); return !!t && isOpen(S, r) && lvOf(S, r) >= JOB.CUT[t] }, jobName = (S, r) => JOB.nm(r, S.hs[r].job, S.hs[r].cl);
/* 전직시키고 새로 배운 스킬을 돌려준다. 주력기는 칸이 꽉 차 있으면 out 과 바꾸라고 알려 준다 */
function promote(S, r, cl) { // 1차 전직 때 고른 갈래(cl)가 끝까지 간다
  if (!canTry(S, r)) return null; const had = learned(S, r); if (!S.hs[r].job) S.hs[r].cl = JOB.CLS[r][cl] ? cl : 0; S.hs[r].job++; const n = learn(S, r, had), m = n.find(k => k.main), a = S.sk[r];
  const out = m && !a.includes(m.id) ? a.map(id => SKILL[id]).sort((x, y) => (y.main || 0) - (x.main || 0) || x.lv - y.lv)[0] : null; return { t: S.hs[r].job, sk: n, main: m, out };
}
/* 다른 갈래로 바꾸기: 레벨과 전직 차수는 그대로. 쓰던 전직 스킬은 같은 자리의 스킬로 바뀐다 */
const swapCost = (S, r) => { if (S.hs[r].fr) return { stones: 0, dust: 0 }; const m = Math.pow(1.06, lvOf(S, r) - 15) * JOB.SWAP[S.hs[r].job], q = x => { const z = Math.pow(10, Math.max(0, Math.floor(Math.log10(x)) - 1)); return Math.round(x / z) * z }; return { stones: q(SWAPC[0] * m), dust: q(SWAPC[1] * m) } };
function swapClass(S, r, cl) {
  const h = S.hs[r], c = swapCost(S, r); if (!h.job || !JOB.CLS[r][cl] || cl === clsOf(S, r) || S.stones < c.stones || S.dust < c.dust) return false;
  S.stones -= c.stones; S.dust -= c.dust; delete h.fr; h.cl = cl; const mv = id => SKILL[id].job !== r || SKILL[id].cl === undefined ? id : id.slice(0, 3) + (cl || ''); S.sk[r] = S.sk[r].map(mv); S.ns = S.ns.map(mv); return true;
}
function setSkill(S, id, at) { // 넣기·빼기. at 이 있으면 그 칸과 바꾼다
  const k = SKILL[id]; if (!k || k.ps || !canUse(S, k)) return false; const a = S.sk[k.job], i = a.indexOf(id);
  if (i >= 0) { a.splice(i, 1); return true } const m = k.main ? mainAt(S, k.job) : -1; if (m >= 0) a[m] = id; else if (at >= 0 && at < a.length) a[at] = id; else if (a.length < SMAX) a.push(id); else return false; return true;
}
/* 뒤처진 캐릭터 보정: 가장 높은 레벨보다 한 레벨 낮을 때마다 12%, 최대 400% 더 받는다 */
const catchUp = (S, r) => Math.min(4, .12 * Math.max(0, Math.max(...ROLES.map(q => S.hs[q].lv)) - S.hs[r].lv));
/* e: 전투에 나간 캐릭터가 받는 경험치(싸우다 쓰러져도 똑같이 받는다). 쉬는 캐릭터는 4분의 1. 레벨이 사냥터보다 높으면 저마다 덜 받는다 */
function addExp(S, e, stage = S.stage) {
  const ups = []; opened(S).forEach(r => {
    const h = S.hs[r], was = h.lv, had = learned(S, r); h.exp += e * (S.sq.includes(r) ? 1 : REST) * (1 + catchUp(S, r)) * Math.min(1, Math.pow(.93, h.lv - mlv(stage) - 6));
    while (h.exp >= needExp(h.lv)) { h.exp -= needExp(h.lv); h.lv++ } if (h.lv > was) ups.push({ r, lv: h.lv, sk: learn(S, r, had) })
  }); S.lv = Math.max(...ROLES.map(r => S.hs[r].lv)); return ups;
}
const partyOpt = (S, k) => S.sq.reduce((a, r) => a + SLOTS.reduce((b, s) => b + ((S.eq[r][s] && S.eq[r][s].o.find(l => l.k === k) || { v: 0 }).v), 0), 0) / 100;

/* 적 하나를 잡았을 때 보상 */
/* part: 못 잡은 괴물은 깎은 체력의 비율만큼만 준다 */
function reward(S, stage, rank, ev, part = 1) {
  const t = tierOf(stage), mat = 1 + partyOpt(S, 'mat'), k = [1, 4, 12][rank] * part * (1 + bonus(S)); if (part === 1) S.kills++;
  const am = c => { const x = c * k * (1 + t * .5) * mat; return Math.floor(x) + (rnd() < x % 1 ? 1 : 0) };
  if (rnd() < .6 || rank) S.stones += am(1.4);
  if (rnd() < .35 || rank) S.dust += am(1.1);
  const ups = addExp(S, (mlv(stage) + 2) * k * (1 + partyOpt(S, 'exp')), stage);
  if (ev) ups.forEach(u => ev.push({ e: 'level', ...u }));
  if (ups.length && S.set.gear) tidy(S);
  if (part === 1) S.dry++; let n = part < 1 ? (rnd() < part * [.07, .35, 1][rank] ? 1 : 0) : rank === 2 ? 2 : (rnd() < [.07, .35][rank] || S.dry > 24) ? 1 : 0;
  while (n--) { S.dry = 0; const it = makeItem(S, t, rank * .8), w = addItem(S, it); if (ev) ev.push({ e: 'drop', it, w }) }
}
/* 황금 괴물: 보통 라운드에 가끔 섞여 나온다. 재화를 한 번에 주고 장비 하나를 꼭 떨어뜨린다(높은 등급이 더 잘 나온다) */
const GOLD = { p: .025, hp: 2, x: 30, luck: 1.6, from: 5 };
function golden(S, stage, ev) {
  const t = tierOf(stage), k = GOLD.x * (1 + t * .5) * (1 + partyOpt(S, 'mat')) * (1 + bonus(S)), stones = Math.round(1.4 * k), dust = Math.round(1.1 * k), it = makeItem(S, t, GOLD.luck);
  gain(S, { stones, dust }); S.dry = 0; const w = addItem(S, it); if (ev) ev.push({ e: 'drop', it, w }, { e: 'gold', stones, dust });
}
/* 자리를 비운 동안의 보상: 최근 사냥 속도로 1시간까지는 떠날 때 켜 둔 배속 그대로, 그 뒤로는 1배의 절반, 모두 8시간까지.
   kps 는 초당 잡은 수, wps 는 대장과 보스를 보상만큼 여러 마리로 친 수. 게임 시간으로 잰 값이라 배속을 곱하면 된다 */
const REST_H = 1, REST_MAX = 8;
function offline(S, sec, sp = speedOf(S)) {
  sec = Math.min(sec, REST_MAX * 3600); const f = REST_H * 3600, T = Math.min(sec, f) * sp + Math.max(0, sec - f) * .5, n = Math.floor(T * S.kps), w = Math.floor(T * Math.max(S.kps, S.wps)); if (sec < 15 || n < 1) return null;
  const at = r => lvOf(S, r) + S.hs[r].exp / needExp(lvOf(S, r)), a = { st: S.stones, du: S.dust, lv: opened(S).map(r => [r, lvOf(S, r), at(r)]) }, ev = [];
  for (let i = 0; i < w; i++) reward(S, S.stage, 0, ev);
  const dr = ev.filter(e => e.e === 'drop');
  return { sec, n, sp, stones: S.stones - a.st, dust: S.dust - a.du, ups: a.lv.map(([r, l, p]) => ({ r, from: l, to: lvOf(S, r), pc: Math.floor((at(r) - p) * 100) })), items: dr.length,
    kept: dr.filter(e => find(S, e.it.id)).map(e => e.it).sort((x, y) => y.q - x.q || y.t - x.t) };
}

/* 전투 */
/* 일반 괴물 스킬: 몸 모양마다 하나. 맞붙고 몇 초 뒤부터, 한 번에 한 마리씩만 쓴다. 규칙은 보스 스킬과 같다 */
const MSK = {
  slime: { id: 'mhop', n: '점프 찍기', m: 'mHop', t: 'zone', r: 1.5, x: 1.3, slow: 1.5 },
  beast: { id: 'mrush', n: '돌진', m: 'mRush', t: 'one', x: 1.9 },
  bat: { id: 'mwave', n: '초음파', m: 'mWave', t: 'multi', ct: 2, x: .9, slow: 2, fl: .25 },
  plant: { id: 'mspit', n: '독 가시', m: 'mSpit', t: 'multi', ct: 2, x: .8, burn: .2, fl: .35 },
  ghost: { id: 'mhaunt', n: '도깨비불', m: 'mHaunt', t: 'rand', ht: 3, gap: .18, x: .65, fl: .4 },
  golem: { id: 'mquake', n: '땅 울림', m: 'mQuake', t: 'zone', r: 2.2, x: 1.2, stun: .5 }
};
const MFIRST = [1, 1.6], MNEXT = [6, 2.5], MGAP = .8; // 첫 스킬까지, 다음 스킬까지 [최소, 더해지는 무작위] 초, 다른 괴물과의 간격
/* 자리: 앞줄부터 순서대로 선다. MPOS 는 근접 캐릭터가 서는 곳(앞에서부터), LINE 은 화면에서 보이는 가로 자리 */
/* 배치: 탱커, 근거리, 원거리, 특수, 힐러 순서로 앞에서부터 저절로 선다. 원거리 클래스를 고른 암살자와 용기사는 원거리 줄로 간다 */
const POS = { rogue: [-1.2, 1.2], drag: [-1.2, -1.2], gun: [-1.9, -1.4], bow: [-1.7, -1.8], mage: [-1.8, 1.8], chro: [-2.1, 1.5], heal: [-2.3, .1] }, MPOS = [[.9, 0], [.2, 1.3], [-1.2, -1.3]], LINE = [1, -.65, -1.8, -3.05], ORDER = ['tank', 'rogue', 'drag', 'gun', 'bow', 'mage', 'chro', 'heal'];
const close = (S, r) => { if (!MELEE[r]) return false; const A = S && S.hs[r].job && (clsInfo(S, r) || {}).A; return !(A && A.range > 4) };
const formation = (sq, S) => { let m = 0; const k = r => { const i = ORDER.indexOf(r); return MELEE[r] && !close(S, r) ? 2 + i / 10 : i }; return sq.filter(r => ORDER.includes(r)).sort((a, b) => k(a) - k(b)).map((r, i) => { const c = close(S, r), [x, z] = c ? MPOS[m++] : i ? POS[r] : MPOS[0]; return { r, near: c, px: x, pz: z, sf: LINE[i] - x - (c && i ? .45 : 0) } }) };
/* 동작 시간표: [전체 길이(초), 타격·발사 순간(0~1)]. 화면 동작과 피해가 같은 표를 쓴다. */
const ACT = {
  tank: [.66, .5], heal: [.8, .5], bow: [.72, .62], mage: [.85, .56],
  rogue: [.5, .5], drag: [.8, .5], rogueT: [.7, .5], rogueD: [.75, .5], rogueS: [1.05, .22], rogueB: [.9, .45], dragD: [.95, .5], dragS: [1, .42], dragJ: [1.25, .6], dragT: [.9, .52], dragC: [1.05, .45], dragF: [1.35, .32],
  tankS: [1.05, .56], healS: [1.2, .5], bowS: [1.2, .5], mageS: [1.35, .52],
  tankB: [.8, .5], tankSpin: [1.05, .25], tankCry: [1, .45], tankDash: [.85, .5], tankX: [.95, .5], tankT: [.8, .5],
  healP: [.95, .5], bowP: [1, .62], bowR: [1.35, .22], bowB: [.9, .45], mageP: [1, .56], mageC: [1.15, .48],
  gun: [.85, .45], gunP: [1.05, .55], gunM: [.95, .3], gunJ: [1.3, .5], gunC: [.95, .45], chro: [.9, .55], chroT: [1.2, .5], chroM: [.85, .4],
  tankM: [.75, .3], rogueM: [.7, .25], dragM: [.8, .3], bowM: [.75, .35], healM: [.8, .45], mageM: [.8, .4], ultM: [1.4, .55], ultC: [1.5, .5],
  melee: [.8, .52], shoot: [.8, .52],
  bRoar: [1.4, .42], bRoot: [1.4, .5], bSpin: [1.8, .3], bRaise: [1.7, .5], bThrow: [1.5, .58], bJump: [1.6, .62], bGuard: [1.3, .5],
  mHop: [1.3, .6], mRush: [1.25, .52], mWave: [1.3, .5], mSpit: [1.25, .55], mHaunt: [1.5, .45], mQuake: [1.4, .56],
  bBeam: [2, .38], bBreath: [1.9, .38], bRush: [1.8, .28], bBlink: [1.7, .42], bCast: [1.8, .35], bSun: [2.1, .6]
};
/* 난이도 곡선. k: [스테이지, 세기] 사이를 부드럽게 잇는다(여기에 스테이지마다 5%가 더 붙는다). boss: 보스의 체력·공격력 배수.
   a: 공격력에만 더 곱하는 값. th: 지역마다 괴물 조합이 달라 생기는 차이를 메운다. wave: 라운드마다의 세기.
   재도전 보상: 같은 스테이지에서 질 때마다 bonus[0] 씩, 최대 bonus[1] 까지 더 받는다. 깨면 사라진다. 진 횟수는 S.grit 에 센다 */
const CURVE = { k: [[1, .75], [8, 1.9], [11, 2.37], [20, 2.95], [30, 2.95], [45, 2.65], [60, 2.2], [80, 2.3], [100, 2.2], [130, 1.8], [200, .7]], a: [[1, 1], [60, 1], [110, .85], [160, .85], [230, .6], [231, .6]], h: [[1, 1], [150, 1], [230, 1.3], [231, 1.3]],  th: [1, .96, 1, 1, 1, 1.03, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], wave: [.58, .84, 1.05, 1.13], boss: [5.6, 1.7], late: .3, bonus: [.06, .6] };
const shape = (s, K = CURVE.k) => { let i = 0; while (i < K.length - 2 && s >= K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return x * Math.pow(y / x, (s - a) / (b - a)) };
const lost = S => S.grit && S.grit.s === S.stage ? S.grit.n : 0, bonus = S => Math.min(CURVE.bonus[1], CURVE.bonus[0] * lost(S));
/* 막힌 판에서도 사냥 효율이 떨어지지 않게: 요즘 판을 깰 때의 사냥 속도(hr, 초당 일반 괴물 몇 마리분)를 기억해 두고,
   졌을 때 싸운 시간에 견줘 모자란 만큼을 WALL 배까지 채워 준다. HR0 은 아직 기록이 없을 때 */
const RW = [1, 4, 12], WALL = .7, HR0 = .45;
const WAVES = 4, LIMIT = 100, GAP = 1.5, BGAP = [4.2, 3.4]; // 보스 스킬 사이 쉬는 시간: 평소, 분노
class Battle {
  constructor(S) { this.S = S; this.ev = []; this.uid = 1; this.tries = 0; this.scroll = 0; this.waves = WAVES; this.limit = LIMIT; this.squad() }
  earn(n, w) { const S = this.S; this.gk = (this.gk || 0) + w; S.kills2 = (S.kills2 || 0) + n; S.kw = (S.kw || 0) + w }
  /* 스쿼드가 바뀌면 다시 줄을 세우고 그 스테이지를 처음부터 */
  /* 피해 기록: t 싸운 시간(초), h[직업][무엇] 실제로 깎은 체력. atk 기본 공격, burn 패시브 지속 피해, 그 밖은 스킬. heal[직업] 회복량. 저장하지 않는다 */
  /* 피해 기록. dm: 지금 스쿼드가 싸운 전부, rs: 최근 스테이지 셋(깬 판과 진 판 모두, 맨 앞이 지금 판) */
  zero() { this.dm = { t: 0, h: {}, heal: {} }; this.rs = [this.blank()] }
  blank() { return { t: 0, h: {}, heal: {}, hs: {} } }
  recent(r) { const o = { t: 0, h: {}, heal: 0, hs: {} }; this.rs.forEach(m => { o.t += m.t; o.heal += m.heal[r] || 0; ['h', 'hs'].forEach(q => { for (const k in m[q][r]) o[q][k] = (o[q][k] || 0) + m[q][r][k] }) }); return o }
  squad() { this.zero(); this.heroes = formation(this.S.sq, this.S).map(f => ({ id: this.uid++, side: 0, ...f, x: f.px, z: f.pz, hp: 1, max: 1, st: null })); this.start() }
  refresh(full) {
    this.heroes.forEach(h => { const k = full ? 1 : h.hp / h.max; h.st = heroStats(this.S, h.r); h.max = h.st.hp; h.hp = h.max * k; if (full) { h.dead = 0; h.cd = rnd() * .5; h.cds = {}; h.gap = .8 + rnd(); h.guard = 0; h.sh = 0; h.bf = []; h.busy = 0; h.combo = 0; h.stun = 0; h.slow = 0; h.burn = null; h.lst = 0 } this.S.sk[h.r].forEach((id, i) => { if (h.cds[id] === undefined) h.cds[id] = full ? SKILL[id].cd * (.25 + rnd() * .3) : SKILL[id].cd * .6 }); this.buffs(h, 0) });
  }
  /* 클래스를 바꿔 근거리와 원거리가 바뀌면 다음 판부터 자리도 바뀐다 */
  place() { const f = formation(this.heroes.map(h => h.r), this.S); this.heroes = f.map(p => Object.assign(this.heroes.find(h => h.r === p.r), p)) }
  /* 뒷줄이 앞으로 나올 수 있는 거리: 바로 앞 동료보다 많이 나오면 화면에서 겹치고 순서가 뒤집힌다 */
  step(h) { const i = this.heroes.indexOf(h), a = this.heroes.slice(0, i).reverse().find(u => !u.dead && !u.near); return a ? Math.min(1.5, Math.max(0, a.x - a.px) + .5) : 1.5 }
  start() { this.el = this.gk = 0; if (this.rs[0].t) this.rs = [this.blank(), ...this.rs].slice(0, 3); this.place(); this.rv = 0; this.mon = []; this.wave = 0; this.time = 0; this.fx = []; this.refresh(true); this.heroes.forEach(h => { h.x = h.px - 8; h.z = h.pz }); this.intro = 0; this.phase = 'march'; this.pt = 2.3; this.ev.push({ e: 'start', stage: this.S.stage }) }
  /* 스테이지 s의 괴물 능력치. rank: 0 일반, 1 대장, 2 보스 */
  static stat(s, rank, ranged, S) { const e = ease(S, s), G = 1.05 * Math.pow(1.05, s - 1) * shape(s) * CURVE.th[tierOf(s) % CURVE.th.length], q = 1 - CURVE.late * Math.min(1, Math.max(0, s - 100) / 70), B = [CURVE.boss[0] * q, CURVE.boss[1] * q], far = !ranged ? [1, 1] : rank === 1 ? [.92, .95] : [.8, .85]; return { hp: 36 * G * e[0] * shape(s, CURVE.h) * [1, 4.2, B[0]][rank] * far[0], atk: 12.5 * G * e[1] * shape(s, CURVE.a) * [1, 1.7, B[1]][rank] * far[1], def: 3 * G * e[0] } }
  spawn() {
    const s = this.S.stage, th = theme(s), last = this.wave === this.waves, big = s % AREA === 0, n = last ? (big ? 2 : 2) : 3 + Math.floor(rnd() * 2);
    const mk = (d, rank, i, n) => {
      const { def, ...q } = Battle.stat(s, rank, d[3], this.S), w = rank === 2 ? 1 : CURVE.wave[this.wave - 1] || 1, hp = q.hp * w, atk = q.atk * w; // 라운드마다 조금씩 세진다
      this.mon.push({ id: this.uid++, side: 1, name: d[0], kind: d[1], col: d[2], ranged: d[3] || 0, rank, x: 10.2 + i * .9 + rnd() * .5, z: n < 2 ? 0 : -2.3 + 4.6 * i / (n - 1), hp, max: hp, atk, def, cd: .5 + rnd(), sk: 1.2, bi: 0, boss: rank === 2 ? BOSS[d[0]] : null, stun: 0 });
    };
    for (let i = 0; i < n; i++) mk(th.mon[Math.floor(rnd() * 3)], 0, i, n);
    if (last) mk(big ? th.boss : th.mon[s % 3], big ? 2 : 1, 1, 3);
    else if (s >= GOLD.from && rnd() < GOLD.p) { const m = this.mon[this.mon.length - 1]; Object.assign(m, { name: '황금 젤리', kind: 'slime', col: '#ffc935', ranged: 0, gold: 1, hp: m.hp * GOLD.hp, max: m.max * GOLD.hp }) }
  }
  /* 강화 효과를 모아 h.b 에 둔다 */
  buffs(h, dt) { const b = h.b = { atk: 1, spd: 1, def: 1, cri: 0 }; this.heroes.forEach(a => { const u = ROLE[a.r].aura; if (u && !a.dead) b.atk += u / 100; const w = a.st && !a.dead && a.st.ps.au; if (w) for (const k in w) b[k] = (b[k] || 0) + (k === 'reg' || k === 'cut' ? w[k] : w[k] / 100) }); if (b.reg && dt && !h.dead) h.hp = Math.min(h.max, h.hp + h.max * b.reg / 100 * dt); h.bf = h.bf.filter(f => { f.t -= dt; if (f.t <= 0) return false; if (f.atk) b.atk += f.atk / 100; if (f.spd) b.spd += f.spd / 100; if (f.def) b.def += f.def / 100; if (f.cri) b.cri += f.cri; if (f.hot && (f.k = (f.k || 0) + dt) >= 1) { f.k -= 1; this.heal(h, f.hot, f.by, f.id) } return true }); if (h.sh > 0 && (h.sht -= dt) <= 0) h.sh = 0 }
  /* 지금 쓸 수 있는 스킬: 늦게 배우는 고급 스킬부터 */
  ready(h) {
    const al = this.heroes.filter(a => !a.dead); return this.S.sk[h.r].map(id => SKILL[id]).sort((a, b) => (a.main || 0) - (b.main || 0) || b.lv - a.lv).find(k => {
      if (h.cds[k.id] > 0) return false;
      if (k.need === 'dead') return al.length < this.heroes.length; if (k.need === 'calm') return al.every(a => a.hp > a.max * .55); if (k.need === 'low') return h.hp < h.max * .5; if (k.need === 'hurt') return (k.who === 'me' ? [h] : al).some(a => a.hp < a.max * .8); return true
    });
  }
  cast(h, k) {
    const live = () => this.mon.filter(m => !m.dead), top = live().sort((a, b) => b.hp - a.hp)[0], at = { x: top.x - (top.moving ? .5 : 0), z: top.z }; h.cds[k.id] = k.cd * h.st.cdr; h.gap = ACT[k.m][0] + GAP; // 동작이 끝난 뒤 GAP초 동안은 다른 스킬을 쓰지 않는다
    this.act(h, k.m, () => { if (k.t === 'ally') this.aid(h, k); else this.blow(h, k, at, live) }, 1, { k, at });
  }
  aid(h, k) {
    const al = this.heroes.filter(a => !a.dead); let to = k.who === 'me' ? [h] : k.who === 'low' ? [al.reduce((b, a) => a.hp / a.max < b.hp / b.max ? a : b)] : k.who === 'dead' ? this.heroes.filter(a => a.dead).slice(0, 1) : al;
    this.ev.push({ e: 'fx', k, u: h, to: to.slice(), x: h.x, z: h.z });
    to.forEach(a => { if (k.rev && a.dead) { a.dead = 0; a.hp = a.max * k.rev; a.busy = 0; a.guard = 0; a.sh = 0; a.bf = []; this.rise(a) } if (k.heal || k.hp) this.heal(a, (h.st.atk * h.b.atk * (k.heal || 0) + a.max * (k.hp || 0)) * (1 + (h.st.ps.hl || 0) / 100), h.r, k.id); if (k.sh) { a.sh = Math.max(a.sh, a.max * k.sh); a.sht = 8 } if (k.guard) a.guard = k.guard; if (k.bf) { const f = Object.assign({ id: k.id, t: k.bt }, k.bf); if (f.hot) f.hot = h.st.atk * .55 * f.hot + a.max * .012; f.by = h.r; a.bf = a.bf.filter(o => o.id !== k.id).concat(f) } if (k.rw && a !== h) for (const id in a.cds) a.cds[id] -= k.rw });
  }
  blow(h, k, at, live) {
    if (k.guard) h.guard = k.guard; if (k.tr) live().forEach(m => { m.tg = h; m.lock = k.tr }); const seen = [];
    const pick = i => {
      const L = live(), d = (m, o) => Math.hypot(m.x - o.x, m.z - o.z); if (!L.length) return [];
      if (k.t === 'self') return L.filter(m => d(m, h) < k.r + (m.rank === 2 ? .8 : 0)); if (k.t === 'zone') return L.filter(m => d(m, at) < k.r + (m.rank === 2 ? .6 : 0)); if (k.t === 'line') return L.filter(m => m.x > h.x - .5 && Math.abs(m.z - h.z) < (k.w || (MELEE[h.r] ? 1.9 : 3))); if (k.t === 'all') return L;
      if (k.t === 'rand') return [L[Math.floor(rnd() * L.length)]]; if (k.t === 'multi') return L.sort((a, b) => a.x - b.x).slice(0, k.ct);
      if (k.t === 'chain') { const o = seen[seen.length - 1] || h, q = L.filter(m => !seen.includes(m)), m = (q.length ? q : L).sort((a, b) => d(a, o) - d(b, o))[0]; if (!q.length) seen.length = 0; seen.push(m); return [m] }
      return [L.sort(k.t === 'near' ? (a, b) => d(a, h) - d(b, h) : (a, b) => b.hp - a.hp)[0]];
    };
    const go = i => {
      if (h.dead) return; const from = k.t === 'chain' && seen.length ? seen[seen.length - 1] : null, to = pick(i); if (!to.length && !(k.t === 'self' || k.t === 'zone')) return;
      this.ev.push({ e: 'fx', k, u: h, to, from, i, x: k.t === 'zone' ? at.x : to[0] ? to[0].x : h.x, z: k.t === 'zone' ? at.z : to[0] ? to[0].z : h.z });
      to.forEach((m, j) => this.later((k.fl || 0) + (k.t === 'multi' ? (k.gap || 0) * j : 0), () => {
        if (m.dead) return; const was = m.hp; if (k.vul) m.vul = k.vul; this.strike(h, m, k.x * (1 + (h.st.ps.skd || 0) / 100), k.id); if (k.dr && !h.dead) this.heal(h, (was - Math.max(0, m.hp)) * k.dr, h.r, k.id); if (m.dead) { if (k.hb) this.mend(h, k.hb, k.id); return }
        const w = m.rank === 2 ? .4 : 1; if (k.stun) { m.stun = Math.max(m.stun, k.stun * w); m.busy = 0; m.sq = (m.sq || 0) + 1 } if (k.slow) m.slow = Math.max(m.slow || 0, k.slow); if (k.burn) this.ignite(h, m, k.burn, k.bs, k.id); if (k.hb) this.mend(h, k.hb, k.id);
        if (k.push) m.x += k.push * w; if (k.pull) { m.x += (at.x - m.x) * .3 * w; m.z += (at.z - m.z) * .3 * w }
      }));
    };
    const n = k.t === 'multi' ? 1 : k.ct || 1; for (let i = 0; i < n; i++) i ? this.later(i * k.gap, () => go(i)) : go(0);
  }
  hurt(t, raw, src, crit, by = 'atk') {
    if (t.dead) return; const def = t.side ? t.def : t.st.def * t.b.def; if (t.vul > 0) raw *= 1.2; let d = raw * (.9 + rnd() * .2); d = d * d / (d + def); if (t.guard > 0) d *= .5; d = Math.max(1, d); if (t.sh > 0) { const q = Math.min(t.sh, d); t.sh -= q; d -= q; if (d < 1) { this.ev.push({ e: 'block', u: t }); return } }
    if (!t.side) d *= 1 - ((t.st.ps.cut || 0) + (t.b.cut || 0)) / 100; if (t.rank === 2 && src && !src.side) d *= 1 + (src.st.ps.bos || 0) / 100;
    if (t.side && src && !src.side) d *= src.st.eg[t.rank ? 0 : 1];
    if (t.side && src && !src.side) for (const m of [this.dm, this.rs[0]]) { const o = m.h[src.r] = m.h[src.r] || {}; o[by] = (o[by] || 0) + Math.min(d, t.hp) }
    t.hp -= d; this.ev.push({ e: 'hit', u: t, d, crit, src });
    if (src && !src.side && src.st.ls && !src.dead) src.hp = Math.min(src.max, src.hp + d * src.st.ls);
    if (t.hp <= 0 && !t.side && t.st.ps.last && !t.lst) { t.lst = 1; t.hp = t.max * t.st.ps.last / 100; t.guard = Math.max(t.guard, 1); this.ev.push({ e: 'heal', u: t, d: t.hp }) }
    if (t.hp <= 0) { t.hp = 0; t.dead = 1; this.ev.push({ e: 'die', u: t }); if (t.side) this.loot(t); else this.raise(t) }
  }
  /* 부활 패시브: 살아 있는 힐러가 한 스테이지에 한 번 */
  raise(a) {
    const h = this.heroes.find(h => !h.dead && h.st.ps.rev); if (!h || this.rv) return; this.rv = 1;
    this.later(1.2, () => { if (!a.dead || h.dead) { this.rv = 0; return } a.dead = 0; a.hp = a.max * h.st.ps.rev / 100; a.busy = a.guard = a.sh = a.stun = 0; a.burn = null; a.bf = []; this.rise(a); this.ev.push({ e: 'fx', k: { id: 'hi', n: '부활', fx: 'revive', c: '#ffffff', t: 'ally' }, u: h, to: [a], i: 0, x: h.x, z: h.z }) });
  }
  /* 괴물이 더 나올 것이 있으면 부르고 true (시간의 탑) */
  more() { return false }
  loot(t) { this.earn(1, RW[t.rank]); reward(this.S, this.S.stage, t.rank, this.ev); if (t.gold) golden(this.S, this.S.stage, this.ev) }
  /* 스테이지가 끝나고 장면이 넘어갈 때 */
  after() { if (this.won) { this.S.stage++; delete this.S.grit } this.start() }
  /* 기본 공격 한 대와 거기에 붙는 패시브 */
  basic(h, t) {
    const p = h.st.ps; this.strike(h, t, 1); if (ROLE[h.r].slo && rnd() * 100 < ROLE[h.r].slo) t.slow = Math.max(t.slow || 0, 1.5); if (ROLE[h.r].prc) this.mon.forEach(m => { if (m !== t && !m.dead && m.x > t.x - .3 && Math.abs(m.z - t.z) < 1.5) this.strike(h, m, ROLE[h.r].prc) }); if (p.sp) this.mon.forEach(m => { if (m !== t && !m.dead && Math.hypot(m.x - t.x, m.z - t.z) < 2) this.strike(h, m, p.sp) });
    if (p.dbl && rnd() * 100 < p.dbl) this.later(.12, () => { if (!t.dead && !h.dead) this.strike(h, t, 1) }); if (t.dead) return;
    if (p.slo && rnd() * 100 < p.slo) t.slow = Math.max(t.slow || 0, 2); if (p.brn && !(t.burn && t.burn.d > h.st.atk * p.brn)) t.burn = { t: 3, d: h.st.atk * h.b.atk * p.brn, k: .5, src: h, by: 'burn' };
  }
  ignite(h, m, x, t, by) { const d = h.st.atk * h.b.atk * x, o = m.burn; if (o && o.d > d * 1.05) return; m.burn = { t, d, k: o ? o.k : .5, src: h, by } } // 더 센 지속 피해가 남는다
  mend(h, x, id) { if (h.dead) return; const w = this.heroes.filter(a => !a.dead).reduce((b, a) => a.hp / a.max < b.hp / b.max ? a : b); this.heal(w, h.st.atk * h.b.atk * x * (1 + (h.st.ps.hl || 0) / 100), h.r, id) }
  /* 갈래마다 다른 기본 공격 (classes.js 의 A) */
  classAtk(h, t, A, spd) {
    const land = (m, x, first) => {
      if (m.dead || h.dead) return; const was = m.hp, p = h.st.ps; this.strike(h, m, x); if (A.ls) this.heal(h, (was - Math.max(0, m.hp)) * A.ls / 100, h.r); if (h.r === 'tank' && !m.lock) m.tg = h;
      if (A.v || first) this.ev.push({ e: 'bas', u: h, to: [m], v: A.v, c: JOB.CLS[h.r][this.S.hs[h.r].cl].c });
      const L = this.mon.filter(o => o !== m && !o.dead), sp = A.sp || p.sp && [2, 0]; if (sp) L.forEach(o => { if (Math.hypot(o.x - m.x, o.z - m.z) < sp[0]) { const q = o.hp; this.strike(h, o, x * sp[1] + (p.sp || 0) * x); if (A.brn) this.ignite(h, o, A.brn * .6, 3, 'burn'); if (A.ls) this.heal(h, (q - Math.max(0, o.hp)) * A.ls / 100, h.r) } });
      if (A.prc) L.forEach(o => { if (o.x > m.x - .3 && Math.abs(o.z - m.z) < 1.5) this.strike(h, o, x * A.prc) });
      if (A.ch && first) { let a = m; const seen = [m]; for (let i = 0; i < A.ch[0]; i++) { const b = this.mon.filter(o => !o.dead && !seen.includes(o)).sort((q, w) => Math.hypot(q.x - a.x, q.z - a.z) - Math.hypot(w.x - a.x, w.z - a.z))[0]; if (!b) break; seen.push(b); const from = a; this.later(.07 * (i + 1), () => { if (b.dead || h.dead) return; this.ev.push({ e: 'shot', a: from, b, k: A.k, fl: A.fl, c: JOB.CLS[h.r][this.S.hs[h.r].cl].c, src: h }); this.strike(h, b, x * A.ch[1]) }); a = b } }
      if (A.hb && first) this.mend(h, A.hb); if (p.dbl && first && rnd() * 100 < p.dbl) this.later(.12, () => { if (!m.dead && !h.dead) this.strike(h, m, x) }); if (m.dead) return;
      const slo = (A.slo || 0) + (p.slo || 0); if (slo && rnd() * 100 < slo) m.slow = Math.max(m.slow || 0, 2); if (A.stn && first && rnd() * 100 < A.stn[0]) { m.stun = Math.max(m.stun, A.stn[1] * (m.rank === 2 ? .4 : 1)); m.busy = 0; m.sq = (m.sq || 0) + 1 }
      const brn = (A.brn || 0) + (p.brn || 0); if (brn) this.ignite(h, m, brn, 3, 'burn');
    };
    this.act(h, A.m || h.r, () => { for (let i = 0; i < (A.n || 1); i++) { const f = () => { const m = t.dead ? this.mon.find(o => !o.dead) : t; if (!m || h.dead) return; if (A.k) this.shot(h, m, A.k, A.fl || .2, () => land(m, A.x, !i), JOB.CLS[h.r][this.S.hs[h.r].cl].c); else land(m, A.x, !i) }; i ? this.later(i * A.gap, f) : f() } }, spd * (A.as || 1));
  }
  strike(h, t, m, by) { const x = ROLE[h.r].exe; if (x && t.hp < t.max * x) m *= 1.6; const c = rnd() * 100 < h.st.cri + h.b.cri; this.hurt(t, h.st.atk * h.b.atk * m * (c ? h.st.crd / 100 : 1), h, c, by) }
  /* 보스 스킬: 겨눌 병사를 먼저 정해 알려 주고, 동작의 타격 순간부터 피해가 들어간다. 기절시키면 끊긴다 */
  bcast(m, k) {
    const al = () => this.heroes.filter(h => !h.dead), mixd = al().sort(() => rnd() - .5); if (!mixd.length) return;
    const back = al().sort((a, b) => a.x - b.x)[0], aim = k.t === 'all' ? al() : k.t === 'multi' ? mixd.slice(0, k.ct) : k.t === 'zone' ? [!m.boss && m.tg && !m.tg.dead ? m.tg : mixd[0]] : k.t === 'one' ? [m.tg && !m.tg.dead ? m.tg : mixd[0]] : k.t === 'blink' ? [back] : k.t === 'self' ? [m] : [];
    m.cd = 1; this.act(m, k.m, () => {
      if (k.t === 'self') { if (k.heal) { const d = Math.min(m.max * k.heal, m.max - m.hp); m.hp += d; this.ev.push({ e: 'heal', u: m, d }) } if (k.guard) m.guard = k.guard; this.ev.push({ e: 'bfx', k, u: m, to: [m], i: 0 }); return }
      if (k.t === 'blink') { const x = m.x, z = m.z, t = aim[0]; this.ev.push({ e: 'bfx', k, u: m, to: [t], i: 0, x, z }); m.x = t.x + 1.7; m.z = t.z; this.later(.62, () => { m.x = x; m.z = z }) }
      const go = i => {
        if (m.dead) return; const L = al(); if (!L.length) return; const to = k.t === 'all' ? L : k.t === 'rand' ? [L[Math.floor(rnd() * L.length)]] : aim.filter(h => !h.dead); if (!to.length) return;
        if (k.t !== 'blink') this.ev.push({ e: 'bfx', k, u: m, to, i });
        this.later(k.fl || 0, () => { if (m.dead) return; const o = to[0]; (k.t === 'zone' ? al().filter(h => Math.hypot(h.x - o.x, h.z - o.z) < k.r) : to).forEach(h => {
          if (h.dead) return; const safe = h.sh > 0 || h.guard > 0; this.hurt(h, m.atk * k.x, m); if (h.dead || safe) return; // 보호막이나 방벽이 있으면 기절, 느려짐, 화상에 걸리지 않는다
          if (k.stun) { h.stun = Math.max(h.stun || 0, k.stun); h.busy = 0; h.sq = (h.sq || 0) + 1 } if (k.slow) h.slow = Math.max(h.slow || 0, k.slow); if (k.burn) h.burn = { t: 3, d: m.atk * k.burn, k: 1, src: m }
        }) });
      };
      for (let i = 0; i < (k.ht || 1); i++) i ? this.later(i * k.gap, () => go(i)) : go(0);
    }, 1, { k, to: aim });
  }
  /* 되살아난 병사의 자리: 뒤에 두고 왔으면 제자리로 온다 */
  rise(a) { if (a.x < a.px - 1.5) { a.x = a.px; a.z = a.pz } else a.x = Math.min(a.x, 0) }
  heal(t, v, by, id) { if (t.dead || t.hp >= t.max) return; const d = Math.min(v, t.max - t.hp); if (by) for (const m of [this.dm, this.rs[0]]) m.heal[by] = (m.heal[by] || 0) + d; if (by && id) { const o = this.rs[0].hs[by] = this.rs[0].hs[by] || {}; o[id] = (o[id] || 0) + d } t.hp += d; if (d > t.max * .02) this.ev.push({ e: 'heal', u: t, d }) }
  /* 동작 시작을 알리고, 타격 순간에 f 실행 (그 전에 쓰러지면 취소) */
  act(u, k, f, sp = 1, x) { const [d, c] = ACT[k], dur = d / sp; u.busy = dur; u.combo = (u.combo || 0) + 1; this.ev.push({ e: 'act', u, k, dur, c, n: u.combo, x }); const q = u.sq; this.later(dur * c, () => { if (!u.dead && u.sq === q) f() }) }
  shot(a, b, k, fl, f, c) { this.ev.push({ e: 'shot', a, b, k, fl, c }); this.later(fl, f) }
  later(t, f) { this.fx.push({ t, f }) }
  update(dt) {
    const S = this.S; this.heroes.forEach(h => { h.moving = 0 });
    S.kps += ((0) - S.kps) * dt / 90; S.wps -= S.wps * dt / 90; this.el += dt; if (S.kills2) { S.kps += S.kills2 / 90; S.kills2 = 0 } if (S.kw) { S.wps += S.kw / 90; S.kw = 0 }
    { const due = []; this.fx = this.fx.filter(f => (f.t -= dt) > 0 || (due.push(f), false)); due.forEach(f => f.f()) }
    if (this.phase === 'march') {
      this.pt -= dt; const enter = !this.wave; if (enter) { this.intro += dt; if (this.intro < .45) return } this.scroll += dt * 4.2; this.heroes.forEach(h => { if (!h.dead) { h.moving = 1; this.go(h, h.px, h.pz, (enter ? 5.4 : 3) * dt) } else h.x -= 4.2 * dt }); // 쓰러진 병사는 땅과 함께 뒤에 남는다
      if (this.pt <= 0) { this.wave++; this.spawn(); this.phase = 'fight'; { const q = Math.max(0, ...this.heroes.map(h => h.dead ? 0 : h.st.ps.rsh || 0)) / 100; if (q) this.heroes.forEach(h => { if (!h.dead) { h.sh = Math.max(h.sh, h.max * q); h.sht = 8 } }) } this.ev.push({ e: 'wave', n: this.wave }) } return;
    }
    if (this.phase === 'end') { this.pt -= dt; if (this.won) this.heroes.forEach(h => { if (this.pt < 1.25) { h.x += 7.5 * dt; h.moving = 1; h.back = 0 } else if (h.back && h.x < h.px) { this.go(h, h.px, h.pz, 6.5 * dt); h.moving = 1 } }); if (this.pt <= 0) this.after(); return }
    this.dm.t += dt; this.rs[0].t += dt; this.time += dt; const al = this.heroes.filter(h => !h.dead); this.mon = this.mon.filter(m => !m.dead); const en = this.mon;
    const tank = this.heroes[0], near = u => en.reduce((b, m) => !b || Math.hypot(m.x - u.x, m.z - u.z) < Math.hypot(b.x - u.x, b.z - u.z) ? m : b, null);
    for (const h of al) {
      const R = ROLE[h.r]; this.buffs(h, dt); if (h.burn) { const b = h.burn; b.t -= dt; if ((b.k -= dt) <= 0) { b.k += 1; this.hurt(h, b.d, b.src) } if (b.t <= 0) h.burn = null; if (h.dead) continue } if (h.slow > 0) h.slow -= dt; const spd = h.st.spd * h.b.spd * (h.slow > 0 ? .65 : 1); h.cd -= dt * spd; h.gap -= dt; { const q = dt * (1 + (al.some(a => a !== h && ROLE[a.r].haste) ? ROLE.chro.haste / 100 : 0)); for (const id in h.cds) h.cds[id] -= q } if (h.guard > 0) h.guard -= dt; if (h.stun > 0) { h.stun -= dt; continue } const t = near(h); if (!t) break;
      const d = Math.hypot(t.x - h.x, t.z - h.z), A = h.st.at, reach = (A && A.range || R.range) + (t.rank === 2 ? .9 : 0);
      if (h.busy > 0) { h.busy -= dt; continue }
      if (h.gap <= 0 && t.x < 5.8) { const k = this.ready(h), far = k && MELEE[h.r] && (k.t === 'self' || (k.t === 'near' || k.t === 'line') && reach < 4) && d > (k.t === 'self' ? Math.min(reach + .4, k.r - .3) : reach + .4); if (k && !far) { this.cast(h, k); continue } if (far && d <= reach) { this.go(h, t.x, t.z, 3.4 * dt); h.moving = 1; continue } }
      if (h.r === 'heal') { const w = al.reduce((b, a) => a.hp / a.max < b.hp / b.max ? a : b); if (h.cd <= 0 && w.hp / w.max < (A && A.hl || .88) && (al.length > 1 || !(h.alt = ((h.alt || 0) + 1) % 3))) { // 혼자 남으면 두 번 공격하고 한 번 치료한다
         h.cd = R.cd; this.act(h, 'heal', () => this.shot(h, w, 'heal', .3, () => { const v = a => (h.st.atk * h.b.atk * 2.4 + a.max * .03) * (1 + (h.st.ps.hl || 0) / 100); this.heal(w, v(w), h.r); if (A && A.ha) this.heroes.forEach(a => { if (a !== w && !a.dead) this.heal(a, v(a) * A.ha, h.r) }) }), spd); continue } }
      if (d > reach) { if (t.x < 6.4 && (h.near || h.x < h.px + this.step(h))) { this.go(h, t.x, t.z, 2.4 * dt); h.moving = 1 } }
      else if (h.cd <= 0) {
        h.cd = R.cd * (A && A.cd || 1);
        if (A) this.classAtk(h, t, A, spd);
        else if (h.r === 'tank') this.act(h, 'tank', () => { this.basic(h, t); if (!t.lock) t.tg = h }, spd);
        else if (h.r === 'rogue') this.act(h, 'rogue', () => this.basic(h, t), spd);
        else if (h.r === 'drag') this.act(h, 'drag', () => { this.basic(h, t); this.mon.forEach(m => { if (m !== t && !m.dead && m.x > h.x && m.x < h.x + 4.6 && Math.abs(m.z - t.z) < 1.3) this.strike(h, m, .6) }) }, spd);
        else this.act(h, h.r, () => this.shot(h, t, { bow: 'arrow', mage: 'orb', heal: 'holy', gun: 'bullet', chro: 'tick' }[h.r], h.r === 'bow' ? .16 : h.r === 'gun' ? .07 : .26, () => { this.basic(h, t); if (h.r === 'mage') this.mon.forEach(m => { if (m !== t && Math.hypot(m.x - t.x, m.z - t.z) < 1.7) this.strike(h, m, .5) }) }), spd);
      }
    }
    this.mgap = (this.mgap || 0) - dt;
    for (const m of en) {
      if (!al.length) break; if (m.dead) continue; if (m.guard > 0) m.guard -= dt; if (m.vul > 0) m.vul -= dt; if (m.burn) { const b = m.burn; b.t -= dt; if ((b.k -= dt) <= 0) { b.k += .5; this.hurt(m, b.d, b.src, 0, b.by) } if (b.t <= 0) m.burn = null; if (m.dead) continue } if (m.stun > 0) { m.stun -= dt; m.moving = 0; continue } const sl = m.slow > 0 ? (m.slow -= dt, .5) : 1; m.cd -= dt * sl; if (m.lock > 0) m.lock -= dt; else m.lock = 0;
      if (!m.tg || m.tg.dead) m.tg = m.ranged && rnd() < .5 || tank.dead ? al[Math.floor(rnd() * al.length)] : tank;
      const t = m.tg, d = Math.hypot(t.x - m.x, t.z - m.z), reach = m.ranged ? 4.2 : 1.35 + (m.rank === 2 ? 1 : m.rank * .3); m.moving = 0;
      if (m.busy > 0) m.busy -= dt;
      else {
        const B = m.boss; if (B) m.sk -= dt * sl; else if (m.x < 5.6) m.ms = (m.ms === undefined ? MFIRST[0] + rnd() * MFIRST[1] : m.ms) - dt * sl;
        if (B && !m.in && m.x < 5.4) { m.in = 1; this.act(m, 'bRoar', () => this.ev.push({ e: 'roar', u: m })) }
        else if (B && m.in && !m.rage && m.hp < m.max * .5) { m.rage = 1; m.sk = 0; this.act(m, 'bRoar', () => this.ev.push({ e: 'roar', u: m, rage: 1, txt: B.rage })) }
        else if (B && m.in && m.sk <= 0 && m.x < 5.6) { const L = m.rage ? [B.sk[2], B.sk[0], B.sk[1]] : B.sk; this.bcast(m, L[m.rage ? (m.ri = (m.ri === undefined ? 0 : m.ri + 1)) % 3 : m.bi++ % 2]); m.sk = BGAP[m.rage || 0] }
        else if (!B && m.ms <= 0 && this.mgap <= 0 && d < reach + .8) { this.bcast(m, { c: m.col, ...MSK[m.kind] }); m.ms = MNEXT[0] + rnd() * MNEXT[1]; this.mgap = MGAP }
        else if (d > reach) { this.go(m, t.x, t.z, (m.x > 6 ? 5.6 : 1.9) * sl * dt); m.moving = 1 }
        else if (m.x > 4.9) { this.go(m, 4.8, m.z, 1.9 * sl * dt); m.moving = 1 } // 사거리가 닿아도 싸움터 안까지 걸어 들어온다. 안 그러면 서로 닿지 않는 곳에서 멈춘다
        else if (m.cd <= 0) { m.cd = m.ranged ? 1.9 : 1.6; if (m.ranged) this.act(m, 'shoot', () => this.shot(m, t, 'dark', .32, () => this.hurt(t, m.atk, m))); else this.act(m, 'melee', () => this.hurt(t, m.atk, m)) }
      }
      for (const o of en) if (o !== m) { const dx = m.x - o.x, dz = m.z - o.z, l = Math.hypot(dx, dz) || .01, w = 1.25 + (m.rank === 2 || o.rank === 2 ? .7 : 0); if (l < w) { const k = (w - l) * Math.min(1, dt * 5) * (m.rank === 2 ? .2 : .5); m.x += dx / l * k; m.z += (dz / l || .1) * k } }
      m.z = Math.max(-3, Math.min(3, m.z));
    }
    if (this.heroes.every(h => h.dead) || this.time > this.limit) { this.won = false; this.tries++; if (!this.trial) { this.mon.forEach(m => { if (!m.dead && m.hp < m.max) { const q = (1 - m.hp / m.max) * .999; reward(S, S.stage, m.rank, this.ev, q); this.earn(0, RW[m.rank] * q) } }); let q = Math.min(40, (S.hr || HR0) * WALL * (this.el + 2.4) - this.gk); if (q > 0) { this.earn(q, q); for (; q > 0; q--) reward(S, S.stage, 0, this.ev, Math.min(.999, q)) } S.grit = { s: S.stage, n: lost(S) + 1 } } this.phase = 'end'; this.pt = 2.4; this.ev.push({ e: 'fail', late: this.time > this.limit }) }
    else if (this.mon.every(m => m.dead) && !this.more()) {
      this.fx = []; if (this.wave < this.waves) { this.phase = 'march'; this.pt = 1.2 } else { this.won = true; this.tries = 0; if (!this.trial) { const q = this.gk / (this.el + 2.7); S.hr = Math.min(3, S.hr ? S.hr + (q - S.hr) * .2 : q) } this.phase = 'end'; this.pt = 2.7; this.ev.push({ e: 'clear', stage: S.stage }); this.heroes.forEach(h => { if (h.dead) { h.dead = 0; h.hp = h.max * .5; if (h.x < h.px - 1.5) { h.x = Math.max(h.x, h.px - 7); h.back = 1 } } h.bf = []; h.busy = 0; if (!h.back) this.ev.push({ e: 'act', u: h, k: { tank: 'tankCry', heal: 'healS', bow: 'bowB', mage: 'mageC', rogue: 'rogueB', drag: 'dragC', gun: 'gunC', chro: 'chroT' }[h.r], dur: 1.35, c: .45, n: 0 }) }) }
    }
  }
  go(u, x, z, s) { const dx = x - u.x, dz = z - u.z, l = Math.hypot(dx, dz); if (l <= s) { u.x = x; u.z = z } else { u.x += dx / l * s; u.z += dz / l * s } }
}

/* 전직 시련: 탑에서 혼자 세 라운드. 보상도 벌도 없고, 이기면 전직한다. 세기는 그 차수의 레벨과 직업에 맞춘다 */
/* 클래스마다 시련 난이도를 맞추는 배수: [2차, 3차, 4차] 의 [체력, 공격력] */
const KPOW = { tank: [[[1.6, 0.91], [1.59, 1], [1.39, 1.04]], [[1.1, 1.15], [0.99, 1], [0.9, 1.22]]], heal: [[[1.89, 1.04], [1.96, 1.05], [1.54, 1.1]], [[0.93, 1.04], [0.98, 1.17], [0.78, 1.21]]], bow: [[[1.08, 1.1], [1.08, 1.11], [0.88, 1.27]], [[1.1, 1.18], [1.13, 1.4], [0.95, 1.31]]], mage: [[[1.11, 1.1], [1.12, 1.23], [0.95, 0.96]], [[1.09, 1.03], [1.11, 1.03], [0.9, 0.89]]], rogue: [[[0.98, 0.96], [1.15, 1.04], [0.92, 0.85]], [[1.27, 2.22], [1.02, 1.46], [0.92, 1.37]]], drag: [[[1.03, 1.06], [1.01, 1.02], [1.44, 0.84]], [[1.08, 1.11], [1.08, 1.02], [1.11, 0.78]]], gun: [[[1.04, 1.12], [1.14, 1.2], [1.04, 1.02]], [[0.99, 1.1], [1.12, 1.32], [0.72, 1.3]]], chro: [[[1.03, 1.06], [0.87, 0.82], [0.9, 0.93]], [[0.98, 1.48], [1.05, 1.41], [0.66, 1.7]]] };
const TPOW = { tank: [[.6, 2.53], [.98, 2.46], [1.1, 4.23], [1.07, 2.73]], heal: [[.51, 2.6], [.93, 2.7], [.75, 2.3], [0.78, 2.13]], bow: [[2.92, .58], [4.4, .69], [6.26, .6], [4.5, 0.66]], mage: [[2.32, .59], [4.5, .47], [4.23, .67], [4.4, 0.6]], rogue: [[4.7, 1.22], [7.4, 1.41], [8, 2.05], [6, 1.55]], drag: [[2.7, 1.7], [3.95, 2.2], [5.33, 1.5], [4.87, 2.06]], gun: [[2.28, .46], [3.49, .44], [8.98, .69], [9.54, 0.48]], chro: [[.61, .88], [2.93, 1.32], [4.24, 1.29], [4.6, 1.12]] }; // 차수마다 [체력, 공격력]
class Trial extends Battle {
  constructor(S, r) { super(S, r); this.uid = 1e6; this.trial = { r, t: nextJob(S, r) }; this.waves = 3; this.limit = 120; this.land = 1e6 + this.trial.t; this.ev = []; this.heroes = formation([r], S).map(f => ({ id: this.uid++, side: 0, ...f, x: f.px, z: f.pz, hp: 1, max: 1, st: null })); this.start() }
  start() { super.start(); this.ev[this.ev.length - 1].trial = this.trial }
  loot() { }
  after() { this.done = 1 }
  static stat(r, t, rank, ranged, cl) { const G = Math.pow(1.065, JOB.CUT[t] - 1) * 1, q = cl && t > 1 ? KPOW[r][cl - 1][t - 2] : [1, 1], p = TPOW[r][t - 1].map((v, i) => v * q[i]); return { hp: 60 * G * [1, 2.6, 8][rank] * (ranged ? .8 : 1) * p[0] * ((EDGE[r] || [])[cl || 0] || [1, 1])[rank ? 0 : 1], atk: 9 * G * [1, 1.5, 2][rank] * (ranged ? .85 : 1) * p[1], def: 3 * G } }
  spawn() {
    const { r, t } = this.trial, T = JOB.TRIAL[t], w = this.wave, L = w === 1 ? [[T.mon[0], 0], [T.mon[1], 0], [T.mon[0], 0]] : w === 2 ? [[T.mon[1], 0], [T.mon[0], 1], [T.mon[1], 0]] : [[T.boss, 2]];
    L.forEach(([d, rank], i) => { const s = Trial.stat(r, t, rank, d[3], clsOf(this.S, r)); this.mon.push({ id: this.uid++, side: 1, name: d[0], kind: d[1], col: d[2], ranged: d[3] || 0, rank, x: 10.2 + i * .9, z: L.length < 2 ? 0 : -2 + 2 * i, hp: s.hp, max: s.hp, atk: s.atk, def: s.def, cd: .5 + rnd(), sk: 1.2, bi: 0, boss: rank === 2 ? BOSS[d[0]] : null, stun: 0 }) });
  }
}

/* 무한의 탑: 스쿼드가 한 층씩 오른다. 한 층은 괴물 한 무리, 열 층마다 보스. 이기면 체력을 채우고 바로 다음 층, 지면 끝난다. 쉽게 이기면 여러 층을 뛰어오른다(보스 층은 못 건너뛴다) */
const CPOW = [.6, 1.5], CBOSS = [.35 * 15 / CURVE.boss[0], .66 * 2.7 / CURVE.boss[1]], CJUMP = [[3, 5], [5, 2]]; // 괴물 [체력, 공격력], 보스는 여기에 더 곱한다. 점프는 [걸린 초, 층]
class Climb extends Battle {
  constructor(S) { super(S); this.uid = 2e6; this.trial = { climb: 1 }; this.from = S.tower; this.got = { stones: 0, dust: 0 }; this.waves = 1e9; this.squad() }
  start() { if (!this.trial) return; this.ev = []; super.start(); this.pt = 1.5; this.floor = this.S.tower + 1; this.set(); this.ev[this.ev.length - 1].trial = this.trial }
  set() { this.limit = this.floor % 10 ? 15 : 25; this.land = 1e6 + 1 + Math.floor((this.floor - 1) / 10) % 3 }
  loot() { }
  after() { this.done = 1 }
  static stat(n, rank, ranged, S) { const s = Battle.stat(n, rank, ranged, S), b = rank === 2 ? CBOSS : [1, 1]; return { hp: s.hp * CPOW[0] * b[0], atk: s.atk * CPOW[1] * b[1], def: s.def } }
  spawn() {
    const n = this.floor, th = theme(n), L = n % 10 ? [0, 1, 2].map(i => th.mon[(n + i) % 3]) : [th.boss]; this.time = 0;
    L.forEach((d, i) => { const rank = n % 10 ? 0 : 2, s = Climb.stat(n, rank, d[3], this.S); this.mon.push({ id: this.uid++, side: 1, name: d[0], kind: d[1], col: d[2], ranged: d[3] || 0, rank, x: 7.6 + i * .5, z: L.length < 2 ? 0 : -2 + 2 * i, hp: s.hp, max: s.hp, atk: s.atk, def: s.def, cd: .4 + rnd() * .6, sk: 1, bi: 0, boss: rank ? BOSS[d[0]] : null, stun: 0 }) });
  }
  update(dt) {
    const was = this.phase; super.update(dt); if (was !== 'fight' || this.phase !== 'march') return;
    const S = this.S, n = this.floor, up0 = towerUp(S), j = n % 10 ? (CJUMP.find(q => this.time <= q[0]) || [0, 1])[1] : 1, to = n % 10 ? Math.min(n + j - 1, n - n % 10 + 9) : n; let st = 0, du = 0;
    for (let f = n; f <= to; f++) { const k = (1 + tierOf(f) * .5) * (f % 10 ? 1 : 5); st += Math.round(14 * k); du += Math.round(8 * k) }
    S.stones += st; S.dust += du; this.got.stones += st; this.got.dust += du; S.tower = to; this.floor = to + 1; this.set(); this.pt = .6; this.ev.push({ e: 'floor', n: to, jump: to - n + 1, up: towerUp(S) - up0 });
    this.refresh(); this.heroes.forEach(h => { if (h.dead) { h.dead = 0; h.busy = 0; h.bf = [] } h.hp = h.max; h.burn = null; h.stun = h.slow = 0 });
  }
}

/* 시간의 탑: 지는 조건은 모래시계다. 괴물이 쉬지 않고 몰려오고, 잡을 때마다 모래가 차고, 동료가 쓰러지면 모래가 줄고 3초 뒤 다시 일어난다.
   정해진 수를 잡으면 시간의 파수꾼이 나오고, 그것까지 잡으면 배속 상한이 한 칸 오른다. S.tt 깬 층, S.sp 지금 고른 배속(SPDS의 번호, 0은 끔) */
const SPDS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8], HOUR_AT = [22, 42, 74, 105, 128, 150, 170, 188, 205, 220], HOUR_OPEN = 41, HPOW = [1, .4, 1, .45], HFL = [.8, 1.25, 1.15, 1.1, 1.1, 1, 1.05, 1, 1, 1.05], SAND = [40, 60, 1.2, 5, 28];
const hourOpen = S => S.stage >= HOUR_OPEN || S.tt > 0 || !!S.htn, hourMax = SPDS.length - 1, speedOf = S => SPDS[Math.min(S.sp || 0, S.tt || 0)];
const setSpeed = (S, i) => { S.sp = Math.max(0, Math.min(S.tt, Math.floor(i) || 0)) };
class Hour extends Battle {
  constructor(S) { super(S); this.uid = 3e6; this.floor = Math.min(hourMax, S.tt + 1); this.trial = { hour: 1 }; this.waves = 1; this.limit = 1e9; this.land = 1e6 + 5; this.squad() }
  start() { if (!this.trial) return; this.ev = []; super.start(); this.pt = 1.5; this.sand = SAND[0]; this.killed = this.out = 0; this.need = SAND[4]; this.guard = 0; this.ev[this.ev.length - 1].trial = this.trial }
  after() { if (this.won && !this.done) { const S = this.S, on = S.sp === S.tt; S.tt = Math.max(S.tt, this.floor); if (on) S.sp = S.tt } this.done = 1 }
  static stat(f, rank, ranged, S) { const s = Battle.stat(HOUR_AT[f - 1], rank, ranged, S), b = rank ? 2 : 0; return { hp: s.hp * HPOW[b] * HFL[f - 1], atk: s.atk * HPOW[b + 1] * HFL[f - 1], def: s.def } }
  add(d, rank, x, z) { const s = Hour.stat(this.floor, rank, d[3], this.S); this.mon.push({ id: this.uid++, side: 1, name: d[0], kind: d[1], col: d[2], ranged: d[3] || 0, rank, x, z, hp: s.hp, max: s.hp, atk: s.atk, def: s.def, cd: .4 + rnd() * .6, sk: 1, bi: 0, boss: rank ? BOSS[d[0]] : null, stun: 0 }) }
  spawn() { this.time = 0; for (let i = 0; i < 4; i++) this.feed(7.6 + i * .5) }
  feed(x) { if (this.out >= this.need) return; const th = theme(HOUR_AT[this.floor - 1] + this.out % 3); this.add(th.mon[Math.floor(rnd() * 3)], 0, x, -2.2 + rnd() * 4.4); this.out++ }
  more() { if (this.out < this.need) { for (let i = 0; i < 4; i++) this.feed(7.6 + i * .5); return true } if (this.guard) return false; this.guard = 1; this.add(['시간의 파수꾼', 'golem', '#c89a4a'], 2, 8, 0); this.ev.push({ e: 'guard' }); return true }
  loot(t) { this.killed++; if (!t.rank) this.sand = Math.min(SAND[1], this.sand + SAND[2]) }
  raise(a) { this.later(3, () => { if (!a.dead || this.phase !== 'fight') return; a.dead = 0; a.hp = a.max * .6; a.busy = a.guard = a.sh = a.stun = 0; a.burn = null; a.bf = []; this.rise(a); this.ev.push({ e: 'heal', u: a, d: a.hp }) }); this.sand -= SAND[3]; this.ev.push({ e: 'sand', u: a, d: SAND[3] }) }
  update(dt) {
    if (this.phase === 'fight') { this.sand = Math.max(0, this.sand - dt); if (this.sand <= 0) this.limit = -1; else if (this.out < this.need && this.mon.filter(m => !m.dead).length < 5 && (this.nx = (this.nx || 0) - dt) <= 0) { this.nx = .5; this.feed(8.6) } }
    super.update(dt);
  }
}

/* 저장 */
const num = (x, lo, hi, d) => typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;
/* 예전 저장의 공용 장비(r 없음)는 끼고 있던 직업, 가방에 있으면 번호로 나눠 직업을 정한다 */
function cleanItem(i, hint) {
  if (!i || !SLOTS.includes(i.s)) return null; const role = ROLES.includes(i.r) ? i.r : i.s === 'weapon' ? null : hint || ROLE4[Math.floor(Math.abs(+i.id || 0)) % 4]; if (!role) return null;
  const ops = a => (Array.isArray(a) ? a : []).filter(l => l && OPT[l.k]).slice(0, 4).map(l => ({ k: l.k, g: Math.floor(num(l.g, 0, 3, 0)), v: num(l.v, 0, Math.max(OPT[l.k][1], optMax(l.k, { t: Math.floor(num(i.t, 0, 9999, 0)), q: Math.floor(num(i.q, 0, 4, 0)) })), 0), ...(l.x ? { x: 1 } : {}) }));
  const o = { id: Math.floor(num(i.id, 1, 1e12, 0)), s: i.s, r: role, t: Math.floor(num(i.t, 0, 9999, 0)), q: Math.floor(num(i.q, 0, 4, 0)), p: Math.floor(num(i.p, 0, MAXP, 0)), o: ops(i.o), n: i.n ? 1 : 0, k: i.k ? 1 : 0 };
  if (o.p) o.u = Math.floor(num(i.u, 0, 1e15, guessSpent(o)));
  if (i.w) o.w = 1; if (i.b && o.o.length) o.b = 1; if (!o.o.length) basic(o); while (locks(o) > lockMax(o)) delete o.o.find(l => l.x).x;
  if (i.c) o.c = ops(i.c); return o.id ? o : null;
}
/* 전직 기록. 없으면 전직이 생기기 전의 저장이다 */
const jobOf = h => { const lv = Math.floor(num(h.lv, 1, 9999, 1)); let j = Math.floor(num(h.job, 0, 4, 0)); while (j && lv < JOB.CUT[j]) j--; return { job: j, free: h.job === undefined ? lv : Math.floor(num(h.free, 0, 9999, 0)), ...(h.call ? { call: Math.floor(num(h.call, 0, 4, 0)) } : {}), ...(j && (h.cl === undefined || h.fr) ? { cl: Math.floor(num(h.cl, 0, 2, 0)), fr: 1 } : j ? { cl: Math.floor(num(h.cl, 0, 2, 0)) } : {}) } }; // 갈래가 생기기 전에 전직한 동료는 한 번 공짜로 바꾼다(fr)
function load(raw) {
  const d = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!d || d.v !== 1 || !d.eq) throw new Error('저장 형식이 아니에요');
  const S = fresh(), I = Math.floor;
  S.stage = I(num(d.stage, 1, 9999, 1));
  if (d.hs) { S.all4 = d.all4 ? 1 : 0; ROLES.forEach(r => { const h = d.hs[r] || {}; S.hs[r] = { lv: I(num(h.lv, 1, 9999, 1)), exp: num(h.exp, 0, 1e15, 0), ...jobOf(h) } }) }
  else { S.all4 = 1; ROLE4.forEach(r => S.hs[r] = { lv: I(num(d.lv, 1, 9999, 1)), exp: num(d.exp, 0, 1e15, 0), job: 0, free: I(num(d.lv, 1, 9999, 1)) }); S.sq = ROLE4.slice() } // 2.2까지의 저장: 네 명이 같은 레벨에서 이어 간다
  { const k = !(d.bal >= 4) ? Object.keys(OPEN0).filter(r => S.stage >= OPEN0[r]) : Array.isArray(d.kept) ? d.kept.filter(r => OPEN0[r]) : []; if (k.length) S.kept = k }
  if (d.hs && Array.isArray(d.sq)) { const q = [...new Set(d.sq)].filter(r => ROLES.includes(r) && isOpen(S, r)).slice(0, SQUAD); if (q.length) S.sq = q }
  S.met = d.hs ? (Array.isArray(d.met) ? d.met.filter(r => ROLES.includes(r)) : S.met) : ROLE4.slice(); // 합류를 이미 알린 동료
  S.lv = Math.max(...ROLES.map(r => S.hs[r].lv)); S.tower = I(num(d.tower, 0, 9999, 0)); S.twn = d.twn ? 1 : 0; S.tt = I(num(d.tt, 0, hourMax, 0)); S.sp = I(num(d.sp, 0, S.tt, 0)); S.htn = d.htn ? 1 : 0;
  ['stones', 'dust', 'kills', 'broken', 'dry'].forEach(k => S[k] = I(num(d[k], 0, 1e15, 0))); S.kps = num(d.kps, 0, 5, 0); S.wps = num(d.wps, 0, 30, 0); S.hr = num(d.hr, 0, 3, 0); S.t = num(d.t, 0, 1e14, Date.now());
  const seen = new Set(), ok = (i, h) => { const c = cleanItem(i, h); if (!c || seen.has(c.id)) return null; seen.add(c.id); return c };
  ROLES.forEach(r => SLOTS.forEach(s => { const it = ok(d.eq[r] && d.eq[r][s], r); S.eq[r][s] = it && it.s === s && it.r === r ? it : null }));
  S.bag = (Array.isArray(d.bag) ? d.bag : []).map(i => ok(i)).filter(Boolean).slice(0, BAG); S.nid = Math.max(I(num(d.nid, 1, 1e12, 1)), ...[0, ...seen].map(x => x + 1));
  ROLES.forEach(r => { const a = d.sk && d.sk[r]; S.sk[r] = Array.isArray(a) ? [...new Set(a)].filter(k => SKILL[k] && !SKILL[k].ps && SKILL[k].job === r && canUse(S, SKILL[k])).slice(0, SMAX) : []; if (!Array.isArray(a) || a.some(k => SKILL[k] && SKILL[k].ps)) learned(S, r).filter(k => !k.ps && !S.sk[r].includes(k.id)).sort((x, y) => y.lv - x.lv).forEach(k => { if (S.sk[r].length < SMAX) S.sk[r].push(k.id) }) }); // 패시브로 바뀐 스킬이 끼워져 있던 저장은 빈 칸을 배운 스킬로 채운다
  ROLES.forEach(r => { // 주력기를 여럿 끼운 저장: 가장 높은 것만 남기고, 그 칸은 배운 다른 스킬로 채운다
    const a = S.sk[r], ms = a.filter(id => SKILL[id].main); if (ms.length < 2) return; const best = ms.reduce((x, y) => SKILL[y].lv > SKILL[x].lv ? y : x), L = learned(S, r).filter(k => !k.ps && !k.main && !a.includes(k.id)).sort((x, y) => y.lv - x.lv);
    S.sk[r] = a.map(id => SKILL[id].main && id !== best ? (L.shift() || {}).id : id).filter(Boolean);
  });
  if (Array.isArray(d.ns)) S.ns = [...new Set(d.ns)].filter(id => SKILL[id] && canUse(S, SKILL[id]));
  const t = d.set || {}; S.set = { auto: I(num(t.auto, -1, 2, -1)), gear: t.gear ? 1 : 0, safe: t.safe ? 1 : 0, snd: t.snd ? 1 : 0, shadow: t.shadow === 0 ? 0 : 1 };
  if (d.grit && typeof d.grit === 'object') S.grit = { s: I(num(d.grit.s, 1, 9999, 1)), n: I(num(d.grit.n, 0, 9999, 0)) };
  if (d.bal >= 2 && d.bal <= 4) { const z = d.ez; if (z && typeof z === 'object') S.ez = { s: I(num(z.s, 1, 9999, 1)), h: num(z.h, .02, 1, 1), a: num(z.a, .02, 1, 1) }; if (d.bal === 2 && S.stage > 30) { const e = ease(S, S.stage); S.ez = { s: S.stage, h: e[0] * SOFT, a: e[1] * SOFT } } } else S.ez = easeFor(S); // 2.20까지의 저장: 보통 스테이지가 세진 만큼 덜어 주고 100 스테이지에 걸쳐 돌아온다
  return S;
}
const encode = S => 'BLOCK1.' + btoa(JSON.stringify(S));
const decode = c => { c = c.replace(/\s/g, ''); if (!c.startsWith('BLOCK1.')) throw new Error('코드가 달라요'); return load(atob(c.slice(7))) };
function fmt(n) {
  n = Math.floor(n); if (n < 1e4) return n.toLocaleString('en-US');
  const u = ['', '만', '억', '조', '경', '해', '자', '양']; let i = 0, x = n; while (x >= 1e4 && i < u.length - 1) { x /= 1e4; i++ }
  return x >= 1e4 ? n.toExponential(1).replace('e+', 'e') : (x < 100 ? Math.floor(x * 10) / 10 : Math.floor(x)) + u[i];
}
const api = { SAFEP, upList, upAll, SPDS, HOUR_AT, HOUR_OPEN, HPOW, HFL, SAND, hourOpen, hourMax, speedOf, setSpeed, Hour, CURVE, EDGE, edge, lost, bonus, MSK, passive, Climb, towerUp, towerOpen, TOWER_OPEN, JOB, canUse, nextJob, canTry, KPOW, clsOf, clsInfo, lookOf, jobSk, skList, swapCost, swapClass, jobName, promote, Trial, TPOW, ROLE4, OPEN, SQUAD, MELEE, formation, isOpen, opened, lvOf, setSquad, BOSS, SKILL, SLIST, SMAX, SICON: SK.SICON, unseen, newWorn, lockLine, locks, lockMax, paid, learned, setSkill, mainAt, ROLES, ROLE, SLOTS, SLOT, RAR, TIER, TCOL, NOUN, innate, OPT, optMul, optMax, GRADE, OK, BOOM, MAXP, BAG, AREA, WAVES, LIMIT, GAP, THEMES, POS, mlv, tierOf, tierLv, theme, tierName, stageName, fresh, itemName, itemStats, score, better, tidy, SAFE, upCost, reinCost, enchCost, scrap, refund, salvage, makeItem, addItem, dismantle, canWear, equip, autoEquip, reinforce, enchant, choose, heroStats, needExp, addExp, catchUp, reward, golden, GOLD, offline, ACT, Battle, load, encode, decode, fmt, equipped, find, owner };
if (typeof module !== 'undefined') module.exports = api; else g.Core = api;
})(this);

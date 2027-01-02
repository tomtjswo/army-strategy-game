/* 꼬마 식당 규칙. 화면 코드 없이 혼자 돌아가므로 node에서도 시험할 수 있다 */
(function (root) {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];

/* ───── 데이터 ───── */
// st: 쓰는 조리대, prep: 손질 시간, cook: 불에 두는 시간(초)
const DISH = {
  ramen:   { n: '라면',       st: 'pot',   price: 4500,  cost: 1100,  prep: 1.4, cook: 7,  buy: 0,       lv: 1 },
  pork:    { n: '삼겹구이',   st: 'grill', price: 7000,  cost: 2300,  prep: 1.6, cook: 8,  buy: 0,       lv: 1 },
  rice:    { n: '주먹밥',     st: null,    price: 4000,  cost: 800,   prep: 3.4, cook: 0,  buy: 50000,   lv: 1 },
  egg:     { n: '계란말이',   st: 'grill', price: 6000,  cost: 1400,  prep: 1.6, cook: 6,  buy: 80000,   lv: 1 },
  jjigae:  { n: '김치찌개',   st: 'pot',   price: 8500,  cost: 2500,  prep: 2.0, cook: 9,  buy: 130000,  lv: 1 },
  tonkatsu:{ n: '돈가스',     st: 'fry',   price: 11000, cost: 3400,  prep: 2.2, cook: 8,  buy: 200000,  lv: 2 },
  bibim:   { n: '돌솥비빔밥', st: 'pot',   price: 12500, cost: 3700,  prep: 2.8, cook: 8,  buy: 300000,  lv: 2 },
  chicken: { n: '치킨',       st: 'fry',   price: 18000, cost: 5800,  prep: 2.2, cook: 11, buy: 550000,  lv: 3 },
  steak:   { n: '스테이크',   st: 'grill', price: 27000, cost: 9500,  prep: 2.2, cook: 9,  buy: 1000000, lv: 4 },
  pizza:   { n: '화덕피자',   st: 'oven',  price: 24000, cost: 6800,  prep: 3.0, cook: 11, buy: 900000,  lv: 4 },
  seafood: { n: '해물탕',     st: 'pot',   price: 36000, cost: 12500, prep: 3.0, cook: 13, buy: 2200000, lv: 5 },
  lobster: { n: '랍스터구이', st: 'oven',  price: 62000, cost: 24000, prep: 3.0, cook: 13, buy: 4500000, lv: 6 },
  tteok:   { n: '떡볶이',     st: 'pot',   price: 5500,  cost: 1300,  prep: 1.4, cook: 7,  buy: 60000,   lv: 1 },
  gimbap:  { n: '김밥',       st: null,    price: 5000,  cost: 1100,  prep: 4.0, cook: 0,  buy: 70000,   lv: 1 },
  udon:    { n: '우동',       st: 'pot',   price: 9000,  cost: 2500,  prep: 1.8, cook: 7,  buy: 150000,  lv: 2 },
  pajeon:  { n: '해물파전',   st: 'grill', price: 12000, cost: 3600,  prep: 2.4, cook: 8,  buy: 240000,  lv: 2 },
  curry:   { n: '카레라이스', st: 'pot',   price: 10500, cost: 3000,  prep: 2.6, cook: 8,  buy: 210000,  lv: 2 },
  burger:  { n: '수제버거',   st: 'grill', price: 14500, cost: 4600,  prep: 2.6, cook: 7,  buy: 380000,  lv: 3 },
  shrimp:  { n: '새우튀김',   st: 'fry',   price: 16000, cost: 5200,  prep: 2.2, cook: 7,  buy: 430000,  lv: 3 },
  bingsu:  { n: '과일빙수',   st: null,    price: 13000, cost: 3600,  prep: 5.0, cook: 0,  buy: 360000,  lv: 3 },
  pasta:   { n: '크림파스타', st: 'pot',   price: 20000, cost: 5900,  prep: 2.4, cook: 9,  buy: 720000,  lv: 4 },
  salmon:  { n: '연어구이',   st: 'grill', price: 25000, cost: 8600,  prep: 2.2, cook: 8,  buy: 900000,  lv: 4 },
  sushi:   { n: '모둠초밥',   st: null,    price: 23000, cost: 8000,  prep: 6.0, cook: 0,  buy: 850000,  lv: 4 },
  cake:    { n: '딸기케이크', st: 'oven',  price: 21000, cost: 5800,  prep: 3.2, cook: 10, buy: 800000,  lv: 4 },
  galbi:   { n: '갈비찜',     st: 'pot',   price: 39000, cost: 13500, prep: 3.0, cook: 13, buy: 2400000, lv: 5 },
  sashimi: { n: '모둠회',     st: null,    price: 48000, cost: 18000, prep: 7.0, cook: 0,  buy: 3600000, lv: 6 },
};
// 재료. 냉장고에서 꺼낼 때와 손질할 때 손에 들려 보인다
const ING = { noodle: '면', egg: '달걀', onion: '대파', meat: '고기', lettuce: '상추', garlic: '마늘', rice: '쌀', seaweed: '김', carrot: '당근', kimchi: '김치', tofu: '두부', ricecake: '떡', chili: '고추', fishcake: '어묵', shrimp: '새우', clam: '조개', potato: '감자', flour: '밀가루', chicken: '닭고기', tomato: '토마토', cheese: '치즈', mushroom: '버섯', milk: '우유', salmon: '연어', fish: '생선', lemon: '레몬', berry: '딸기', lobster: '랍스터', cabbage: '양배추', bean: '팥' };
/* 조리법. '|'로 단계를 나눈다. 재료#칼질시간>조리대:익는시간. water는 물 받기, flip은 뒤집기.
   조리대가 없는 단계는 도마 일이고, 마지막 조리대 뒤에 오는 단계는 꺼낸 다음 곁들이는 일이다.
   조리대를 옮기는 요리는 불판, 튀김기, 냄비, 화덕 순서로만 옮긴다(서로 기다리다 멈추지 않게) */
const RECIPE = {
  ramen: 'water>pot:5|noodle>pot:4|egg,onion#1>pot:3', pork: 'meat#1>grill:5|flip>grill:4|garlic>grill:3|lettuce#.5', rice: 'rice#1.5|carrot#1|seaweed#1.2', egg: 'egg,carrot#1>grill:4|onion#.8>grill:3|flip>grill:3',
  jjigae: 'kimchi,meat#1>pot:4|water>pot:5|tofu#.8>pot:3', tteok: 'water>pot:4|ricecake,chili>pot:4|fishcake#.8>pot:3', gimbap: 'rice#1.2|carrot,egg#1.6|seaweed#1.6', tonkatsu: 'meat#1|flour,egg#1>fry:5|flip>fry:4|cabbage#.8',
  bibim: 'rice,water>pot:5|carrot,mushroom#1.2>pot:3|egg>pot:3', udon: 'water>pot:5|noodle>pot:4|fishcake,onion#1>pot:3', pajeon: 'flour,egg#1|onion,shrimp#1>grill:5|flip>grill:4', curry: 'carrot,potato#1.2>grill:4|water>pot:6|rice#.5',
  chicken: 'chicken,garlic#1|flour#.8>fry:6|flip>fry:5', burger: 'meat#.8>grill:4|flip>grill:3|cheese>grill:2|lettuce,tomato#1', shrimp: 'shrimp#.8|flour#.8>fry:4|flip>fry:3|lemon#.5', bingsu: 'milk#1.6|bean#.9|berry#1.2',
  steak: 'meat,garlic#.8>grill:5|flip>grill:4|potato,mushroom#1>grill:3', pizza: 'flour#1.6|tomato,mushroom#1|cheese#.6>oven:8', pasta: 'water>pot:4|noodle>pot:4|milk,mushroom#1>pot:4', salmon: 'salmon,garlic#.8>grill:4|flip>grill:4|lemon,onion#.6',
  sushi: 'rice#1.4|salmon,shrimp#2|egg#1.4', cake: 'flour,egg,milk#1.6>oven:7|milk#.8|berry#.8', seafood: 'water,onion#.8>pot:5|clam,shrimp#1>pot:4|chili#.6>pot:4', galbi: 'meat,garlic#1>grill:5|water>pot:6|carrot,potato#1.2>pot:5',
  lobster: 'water,lobster>pot:6|cheese,garlic#.8>oven:7|lemon#.4', sashimi: 'fish#2.2|salmon#1.6|lemon#.7',
};
const SHELF = new Set(['noodle', 'rice', 'seaweed', 'ricecake', 'flour', 'potato', 'onion', 'garlic', 'bean', 'chili', 'tomato']), CUT_N = { flour: '반죽하기', rice: '밥 펴기', milk: '섞기', shrimp: '손질하기', fish: '회 뜨기' }, HEAT_N = { pot: '끓이기', grill: '굽기', fry: '튀기기', oven: '굽기' };
const FEW = .42, DEAR = 1.95; // 일이 오래 걸리고 하루가 짧은 만큼 손님은 줄이고 한 그릇 값은 올린다
for (const k in DISH) { const d = DISH[k]; d.base = d.price; d.price = Math.round(d.price * DEAR * 1.08 / 100) * 100; d.cost = Math.round(d.cost * DEAR / 100) * 100; d.steps = RECIPE[k].split('|').map(t => { const [, items, cut, to, heat] = t.match(/^([a-z,]+)(?:#([\d.]+))?(?:>(\w+):(\d+))?$/), l = items.split(','); return { items: l.filter(x => x !== 'flip'), flip: l[0] === 'flip', cut: +cut || 0, to: to || null, heat: +heat || 0 } });
  d.last = d.steps.map(x => !!x.to).lastIndexOf(true); d.ing = [...new Set(d.steps.flatMap(x => x.items))].filter(x => x !== 'water') }
const firstSt = id => (DISH[id].steps.find(x => x.to) || {}).to || null;
const stepText = p => { const n = p.items.map(x => x === 'water' ? '물' : ING[x]).join(', '), v = HEAT_N[p.to]; return p.to && p.items.join() === 'water' ? '물 붓고 ' + v : p.flip ? (p.to === 'fry' ? '한 번 더 튀기기' : '뒤집어 굽기') : p.to ? `${n} ${p.cut ? '손질해 ' : ''}넣고 ${v}` : `${n} ${CUT_N[p.items[0]] || '썰기'}` };
const SEASON = ['봄', '여름', '가을', '겨울'], season = s => Math.floor((s.day - 1) / 7) % 4; // 일주일마다 계절이 바뀐다
const ST = { grill: { n: '불판', verb: '굽기', base: 60000, lv: 1 }, pot: { n: '냄비', verb: '끓이기', base: 60000, lv: 1 }, fry: { n: '튀김기', verb: '튀기기', base: 110000, lv: 2 }, oven: { n: '화덕', verb: '화덕 굽기', base: 380000, lv: 4 } };
// [가로, 테이블 줄 수, 알바 정원, 하루 월세, 넓히는 값]
const SIZE = [[8, 2, 2, 6000, 0], [8, 3, 3, 10000, 140000], [12, 3, 5, 17000, 360000], [12, 4, 7, 36000, 900000], [16, 4, 9, 66000, 2200000], [16, 5, 12, 108000, 5000000]];
const SIZE_N = ['골목 분식집', '동네 밥집', '소문난 식당', '번화가 레스토랑', '유명 맛집', '전설의 대식당'];
const UP = {
  fire:   { n: '센 불',       d: '요리가 8% 빨리 익어요',            base: 50000,  g: 1.9, max: 5, lv: 1 },
  timer:  { n: '주방 타이머', d: '음식이 타기까지 3초 더 버텨요',    base: 30000,  g: 1.9, max: 4, lv: 1 },
  fridge: { n: '신선 냉장고', d: '재료가 신선해져 맛이 올라요',      base: 50000,  g: 1.9, max: 5, lv: 1 },
  plate:  { n: '접시 더 사기', d: '접시가 3장 늘어요',               base: 18000,  g: 1.4, max: 14, lv: 1 },
  sink:   { n: '넓은 싱크대', d: '설거지가 25% 빨라져요',            base: 40000,  g: 1.9, max: 4, lv: 1 },
  washer: { n: '식기세척기',  d: '설거지를 혼자서 해요. 올리는 건 사람이 해요',      base: 420000, g: 2.4, max: 3, lv: 3 },
  deco:   { n: '인테리어',    d: '예쁜 가게라 손님이 더 오래 기다려요', base: 55000, g: 2, max: 5, lv: 1, open: 'room' },
  ad:     { n: '전단지 홍보', d: '찾아오는 손님이 10% 늘어요',       base: 40000,  g: 1.9, max: 5, lv: 1 },
  togo:   { n: '포장 창구',   d: '배달 기사가 음식을 가지러 와요. 자리를 안 쓰고 값도 20% 더 받아요', base: 120000, g: 1.9, max: 4, lv: 1, open: 'togo' },
};
const STAT = { cook: '요리', speed: '발', hand: '손', sin: '성실', iq: '센스' }, SKILL = ['cook', 'speed', 'hand'], keysOf = p => p.pay || p.days ? Object.keys(STAT) : SKILL; // 성실과 센스는 알바에게만 있다
const iqN = l => l, weak = l => Math.pow(Math.max(0, 7 - l) / 6, 1.4); // 7 이상이면 실수하지 않는다
const STAT_D = { cook: '한 단계마다 맛이 4점씩 좋아지고, 다 익은 음식을 빨리 알아채요', speed: '한 단계마다 걸음이 8%쯤 빨라져요', hand: '한 단계마다 손질·서빙·청소가 12%쯤 빨라져요', sin: '낮으면 일하다 말고 가게 밖으로 나가서 쉬어요', iq: '낮으면 멍하니 있거나, 길을 헷갈리거나, 음식을 떨어뜨려요' };
// 맡길 수 있는 일 네 가지. role은 'all'(알아서) 또는 고른 일을 쉼표로 이은 글이고, 고른 일만 한다
const ROLE = { cook: '요리', hall: '서빙', clean: '정리', wash: '설거지' };
const ROLE_T = { cook: ['cook', 'add', 'take', 'burnt'], hall: ['seat', 'order', 'serve', 'persuade', 'wake'], clean: ['clear', 'sweep', 'mop'], wash: ['wash'] };
const toRole = r => { r = typeof r === 'string' ? r : ''; const l = Object.keys(ROLE).filter(k => (r === 'kitchen' ? 'cook,wash' : r).split(',').includes(k)); return !l.length || l.length > 3 ? 'all' : l.join() };
const does = (p, t) => p.role === 'all' || t === 'fuse' || p.role.split(',').some(k => ROLE_T[k] && ROLE_T[k].includes(t)); // 전기는 누구나 고친다
const flipRole = (p, k) => { if (k === 'all') return p.role = 'all'; const l = p.role === 'all' ? [] : p.role.split(','), i = l.indexOf(k); i < 0 ? l.push(k) : l.splice(i, 1); return p.role = toRole(l.join()) };
const roleName = p => { if (p.role === 'all') return '알아서'; const l = p.role.split(','); return l.length > 2 ? `${ROLE[l[0]]} 외 ${l.length - 1}` : l.map(k => ROLE[k]).join(', ') }, noOne = l => Object.keys(ROLE).filter(k => !l.some(p => p.role === 'all' || p.role.split(',').includes(k)));
// m 손님 수, k [손님 종류, 비율], like 잘 팔리는 요리, tip 팁, ing 재료비, d0 처음 나오는 날, sn 나오는 계절
const HOT = ['ramen', 'jjigae', 'seafood', 'udon', 'tteok', 'galbi'], COOL = ['bingsu', 'sushi', 'sashimi', 'cake'];
const EVENT = {
  normal: { n: '평범한 날', d: '여느 때와 같은 하루예요', m: 1 },
  rain:   { n: '비 오는 날', d: '손님이 적고, 뜨끈한 국물을 찾아요', m: .72, like: HOT, w: 10, sn: [0, 2, 3] },
  week:   { n: '주말', d: '손님이 몰려와요. 각오하세요', m: 1.35 },
  blog:   { n: '맛집 블로거 방문', d: '블로거의 별점은 다섯 배로 쳐요', m: 1, w: 7 },
  heat:   { n: '무더운 날', d: '시원한 빙수와 초밥이 잘 팔려요', m: .95, like: COOL, w: 12, sn: [1] },
  exam:   { n: '시험 끝난 날', d: '학생들이 우르르 몰려와요', m: 1.2, k: ['student', .45], w: 7 },
  sale:   { n: '시장 할인 날', d: '재료비가 30% 싸요', m: 1, ing: .7, w: 7 },
  star:   { n: '연예인 방문 소문', d: '구경 온 손님이 많고 관광객도 많아요', m: 1.3, k: ['tourist', .3], w: 6 },
  fest:   { n: '동네 축제', d: '들뜬 손님들이 팁을 두 배로 줘요', m: 1.15, w: 7 },
  soccer: { n: '축구 하는 날', d: '치킨, 피자, 햄버거를 많이 찾아요', m: 1.2, like: ['chicken', 'pizza', 'burger', 'shrimp'], w: 6, d0: 6 },
  payday: { n: '월급날', d: '지갑이 두둑해요. 부자 손님이 늘고 팁도 후해요', m: 1.12, k: ['rich', .2], tip: .06, w: 6, d0: 8 },
  tour:   { n: '관광버스 오는 날', d: '관광객이 많이 와요. 만족하면 내일 손님도 늘어요', m: 1.22, k: ['tourist', .5], w: 5, d0: 9 },
  elder:  { n: '경로잔치 날', d: '느긋한 어르신 손님이 많아요. 천천히 해도 돼요', m: 1.1, k: ['slow', .5], w: 5, d0: 10 },
  dear:   { n: '재료값 오른 날', d: '시장에 물건이 모자라요. 재료비가 25% 비싸요', m: 1, ing: 1.25, w: 5, d0: 11 },
  gour:   { n: '미식가 모임 날', d: '맛에 까다로운 손님이 많아요. 맛있으면 팁이 후해요', m: 1.05, k: ['gourmet', .4], w: 5, d0: 12 },
  rush:   { n: '회사 행사 날', d: '바쁜 직장인이 많아요. 빨리 내면 팁을 줘요', m: 1.15, k: ['hurry', .4], w: 5, d0: 13 },
  dust:   { n: '미세먼지 심한 날', d: '나들이 손님은 적은데 고기 구이를 많이 찾아요', m: .82, like: ['pork', 'galbi', 'steak'], w: 5, sn: [0, 2, 3], d0: 14 },
  snow:   { n: '눈 오는 날', d: '손님이 적은 대신 뜨끈한 요리가 잘 팔리고 팁이 늘어요', m: .85, like: HOT, tip: .05, w: 14, sn: [3], d0: 15 },
  sweet:  { n: '달콤한 날', d: '빙수와 케이크를 찾는 손님이 많아요', m: 1.12, like: ['bingsu', 'cake'], tip: .03, w: 5, d0: 16 },
};
const mkEv = s => { if (s.day % 7 === 6 || s.day % 7 === 0) return 'week'; if (s.day < 3 || Math.random() < .42) return 'normal'; const l = Object.keys(EVENT).filter(k => EVENT[k].w && s.day >= (EVENT[k].d0 || 3) && (!EVENT[k].sn || EVENT[k].sn.includes(season(s))) && k !== s.ev); let u = Math.random() * l.reduce((a, k) => a + EVENT[k].w, 0); return l.find(k => (u -= EVENT[k].w) <= 0) || 'normal' };
// 알바 특징. w는 부르는 일당에 곱한다
const TRAIT = {
  smile:  { n: '미소천사', d: '서빙한 손님이 팁을 더 줘요', w: 1.12 },
  frugal: { n: '알뜰이', d: '요리할 때 재료비를 15% 아껴요', w: 1.12 },
  chef:   { n: '손맛', d: '만든 음식이 더 맛있어요', w: 1.15 },
  careful:{ n: '꼼꼼이', d: '다 익은 음식을 바로 알아채요', w: 1.1 },
  mood:   { n: '분위기 메이커', d: '같이 일하는 모두가 5% 빨라져요', w: 1.15 },
  strong: { n: '강심장', d: '진상 손님을 두 배 빨리 설득해요', w: 1.08 },
  tidy:   { n: '설거지 달인', d: '설거지가 60% 빨라요', w: 1.08 },
  loyal:  { n: '의리파', d: '재계약할 때 일당을 안 올려요', w: 1.05 },
  clumsy: { n: '덜렁이', d: '치우다가 가끔 접시를 깨요', w: .72, bad: 1 },
  smoke:  { n: '흡연자', d: '하루에 한두 번 담배 피우러 잠깐 나가요', w: .86, bad: 1 },
  phone:  { n: '휴대폰 중독', d: '틈만 나면 휴대폰을 봐요', w: .84, bad: 1 },
  eater:  { n: '먹보', d: '재료를 몰래 집어 먹어 재료비가 12% 더 들어요', w: .86, bad: 1 },
  singer: { n: '흥부자', d: '흥얼거려서 기다리는 손님이 덜 지쳐요', w: 1.1 },
  lazy:   { n: '느긋이', d: '일과 일 사이에 자주 쉬어요', w: .78, bad: 1 },
};
// 강화하면 무엇이 얼마나 달라지나. l단계일 때의 값을 글로 돌려준다
const pc = v => Math.round(v * 100) + '%', FX = {
  fire: l => '익는 시간 ' + pc(Math.pow(.92, l)), timer: l => `타기까지 ${20 + l * 3}초`, fridge: l => `맛 +${(l * 3.5).toFixed(1).replace('.0', '')}점`, plate: l => `접시 ${6 + l * 3}장`, sink: l => '설거지 속도 ' + pc(1 + l * .25), washer: l => l ? `${(4 / l).toFixed(1).replace('.0', '')}초마다 한 장` : '없음', deco: l => '손님이 기다리는 시간 ' + pc(1 + l * .1), ad: l => '찾아오는 손님 ' + pc(1 + l * .1), togo: l => `하루 포장 ${l * 3}건`,
  cheer: l => `응원 ${25 + l * 5}초`, talk: l => '설득 속도 ' + pc(1 + l * .4), lead: l => '모두의 일 속도 ' + pc(1 + l * .04), eye: l => '알아채는 시간 ' + pc(1 - l * .2),
};
const fxText = (k, l, max) => { if (l >= max) return '지금 ' + FX[k](l); const a = FX[k](l), b = FX[k](l + 1), A = a.split(' '), B = b.split(' '), z = B.pop(); return `${a} → ${A.length > 1 && A.slice(0, -1).join() === B.join() ? z : b}` }; // 앞말이 같으면 한 번만 쓴다
/* 처음엔 잠겨 있다가 장사가 궤도에 오르면 열리는 것. f는 [지금, 목표] */
/* 꾸미기: t f는 바닥, w는 뒷벽. p는 분위기 점수이고 1점마다 팁이 1% 는다 */
const FUR = {
  cactus: { n: '선인장', t: 'f', c: 15000, p: 1, lv: 1 }, frame: { n: '풍경 그림', t: 'w', c: 18000, p: 1, lv: 1 }, monstera: { n: '큰 화분', t: 'f', c: 30000, p: 1, lv: 1 }, clock: { n: '벽시계', t: 'w', c: 35000, p: 1, lv: 1 }, lampst: { n: '스탠드 조명', t: 'f', c: 55000, p: 2, lv: 1 }, teddy: { n: '곰 인형', t: 'f', c: 80000, p: 2, lv: 1 },
  hang: { n: '벽 화분', t: 'w', c: 90000, p: 2, lv: 2 }, books: { n: '책장', t: 'f', c: 130000, p: 2, lv: 2 }, tank: { n: '어항', t: 'f', c: 240000, p: 3, lv: 2 }, neon: { n: '하트 네온', t: 'w', c: 260000, p: 3, lv: 2 }, cat: { n: '캣타워', t: 'f', c: 380000, p: 3, lv: 3 }, arcade: { n: '오락기', t: 'f', c: 600000, p: 4, lv: 3 },
  tv: { n: '벽걸이 TV', t: 'w', c: 700000, p: 4, lv: 3 }, juke: { n: '주크박스', t: 'f', c: 1100000, p: 5, lv: 4 }, trophy: { n: '트로피 선반', t: 'w', c: 1500000, p: 5, lv: 4 }, fount: { n: '작은 분수', t: 'f', c: 2600000, p: 7, lv: 5 }, gold: { n: '황금 요리사상', t: 'f', c: 8000000, p: 10, lv: 6 },
  chalk: { n: '메뉴 칠판', t: 'w', c: 24000, p: 1, lv: 1 }, mirror: { n: '둥근 거울', t: 'w', c: 45000, p: 1, lv: 1 }, gumball: { n: '뽑기 기계', t: 'f', c: 70000, p: 2, lv: 1 }, balloon: { n: '풍선 다발', t: 'f', c: 28000, p: 1, lv: 1 }, peng: { n: '펭귄 인형', t: 'f', c: 95000, p: 2, lv: 2 }, coat: { n: '옷걸이', t: 'f', c: 40000, p: 1, lv: 1 }, umb: { n: '우산꽂이', t: 'f', c: 26000, p: 1, lv: 1 },
  duck: { n: '왕 오리', t: 'f', c: 120000, p: 2, lv: 2 }, fish: { n: '물고기 액자', t: 'w', c: 110000, p: 2, lv: 2 }, dreamc: { n: '드림캐처', t: 'w', c: 65000, p: 2, lv: 1 }, gclock: { n: '괘종시계', t: 'f', c: 320000, p: 3, lv: 3 }, guitar: { n: '기타', t: 'f', c: 210000, p: 3, lv: 2 }, tree: { n: '크리스마스 트리', t: 'f', c: 420000, p: 3, lv: 3 }, robot: { n: '안내 로봇', t: 'f', c: 900000, p: 4, lv: 4 }, piano: { n: '꼬마 피아노', t: 'f', c: 1400000, p: 5, lv: 4 },
}, FUR_MAX = 4;
const COS = { crown: { n: '왕관 사장님', c: 0 }, chef: { n: '요리사', c: 40000 }, casual: { n: '동네 산책', c: 60000 }, suit: { n: '멋쟁이 신사', c: 120000 }, bear: { n: '곰돌이 잠옷', c: 180000 }, hanbok: { n: '한복', c: 260000 }, pirate: { n: '해적 선장', c: 400000 }, santa: { n: '산타', c: 550000 }, wizard: { n: '마법사', c: 800000 }, dino: { n: '공룡 잠옷', c: 1200000 }, hero: { n: '슈퍼 히어로', c: 2000000 }, astro: { n: '우주 비행사', c: 5000000 }, king: { n: '외식왕', c: 0, win: 1 },
  farmer: { n: '농부', c: 70000 }, rabbit: { n: '토끼 잠옷', c: 150000 }, bee: { n: '꿀벌', c: 160000 }, cowboy: { n: '카우보이', c: 220000 }, penguin: { n: '펭귄 잠옷', c: 240000 }, detect: { n: '탐정', c: 300000 }, sailor: { n: '선원', c: 200000 }, ninja: { n: '닌자', c: 450000 }, rock: { n: '록 스타', c: 700000 }, royal: { n: '공주님', c: 900000 }, snowm: { n: '눈사람', c: 350000 } };
/* 치장: 보기에만 좋은 값싼 꾸미기. [이름, 값, 모양, 색...] 모양은 skin.js가 그린다. g는 묶음, 한 번 사면 모든 점포에서 쓴다 */
const SKIN = {
  floor: { n: '바닥', g: 'deck', l: {
    cream: ['크림 헤링본', 5000, 'wood', '#f0d9b0', '#e3c795'], choc: ['초코 체크', 4000, 'check', '#f6e3c4', '#8a5a3c'], purple: ['보라 체크', 4000, 'check', '#ffffff', '#cdb6ec'], rosem: ['분홍 대리석', 9000, 'marble', '#fbe3e6', '#e6b3bb'], night: ['밤하늘 벌집', 8000, 'hex', '#39406e', '#6f7bc0'], candyd: ['사탕 물방울', 6000, 'dots', '#e8f8ff', '#ff9ec0'],
    oak: ['참나무 마루', 2000, 'wood', '#dfa066', '#d6955a'], walnut: ['호두나무 마루', 3000, 'wood', '#8a5a3c', '#7d5034'], white: ['하얀 마루', 3000, 'wood', '#f3ebdf', '#e8ddcc'], grey: ['잿빛 마루', 3000, 'wood', '#b9b4ac', '#aca69d'], pinkw: ['분홍 마루', 4000, 'wood', '#f6c6cc', '#efb6be'],
    chess: ['체스판', 4000, 'check', '#f7f4ee', '#3a3f45'], mint: ['민트 체크', 4000, 'check', '#ffffff', '#a9dccb'], berry: ['딸기 체크', 4000, 'check', '#fff4f4', '#ffb9c6'], sky: ['하늘 체크', 4000, 'check', '#ffffff', '#aed5ef'], lemon: ['레몬 체크', 4000, 'check', '#fffbe6', '#ffe07a'],
    brick: ['벽돌 바닥', 5000, 'brick', '#c9785a', '#e8c9b4'], stone: ['돌길', 5000, 'stone', '#b5b8ba', '#8f9396'], tatami: ['다다미', 6000, 'tatami', '#c9cf8f', '#5b6b3a'], marble: ['대리석', 9000, 'marble', '#f6f4f1', '#c9c6c2'], black: ['검은 대리석', 9000, 'marble', '#33363c', '#6a6f78'],
    dots: ['물방울', 5000, 'dots', '#fff1dc', '#ff9c7a'], hex: ['벌집 타일', 6000, 'hex', '#ffe7a8', '#e8a93a'], hearts: ['하트 바닥', 7000, 'heart', '#ffeaf0', '#ff9ab5'], stars: ['별밤 바닥', 8000, 'star', '#39406e', '#ffe08a'], grass: ['잔디밭', 7000, 'grass', '#8fcf6a', '#6fb552'],
    sand: ['모래사장', 7000, 'grass', '#f0dcae', '#dcc186'], terra: ['테라조', 8000, 'terra', '#f4efe8', '#e2876a'], wave: ['물결 타일', 8000, 'wave', '#d8f0f7', '#5fb3d4'], gold: ['황금 마름모', 20000, 'diamond', '#fff3cf', '#e0b04a'] } },
  kit: { n: '주방 바닥', g: 'deck', l: {
    pink: ['분홍 체크', 1500, 'check', '#ffffff', '#ffc2d2'], mintk: ['민트 타일', 2000, 'tile', '#e4f7f0', '#9ad6c2'], brickk: ['벽돌 주방', 3000, 'brick', '#c9785a', '#e8c9b4'], starry: ['별 주방', 4000, 'star', '#434a80', '#ffe59a'],
    grey: ['회색 체크', 1500, 'check', '#eceff1', '#b9c3cb'], red: ['빨강 체크', 1500, 'check', '#fff6ee', '#ef8f7d'], yel: ['노랑 체크', 1500, 'check', '#fffbe8', '#ffd76a'], navy: ['남색 체크', 1500, 'check', '#eef3fa', '#5f7fb0'], white: ['하얀 타일', 2000, 'tile', '#ffffff', '#d3dde2'],
    wood: ['나무 주방', 2500, 'wood', '#d9a873', '#cf9b64'], hex: ['벌집 주방', 3000, 'hex', '#eaf6f2', '#8cc9b6'], dots: ['물방울 주방', 3000, 'dots', '#fff3f6', '#ffa9bf'], black: ['검은 돌 주방', 4000, 'marble', '#3a3d43', '#737983'], wave: ['물결 주방', 4000, 'wave', '#e3f3f8', '#7cc0da'] } },
  wall: { n: '벽', g: 'deck', l: {
    peach: ['복숭아 벽', 2000, 'plain', '#ffd9bf', '#f7c4a4'], olive: ['올리브 벽', 2000, 'plain', '#c9cf9f', '#b5bc87'], strp: ['분홍 줄무늬', 3000, 'stripe', '#fff4f6', '#ffbccb'], snowf: ['흰 통나무', 5000, 'plank', '#efe6d8', '#d9ccb8'], dia: ['민트 마름모', 5000, 'diamond', '#dff3ec', '#8fcab6'], honey: ['벌집 벽지', 5000, 'hex', '#fff0c2', '#f0c04f'],
    cream: ['크림 벽', 2000, 'plain', '#fbeed3', '#f0ddb6'], mint: ['민트 벽', 2000, 'plain', '#bfe6d5', '#a5d6c1'], sky: ['하늘 벽', 2000, 'plain', '#bfe0f2', '#a4cee6'], pink: ['분홍 벽', 2000, 'plain', '#ffd3da', '#f7bcc6'], lav: ['연보라 벽', 2000, 'plain', '#dccff0', '#c9b8e4'], navy: ['남색 벽', 3000, 'plain', '#3d4f74', '#33436a'],
    brick: ['빨간 벽돌', 4000, 'brick', '#c56f54', '#ecd0be'], wbrick: ['하얀 벽돌', 4000, 'brick', '#f6f1ea', '#d5ccc0'], strip: ['노랑 줄무늬', 3000, 'stripe', '#fff6da', '#ffdf8a'], strb: ['파랑 줄무늬', 3000, 'stripe', '#f2f9fd', '#a9d2ea'], strr: ['빨강 줄무늬', 3000, 'stripe', '#fff4ee', '#f0998a'],
    wood: ['통나무 벽', 5000, 'plank', '#c18a57', '#a87343'], dots: ['물방울 벽', 3000, 'dots', '#fff3e2', '#f5b48c'], heart: ['하트 벽지', 4000, 'heart', '#fff0f4', '#ffb0c4'], leaf: ['나뭇잎 벽지', 5000, 'leaf', '#eef6df', '#8fbf73'], star: ['별밤 벽지', 5000, 'star', '#434a80', '#ffe59a'],
    cloud: ['구름 벽지', 5000, 'cloud', '#a9d8f0', '#ffffff'], tile: ['목욕탕 타일', 4000, 'tile', '#e9f6fa', '#a8d3e2'], gold: ['황금 무늬', 15000, 'diamond', '#7d3040', '#d9a441'] } },
  light: { n: '벽 장식줄', g: 'deck', l: {
    cbulb: ['파란 전구줄', 3000, 'bulb', '#9fd8ff'], glamp: ['초록 등롱', 5000, 'lamp', '#4fb37a'], rflag: ['무지개 깃발', 3000, 'flag', '#ef6a5a', '#ffd85a', '#6cc26f', '#5fa8e0'], fall: ['단풍 덩굴', 4000, 'leaf', '#d9772f', '#f0b03a'],
    none: ['없음', 0, 'none'], bulb: ['전구줄', 3000, 'bulb', '#ffe08a'], color: ['알록달록 전구', 3000, 'bulb', '#ff7f6b', '#ffd257', '#7ccf9a', '#7fbdf0'], flag: ['삼각 깃발', 2000, 'flag', '#ef6a5a', '#ffd257', '#5cb89a', '#6fa3dc'], pflag: ['분홍 깃발', 2000, 'flag', '#ff9ab5', '#ffffff', '#ffd3de'],
    lamp: ['빨간 등롱', 5000, 'lamp', '#e2473c'], ylamp: ['노란 등롱', 5000, 'lamp', '#ffc24a'], star: ['별 조명', 5000, 'star', '#ffe37a'], heart: ['하트 조명', 5000, 'heart', '#ff7f9f'], snow: ['눈송이', 4000, 'snow', '#ffffff'], leaf: ['초록 덩굴', 4000, 'leaf', '#5cae52', '#7cc562'], fish: ['물고기 깃발', 5000, 'fish', '#ff7f6b', '#5fb3d4', '#ffd257'] } },
  sign: { n: '간판', g: 'deck', l: {
    green: ['초록 간판', 3000, 'plain', '#3f8f6e', '#ffffff', '#fff3da'], purp: ['보라 네온', 9000, 'neon', '#2a2145', '#c9a6ff', '#ffd23e'], gold: ['황금 간판', 15000, 'bulb', '#5b1a2a', '#ffdf85', '#ffc933'],
    wood: ['나무 간판', 3000, 'plain', '#9c6440', '#fff3da', '#6f4329'], white: ['하얀 간판', 3000, 'plain', '#fffaf2', '#43231a', '#d9cbb4'], black: ['칠판 간판', 3000, 'plain', '#2f4a42', '#ffffff', '#a8713f'], pink: ['분홍 간판', 3000, 'plain', '#ff8fab', '#ffffff', '#fff0f4'], blue: ['파란 간판', 3000, 'plain', '#2f78b8', '#ffffff', '#ffd257'],
    bulb: ['전구 간판', 7000, 'bulb', '#c23f33', '#fff3da', '#ffd257'], movie: ['극장 간판', 7000, 'bulb', '#fff8e6', '#2b2b33', '#ff7f6b'], neon: ['네온 간판', 9000, 'neon', '#2b2540', '#ff8fd0', '#6fe0d0'], neonb: ['파란 네온', 9000, 'neon', '#1f2a40', '#8fe0ff', '#ffd23e'], heart: ['하트 간판', 6000, 'heart', '#ff6f8f', '#ffffff', '#ffd3de'], snow: ['눈 덮인 간판', 6000, 'snow', '#3f6fa3', '#ffffff', '#ffffff'], leaf: ['넝쿨 간판', 6000, 'leaf', '#8a5a3c', '#fff6e2', '#6fb552'], gold: ['황금 간판', 20000, 'bulb', '#e0b04a', '#5a3210', '#fff3cf'] } },
  awn: { n: '차양', g: 'deck', l: {
    mint: ['민트 줄무늬', 2000, 'awn', '#8fd6c0', '#ffffff'], oran: ['주황 줄무늬', 2000, 'awn', '#ff9a3c', '#fffaf0'], berry: ['딸기 우유', 4000, 'awn', '#ff8fa8', '#ffe3ea', '#fff8f9'],
    red: ['빨강 줄무늬', 2000, 'awn', '#e2573f', '#fffaf0'], blue: ['파랑 줄무늬', 2000, 'awn', '#3f86c4', '#ffffff'], green: ['초록 줄무늬', 2000, 'awn', '#3f9d74', '#ffffff'], yel: ['노랑 줄무늬', 2000, 'awn', '#ffc83d', '#fffaf0'], pink: ['분홍 줄무늬', 2000, 'awn', '#ff9ab5', '#ffffff'], pur: ['보라 줄무늬', 2000, 'awn', '#8f6fc9', '#f6efff'],
    black: ['흑백 줄무늬', 3000, 'awn', '#33363c', '#ffffff'], italy: ['이탈리아', 3000, 'awn', '#3f9d5a', '#ffffff', '#d9483b'], rain: ['무지개', 5000, 'awn', '#ef6a5a', '#ffa94d', '#ffd85a', '#6cc26f', '#5fa8e0', '#9a78d0'], candy: ['솜사탕', 4000, 'awn', '#ffb9d0', '#b9e3f5', '#fff3c4'], choco: ['초코 바닐라', 3000, 'awn', '#7a4a32', '#f6e3c4'], gold: ['금빛 차양', 12000, 'awn', '#d9a441', '#fff3cf'] } },
  mat: { n: '문 앞 매트', g: 'deck', l: {
    green: ['초록 매트', 1000, 'line', '#3f8f6e', '#8fd0b0'], blue: ['파랑 매트', 1000, 'line', '#2f6fa8', '#9ccbec'], heart: ['하트 매트', 1500, 'heart', '#fff0f4', '#ff6f8f'], star: ['별 매트', 1500, 'star', '#39406e', '#ffe08a'], paw: ['발바닥 매트', 1500, 'paw', '#f4e0c4', '#8a5a3c'], smile: ['웃는 매트', 1500, 'smile', '#ffd84d', '#4a2a1a'], fish: ['생선 매트', 1500, 'fish', '#d3ecf6', '#3f86b0'], stripe: ['줄무늬 매트', 1000, 'bars', '#fffaf0', '#e2573f'], gold: ['레드 카펫', 5000, 'long', '#b8283a', '#e8b64c'] } },
  table: { n: '테이블', g: 'tbl', l: {
    wood: ['민무늬 나무', 2000, 'sq', '#a8713f', '#d99f63', '#c98d52', 'plank'], ging: ['빨강 체크보', 3000, 'sq', '#a8713f', '#ffffff', '#ef7f70', 'check'], gingb: ['파랑 체크보', 3000, 'sq', '#a8713f', '#ffffff', '#7fb3dc', 'check'], lace: ['하얀 식탁보', 3000, 'sq', '#e8dccb', '#ffffff', '#e8dccb', 'edge'], strip: ['줄무늬 식탁보', 3000, 'sq', '#a8713f', '#fff6e2', '#6cb8a0', 'bars'],
    round: ['둥근 나무', 3000, 'rd', '#a8713f', '#d99f63', '#c98d52', 'ring'], cafe: ['카페 원탁', 4000, 'rd', '#4a4340', '#ffffff', '#d9d4ce', 'ring'], pizza: ['피자 테이블', 6000, 'rd', '#d9954a', '#ffd257', '#d8402c', 'pizza'], cookie: ['쿠키 테이블', 6000, 'rd', '#b9763f', '#d99a5a', '#5a3424', 'chips'], donut: ['도넛 테이블', 6000, 'rd', '#d99a5a', '#ff9ec0', '#ffffff', 'sprk'], melon: ['수박 테이블', 6000, 'rd', '#3f9d5a', '#ff6a5c', '#33302f', 'seed'],
    hex: ['벌집 테이블', 5000, 'hx', '#e0a23a', '#ffd76a', '#e0a23a', 'edge'], oct: ['팔각상', 5000, 'oc', '#5a2f22', '#8a4a32', '#d9a441', 'ring'], flower: ['꽃 테이블', 7000, 'fl', '#ff9ab5', '#ffc2d2', '#ffd84d', 'mid'], heart: ['하트 테이블', 7000, 'ht', '#e85f7f', '#ff94ad', '#ffffff', 'none'], cloud: ['구름 테이블', 7000, 'cl', '#cfe6f2', '#ffffff', '#ffffff', 'none'],
    barrel: ['술통 테이블', 6000, 'br', '#8a5a38', '#c98d52', '#5b636b', 'ring'], log: ['그루터기', 6000, 'lg', '#7a4e32', '#e3bd86', '#b98a52', 'ring'], marble: ['대리석 테이블', 9000, 'sq', '#c9c6c2', '#f8f6f3', '#c9c6c2', 'vein'], glass: ['유리 테이블', 9000, 'rd', '#5b636b', '#c9ecf7', '#ffffff', 'ring'], night: ['별밤 테이블', 8000, 'rd', '#2f355e', '#454d85', '#ffe08a', 'star'], gold: ['황금 테이블', 25000, 'oc', '#c9922e', '#ffdf85', '#ffffff', 'ring'] } },
  chair: { n: '의자', g: 'tbl', l: {
    wood: ['나무 의자', 1500, 'chair', '#c98d52', '#7b4e30'], white: ['하얀 의자', 1500, 'chair', '#ffffff', '#b8a894'], mint: ['민트 의자', 1500, 'chair', '#7fd0b4', '#7b4e30'], stool: ['빨간 스툴', 1500, 'stool', '#e2573f', '#4a4340'], ystool: ['노란 스툴', 1500, 'stool', '#ffc83d', '#4a4340'], sofa: ['초록 소파', 4000, 'sofa', '#5a9a72', '#3f7a58'], psofa: ['분홍 소파', 4000, 'sofa', '#ffa3b8', '#f07f9a'], leather: ['가죽 소파', 5000, 'sofa', '#8a4f34', '#6b3a24'],
    bean: ['빈백', 4000, 'bean', '#ffb45a', '#f09a38'], cube: ['주사위 의자', 3000, 'cube', '#ffffff', '#e2473c'], log: ['통나무 의자', 3000, 'log', '#7a4e32', '#e3bd86'], barrel: ['술통 의자', 3000, 'barrel', '#a8713f', '#5b636b'], heart: ['하트 의자', 5000, 'heart', '#ff7f9f', '#e85f7f'], bunny: ['토끼 의자', 6000, 'bunny', '#fff3f6', '#ff9ab5'], cat: ['고양이 의자', 6000, 'cat', '#f0a04a', '#fff3dc'], bear: ['곰돌이 의자', 6000, 'bear', '#b8804a', '#f0d3a3'],
    mush: ['버섯 의자', 5000, 'mush', '#e2473c', '#fff6e6'], maca: ['마카롱 의자', 5000, 'maca', '#b9e6cf', '#fff6e2'], cush: ['방석', 1500, 'cush', '#b8443a', '#e8b64c'], tire: ['타이어 의자', 3000, 'tire', '#33363c', '#ffd23e'], flower: ['꽃 의자', 5000, 'flower', '#ffd84d', '#ff9ab5'], throne: ['왕좌', 20000, 'throne', '#a7283c', '#e8b64c'] } },
  mid: { n: '테이블 소품', g: 'tbl', l: {
    none: ['비우기', 0, 'none'], candle: ['촛불', 1000, 'candle'], tulip: ['튤립', 1000, 'tulip'], rose: ['장미 한 송이', 1000, 'rose'], cactus: ['꼬마 선인장', 1000, 'cactus'], sauce: ['양념통', 1000, 'sauce'], tissue: ['휴지 상자', 1000, 'tissue'], tea: ['찻주전자', 2000, 'tea'], duck: ['고무 오리', 2000, 'duck'], frog: ['개구리', 2000, 'frog'], bear: ['꼬마 곰', 2000, 'bear'], lamp: ['작은 램프', 2000, 'lamp'],
    fish: ['어항', 3000, 'fish'], globe: ['눈사람 유리구슬', 3000, 'globe'], fruit: ['과일 바구니', 2000, 'fruit'], pine: ['파인애플', 2000, 'pine'], egg: ['공룡 알', 3000, 'egg'], bell: ['호출 벨', 1000, 'bell'], cake: ['컵케이크', 2000, 'cake'], star: ['별 장식', 2000, 'star'], crown: ['황금 왕관', 15000, 'crown'] } },
  rug: { n: '깔개', g: 'tbl', l: {
    none: ['없음', 0, 'none'], beige: ['베이지 깔개', 1500, 'rect', '#e8d5b5', '#d2b88c'], red: ['빨간 깔개', 1500, 'rect', '#c9483c', '#f0c46a'], blue: ['파란 깔개', 1500, 'rect', '#4f86b8', '#dcebf6'], strip: ['줄무늬 깔개', 2000, 'bars', '#fff3dc', '#e88a6a'], round: ['둥근 깔개', 2000, 'oval', '#f6cfd6', '#ffffff'], mint: ['민트 둥근 깔개', 2000, 'oval', '#a9dccb', '#ffffff'], grass: ['잔디 깔개', 3000, 'oval', '#7cc562', '#a5dc7a'], persia: ['양탄자', 6000, 'persia', '#8f2f3c', '#e0b04a'], flower: ['꽃 깔개', 4000, 'flower', '#ffd3de', '#ffd84d'], bear: ['곰 깔개', 5000, 'bear', '#a87346', '#d9b184'], cloud: ['구름 깔개', 4000, 'cloud', '#ffffff', '#e6f1f8'] } },
  uni: { n: '알바 유니폼', g: 'uni', l: {
    red: ['빨강 앞치마', 3000, 'uni', '#e2473c', '#ffffff'], blue: ['파랑 앞치마', 3000, 'uni', '#3f86c4', '#ffffff'], green: ['초록 앞치마', 3000, 'uni', '#3f9d74', '#fffaf0'], yel: ['노랑 앞치마', 3000, 'uni', '#ffc83d', '#ffffff'], pink: ['분홍 앞치마', 4000, 'uni', '#ff8fab', '#fff0f4'], pur: ['보라 앞치마', 4000, 'uni', '#8f6fc9', '#f6efff'], mint: ['민트 앞치마', 4000, 'uni', '#7fd0b4', '#ffffff'], choco: ['초코 앞치마', 5000, 'uni', '#7a4a32', '#f6e3c4'],
    denim: ['청 앞치마', 5000, 'uni', '#4a6fa8', '#fff6e2'], black: ['검정 정장', 8000, 'uni', '#33363c', '#4a4f58'], sky: ['하늘 셔츠', 5000, 'uni', '#ffffff', '#8fc8ee'], peach: ['복숭아 셔츠', 5000, 'uni', '#fffaf0', '#ffb693'], forest: ['숲속 요원', 6000, 'uni', '#e8b64c', '#4f7f5a'], night: ['별밤 유니폼', 8000, 'uni', '#ffe08a', '#39406e'], gold: ['황금 유니폼', 20000, 'uni', '#e0b04a', '#fff3cf'] } },
  door: { n: '문 앞 오브제', g: 'obj', l: {
    none: ['없음', 0, 'none'], snow: ['눈사람', 5000], pump: ['호박 등', 4000], grand: ['돌하르방', 8000], dog: ['시바견 동상', 6000], cat: ['손 흔드는 고양이', 8000], duck: ['왕 오리', 6000], peng: ['펭귄', 6000], balloon: ['풍선 다발', 3000], ramen: ['라면 모형', 7000], ice: ['아이스크림 모형', 5000], burger: ['햄버거 모형', 7000], cart: ['꽃수레', 7000], tree: ['크리스마스 트리', 9000], bear: ['왕 곰인형', 9000], well: ['돌우물', 7000], robot: ['안내 로봇', 12000], dino: ['공룡 동상', 15000], gate: ['꽃 아치', 10000] } },
  bay: { n: '창가 오브제', g: 'obj', l: {
    none: ['없음', 0, 'none'], cat: ['잠자는 고양이', 4000], bear: ['꼬마 곰 가족', 4000], vase: ['꽃병', 2000], books: ['책 더미', 2000], radio: ['라디오', 3000], ship: ['돛단배', 5000], globe: ['지구본', 4000], moon: ['달 램프', 5000], cactus: ['선인장 삼형제', 3000], record: ['축음기', 6000], train: ['꼬마 기차', 6000], castle: ['모래성', 5000] } },
  roof: { n: '지붕 오브제', g: 'obj', l: {
    none: ['없음', 0, 'none'], chick: ['왕 통닭', 9000], burger: ['왕 햄버거', 9000], fish: ['왕 물고기', 8000], octo: ['문어', 10000], ufo: ['우주선', 15000], balloon: ['열기구', 12000], cat: ['지붕 고양이', 6000], crown: ['왕관', 12000], rain: ['무지개', 10000], star: ['큰 별', 7000], pizza: ['왕 피자', 9000], ice: ['왕 아이스크림', 9000], pot: ['부글부글 냄비', 9000], dragon: ['꼬마 용', 25000] } },
};
const skinOf = (s, k) => { const i = s.skin && s.skin[k]; return i && Object.hasOwn(SKIN[k].l, i) ? SKIN[k].l[i] : null }, hasSkin = (s, k, i) => i === '' || Object.hasOwn(SKIN, k) && Object.hasOwn(SKIN[k].l, i) && (!SKIN[k].l[i][1] || !!s.sk[k + '.' + i]);
// 가구 자리: 벽 옆과 통로 가운데. 어디에 놓아도 사람이 지나갈 틈이 남는다
// 가구는 원하는 곳에 놓는다. s.fur = { 번호: { k 종류, x, z, r } }. 옛날 저장의 정해진 자리는 spotsOf로 위치를 찾는다
const spotsOf = L => { const o = []; for (let i = 0; i < L.rows - 1; i++) { o.push({ id: 'l' + i, t: 'f', x: -.27, z: L.rz(i) + 1.3, r: Math.PI / 2 }, { id: 'r' + i, t: 'f', x: L.W - .73, z: L.rz(i) + 1.3, r: -Math.PI / 2 }); for (let c = 0; c < L.cols - 1; c++) o.push({ id: 'a' + c + i, t: 'f', x: c * PX + 4.5, z: L.rz(i), r: 0 }) } for (let x = 3, k = 0; x < L.W - 1.2; x += 3, k++) o.push({ id: 'w' + k, t: 'w', x, z: -.53, r: 0 }); return o };
const charm = s => { let n = 0; for (const k in s.fur) n += FUR[s.fur[k].k].p; return n }, cozy = s => Math.max(s.up.deco, Math.min(5, Math.floor(charm(s) / 4))), charmTip = s => Math.min(.25, charm(s) * .01), furLeft = (s, id) => (s.own[id] || 0) - Object.values(s.fur).filter(f => f.k === id).length;
const OPEN = { learn: { n: '새 요리 배우기', f: s => [Math.min(10, s.cnt.served), 10] }, crew: { n: '알바 뽑기', f: s => [Math.min(17, s.cnt.served), 17] }, me: { n: '사장님과 매니저 강화', f: s => [Math.min(30, s.cnt.served), 30] }, room: { n: '치장', f: s => [Math.min(50, s.cnt.served), 50] }, king: { n: '외식왕 도전', f: s => [Math.min(75, s.cnt.served), 75] }, special: { n: '오늘의 특선', f: s => [Math.min(95, s.cnt.served), 95] }, togo: { n: '포장 창구', f: s => [Math.min(120, s.cnt.served), 120] }, reg: { n: '단골손님', f: s => [Math.min(155, s.cnt.served), 155] }, group: { n: '단체 예약', f: s => [Math.min(210, s.cnt.served), 210] } };
/* 이웃의 부탁: 동네 이웃이 한 명씩 찾아와 부탁하고, 들어주면 선물을 준다. f(장부)는 하루에 쌓이는 수, top은 하루 가운데 가장 큰 수, st는 지금 가게의 모습으로 본다 */
const soldBy = st => l => Object.entries(l.sold).reduce((a, [d, n]) => a + (DISH[d] && DISH[d].st === st ? n : 0), 0);
const ASK = [
  { n: '순자 할머니', t: '옆집', look: 30119, cos: 'farmer', say: '날이 쌀쌀하구나. 동네 사람들에게 따끈한 국물 좀 먹여 다오.', w: '냄비 요리', u: '그릇 팔기', y: 6, f: soldBy('pot'), rw: 15000, re: '속이 다 풀렸단다. 고맙구나!' },
  { n: '대호 아저씨', t: '택배 기사', look: 64207, cos: 'casual', say: '사장님이 직접 일하는 가게가 믿음이 가더라고요!', w: '사장님이 직접 일', u: '번 하기', y: 15, f: l => l.bw || 0, rw: 20000, re: '역시 사장님 손이 제일 빨라요!' },
  { n: '꼬마 하나', t: '초등학생', look: 12845, cos: 'rabbit', say: '친구들한테 자랑했어요. 손님이 많이 오면 풍선 줄게요!', w: '손님', u: '명 대접하기', y: 18, f: l => l.served, gift: ['fur', 'balloon'], re: '우아, 약속한 풍선이에요!' },
  { n: '로라 원장', t: '미용실', look: 90871, cos: 'rock', say: '우리 손님들에게 소개하려고요. 칭찬이 자자한지 볼게요.', w: '별 네 개 이상', u: '번 받기', y: 10, f: l => l.stars[3] + l.stars[4], gift: ['cos', 'casual'], rw: 10000, re: '소문대로네요! 이 옷도 입어 봐요.' },
  { n: '만복 어르신', t: '은퇴한 고깃집 사장', look: 47733, cos: 'chef', say: '불판 냄새가 그립구먼. 자네 굽는 솜씨 좀 보세.', w: '불판 요리', u: '그릇 팔기', y: 14, f: soldBy('grill'), rw: 40000, re: '허허, 내 젊을 때보다 낫구먼!' },
  { n: '노을', t: '그림 그리는 학생', look: 21560, cos: 'detect', say: '여러 가지 음식을 한 폭에 담고 싶어요!', w: '하루에 요리', u: '종류 팔기', y: 4, top: l => Object.keys(l.sold).filter(d => l.sold[d] > 0).length, gift: ['fur', 'frame'], rw: 10000, re: '그림이 완성됐어요. 가게에 걸어 주세요!' },
  { n: '든든 순경', t: '동네 파출소', look: 58214, cos: 'suit', say: '기다리다 돌아가는 분이 없는지 살펴보겠습니다!', w: '떠난 손님 없는 날', u: '일', y: 4, f: l => l.lost ? 0 : 1, gift: ['fur', 'gumball'], re: '모범 가게로 인정합니다!' },
  { n: '봄이', t: '꽃집 주인', look: 73391, cos: 'bee', say: '가게가 예쁘면 밥맛도 좋아져요. 가구로 꾸며 볼까요?', w: '가구 분위기', u: '점 만들기', y: 4, st: s => charm(s), gift: ['fur', 'monstera'], rw: 20000, re: '너무 예뻐요! 큰 화분을 선물할게요.' },
  { n: '다정 선생님', t: '초등학교', look: 36652, cos: 'hanbok', say: '우리 반 부모님들께 맛집이라고 알려도 될까요?', w: '손님', u: '명 대접하기', y: 60, f: l => l.served, rw: 90000, re: '모두 맛있었대요. 정말 고마워요!' },
  { n: '태산 통장님', t: '골목 동네 통장', look: 85106, cos: 'sailor', say: '온 동네가 인정하는 가게가 되어 주게!', w: '별 네 개 이상', u: '번 받기', y: 45, f: l => l.stars[3] + l.stars[4], gift: ['cos', 'farmer'], rw: 150000, re: '이제 우리 동네의 자랑일세!' },
];
/* 꾸미기 점수: 치장에서 산 것의 값 1,000원마다 1점. 모든 점포에서 산 것을 더한다. 단계가 오르면 축하금을 한 번 주고, 손님과 팁이 계속 는다 */
const PT = c => c ? Math.max(1, Math.round(c / 1000)) : 0, BEA = [[10, 5000], [30, 10000], [70, 20000], [150, 30000], [300, 50000], [600, 100000], [1200, 200000], [2500, 400000], [5000, 700000], [10000, 1500000]];
const beauty = r => { let n = 0; for (const q in r.sk) { const [k, i] = q.split('.'); n += PT(SKIN[k].l[i][1]) } for (const k in r.cos) n += PT(COS[k].c); for (const q of [r, ...(r.more || [])]) for (const k in q.own) n += PT(FUR[k].c) * q.own[k]; return n }, beaLv = n => BEA.filter(q => n >= q[0]).length, beaFx = l => [l * .015, l * .01];
function beautyUp(r) { const l = beaLv(beauty(r)), l0 = r.bty || 0; if (l <= l0) return null; const g = BEA.slice(l0, l).reduce((a, q) => a + q[1], 0); r.bty = l; r.money += g; return { l, g } }
const askOf = s => { const q = s.ask, a = s.day > 2 && ASK[q.i]; if (!a) return null; const x = a.st ? a.st(s) : q.n; return { ...a, x: Math.min(a.y, x), ok: x >= a.y } };
function askStep(s, leds) { const a = s.day > 2 && ASK[s.ask.i]; if (!a || a.st) return; for (const l of leds) s.ask.n = a.top ? Math.max(s.ask.n, a.top(l)) : a.f ? s.ask.n + a.f(l) : s.ask.n; s.ask.n = Math.min(a.y, s.ask.n) }
function askDone(s) { const a = askOf(s); if (!a || !a.ok) return null; s.money += a.rw || 0; if (a.gift) { const [k, v] = a.gift; if (k === 'fur' && (s.own[v] || 0) < FUR_MAX) s.own[v] = (s.own[v] || 0) + 1; else if (k === 'cos' && !s.cos[v]) s.cos[v] = 1; else { a.had = Math.round(k === 'fur' ? FUR[v].c : COS[v].c / 2); s.money += a.had } } s.ask = { i: s.ask.i + 1, n: 0 }; return a }
const askGift = a => [a.gift && (a.gift[0] === 'fur' ? FUR[a.gift[1]].n : COS[a.gift[1]].n + ' 옷'), a.rw && a.rw.toLocaleString('ko-KR') + '원'].filter(Boolean).join(', ');
/* 외식왕 도전: 라이벌과 하루 장사로 겨룬다. 손님 별점이 점수가 되고, 라이벌마다 점수 규칙이 다르다. R 라이벌 점수, rw 상금, cos 옷차림 */
const RIVAL = [
  { n: '면돌이', lv: 2, t: '골목 라면 달인', look: 40213, cos: 'casual', k: 'pot', R: 82, rw: 80000, say: '국물 맛은 내가 최고야!', re: '우리 냄비 맛도 보여 줄게!', lose: '크으, 국물이 끝내주네…', perk: '모든 음식이 8% 빨리 익어요' },
  { n: '떡순이', lv: 2, t: '분식 여왕', look: 88317, cos: 'bear', k: 'fast', R: 98, rw: 150000, say: '우리 가게는 1분이면 나와!', re: '빠르면서 맛있게 해 볼게!', lose: '손이 어쩜 그렇게 빨라?', perk: '손님이 8% 느긋해져요' },
  { n: '불판 선장', lv: 3, t: '항구 구이집', look: 51877, cos: 'pirate', k: 'grill', R: 76, rw: 250000, say: '불 앞에서는 날 못 이겨!', re: '우리 불판도 뜨거워!', lose: '굽는 솜씨에 닻을 내렸다!', perk: '재료비가 5% 싸져요' },
  { n: '한상 도령', lv: 3, t: '백 년 한정식', look: 23719, cos: 'hanbok', k: 'kinds', R: 81, rw: 400000, say: '상다리가 휘게 차려 드리지요.', re: '우리 메뉴판도 꽉 찼어요!', lose: '이 많은 걸 다 하시다니…', perk: '음식 값을 3% 더 받아요' },
  { n: '반듯 셰프', lv: 4, t: '실수 없는 주방', look: 67129, cos: 'chef', k: 'clean', R: 75, rw: 600000, say: '주방에 실수란 없습니다.', re: '오늘은 하나도 안 태워요!', lose: '완벽했습니다. 인정합니다.', perk: '음식이 20% 늦게 타요' },
  { n: '냠냠 박사', lv: 4, t: '맛 연구소장', look: 90533, cos: 'wizard', k: 'gourmet', R: 74, rw: 1000000, say: '미식가를 잔뜩 불러 두었지!', re: '누구든 만족시킬게요!', lose: '내 계산이 틀렸다니!', perk: '모든 요리가 더 맛있어져요' },
  { n: '별다섯 회장', lv: 5, t: '별 모으는 호텔', look: 31547, cos: 'suit', k: 'five', R: 84, rw: 1500000, say: '별 다섯 개가 아니면 별이 아니지.', re: '별이라면 자신 있어요!', lose: '자네 가게에 별을 하나 더 주고 싶군.', perk: '팁이 5% 늘어요' },
  { n: '왕대박', lv: 5, t: '지금의 외식왕', look: 77003, cos: 'king', k: 'all', R: 97, rw: 3000000, say: '이 왕관은 아무나 못 쓴다네.', re: '오늘 그 왕관, 제가 가져갈게요!', lose: '이제 자네가 외식왕일세!', perk: '손님이 10% 더 와요' },
];
const RULE = { pot: '냄비 요리는 점수 1.5배', fast: '손님이 지치기 전에 대접하면 1.5배, 늦으면 줄어요', grill: '불판 요리는 점수 1.5배', kinds: '새로운 종류를 팔 때마다 3점 더', clean: '태우거나 손님을 놓치면 점수가 깎여요', gourmet: '미식가가 많이 와요. 만족시키면 1.5배', five: '별 5개는 1.5배, 별 3개 아래는 절반', all: '별 5개는 1.5배, 태우거나 놓치면 깎여요' };
const beat = (s, i) => !!s.king && s.king.n > i, KING_REST = 4;
// 지금 겨룰 상대. 모두 이기면 왕관을 노리는 도전자가 차례로 다시 온다
const rival = s => { const q = s.king, def = q.n >= RIVAL.length, i = def ? q.w % RIVAL.length : q.n, v = RIVAL[i]; return { ...v, i, def, R: Math.round((v.R + (def ? 14 + Math.min(40, q.w * 2.5) : 0)) * (1 - .04 * Math.min(4, q.l))), rw: def ? Math.min(3e6, 8e5 + q.w * 2e5) : v.rw, wait: Math.max(0, q.day - s.day), need: !def && s.lv < v.lv ? v.lv : 0 } };
// 단골: 얼굴과 좋아하는 요리가 정해져 있다. 별 4개 이상이면 하트가 하나씩 차고, 다 차면 선물을 준다
const REG = { h: { n: '한솔', look: 1203, d: 'ramen', t: '퇴근길에 늘 들러요' }, b: { n: '봉구', look: 88121, d: 'pork', t: '고기라면 자다가도 와요' }, d: { n: '다현', look: 40917, d: 'tteok', t: '매운 걸 잘 먹어요' }, o: { n: '오름', look: 7331, d: 'gimbap', t: '소풍 갈 때마다 사 가요' }, s: { n: '새별', look: 56002, d: 'udon', t: '국물까지 다 마셔요' }, m: { n: '모아', look: 91875, d: 'cake', t: '달콤한 걸 좋아해요' }, y: { n: '여울', look: 23456, d: 'sushi', t: '입맛이 꼼꼼해요' }, g: { n: '가람', look: 67890, d: 'galbi', t: '좋은 날이면 꼭 와요' } }, HEART = 5, GIFT = 250000;
/* 지역: 점포를 낼 때 고른다. m 손님 수, pr 음식 값, ing 재료비, rent 월세, pat 손님의 느긋함, tip 팁, week 주말 손님, rude 진상, like 잘 팔리는 요리, cheap 재료가 싼 요리, kind [자주 오는 손님, 비율], rl/rr 모서리 둥글기, door 문 자리 */
const AREA = {
  home:  { n: '골목 동네', c: 0, m: 1, pr: 1, ing: 1, rent: 1, pat: 1, tip: 0, week: 1, rude: 1, like: [], cheap: [], d: '정든 우리 동네' },
  hanok: { n: '산골 한옥마을', c: 1e6, m: .72, pr: 1.12, ing: .85, rent: .5, pat: 1.45, tip: .03, week: 1.3, rude: .4, like: ['bibim', 'jjigae', 'pajeon', 'galbi'], cheap: ['bibim', 'jjigae', 'rice'], kind: ['slow', .35], rl: .35, rr: .35, st: 10, d: '손님은 적지만 느긋하고 월세가 싸요' },
  uni:   { n: '대학가', c: 15e5, m: 1.3, pr: .84, ing: .9, rent: .95, pat: .95, tip: 0, week: .85, rude: .7, like: ['tteok', 'gimbap', 'ramen', 'chicken', 'burger'], cheap: ['tteok', 'ramen', 'gimbap'], kind: ['student', .5], rl: 2.2, rr: .35, st: 11, d: '손님이 많지만 싼 메뉴를 찾아요' },
  beach: { n: '바닷가', c: 25e5, m: 1.05, pr: 1.12, ing: 1, rent: 1.25, pat: 1.1, tip: .02, week: 1.45, heat: 1.4, rain: .7, rude: 1, like: ['seafood', 'sashimi', 'sushi', 'shrimp', 'salmon', 'bingsu', 'pajeon'], cheap: ['seafood', 'sashimi', 'sushi', 'shrimp', 'salmon', 'lobster'], kind: ['tourist', .4], rl: 2.2, rr: 2.2, st: 12, door: 1, d: '해산물이 싸고 주말에 손님이 몰려요' },
  office:{ n: '회사 거리', c: 4e6, m: 1.2, pr: 1.18, ing: 1.05, rent: 1.7, pat: .82, tip: .03, week: .5, rude: .8, rush: 1, like: ['tonkatsu', 'udon', 'curry', 'jjigae', 'bibim', 'pasta'], cheap: [], kind: ['hurry', .4], rl: .35, rr: .35, st: 13, door: -1, d: '점심에 바쁜 손님이 몰리고 주말은 한가해요' },
  city:  { n: '번화가', c: 6e6, m: 1.35, pr: 1.32, ing: 1.15, rent: 2.2, pat: .85, tip: .06, week: 1.25, rude: 1.7, like: ['steak', 'pasta', 'pizza', 'lobster', 'cake', 'sushi'], cheap: [], kind: ['rich', .25], rl: 1.2, rr: 2.2, st: 14, d: '비싸게 팔 수 있지만 월세가 비싸고 진상도 많아요' },
}, areaOf = s => AREA[s.area] || AREA.home, ageOf = s => s.area && s.area !== 'home' ? (s.hist || []).length + 1 : s.day, /* 문 연 지 며칠째인지 */ LIKE = 1.5, SHOP_LV = 3;
const areaCost = (r, k) => Math.round(AREA[k].c * ((r.more || []).length ? Math.pow(1.35, r.more.length - (r.more.length < 2 ? 1.6 : 0)) : .4) / 1e5) * 1e5, rentOf = s => Math.round(SIZE[s.lv - 1][3] * areaOf(s).rent / 500) * 500;
const costOf = (s, id) => { const a = areaOf(s); return Math.round(DISH[id].cost * a.ing * (a.cheap.includes(id) ? .7 : 1) * (beat(s, 2) ? .95 : 1) / 100) * 100 };
/* 점포: 첫 가게는 저장의 맨 바깥에, 다른 점포는 more에 들어 있다. shopOf는 점포마다 다른 것만 갈아 끼우고 돈과 요리와 사장은 같이 쓰는 창이다 */
const OWN = ['area', 'lv', 'tables', 'out', 'st', 'brd', 'xc', 'xs', 'kit', 'up', 'off', 'staff', 'cands', 'rating', 'goal', 'hist', 'own', 'fur', 'style', 'sp', 'spl', 'spn', 'buzz', 'fresh', 'grp', 'skin'], OPT = ['top', 'more', 'ev', 'at', 'odd', 'cur'];
function shopOf(r, i) {
  const d = i && r.more && r.more[i - 1]; if (!d) return r; if (d.$ && d.$r === r) return d.$; const o = {};
  for (const k of new Set([...Object.keys(r), ...OWN, ...OPT])) { const t = OWN.includes(k) ? d : r; Object.defineProperty(o, k, { enumerable: true, get: () => t[k], set: v => { t[k] = v } }) }
  Object.defineProperty(d, '$', { value: o, configurable: true }); Object.defineProperty(d, '$r', { value: r, configurable: true }); return o;
}
const shopName = s => s.area && s.area !== 'home' ? AREA[s.area].n + '점' : '본점';
function mkShop(r, k) { // 새 점포: 매니저 한 명과 알바 두 명이 이미 일하고 있다
  const f = fresh(), d = {}; for (const q of OWN) d[q] = f[q]; Object.assign(d, { area: k, lv: 2, tables: 4, st: { grill: 2, pot: 2, fry: 0, oven: 0 }, grp: null }); d.up.plate = 2;
  const used = [r, ...(r.more || [])].flatMap(q => q.staff.map(p => p.name)), nm = NAMES.filter(n => !used.includes(n)), m = mkManager(); m.name = pick(nm.length ? nm : NAMES); d.staff = [m]; for (let i = 0; i < 2; i++) { const p = mkCand({ ...r, ...d }); Object.assign(p, { days: 20, sin: Math.max(6, p.sin), iq: Math.max(6, p.iq), role: i ? 'hall,clean' : 'cook,wash' }); delete p.keep; d.staff.push(p) }
  d.goal = mkGoal({ ...r, ...d }); return d;
}
const mkGrp = s => { const n = clamp(Math.round(s.tables / 3), 2, 5), l = menuOn(s); return { n, rw: Math.max(3e4, Math.round(l.reduce((a, d) => a + price(s, d), 0) / l.length * n * 2 / 1e3) * 1e3), yes: 0 } }; // 단체 예약: 한꺼번에 오고, 모두 대접하면 보상을 받는다
// 오늘의 특선: 손님이 몰리고 값을 더 받는다. 같은 요리를 날마다 걸면 질려서 효과가 준다
const spRate = (s, id) => id !== s.sp ? 0 : id !== s.spl ? .2 : [.2, .1, 0][Math.min(2, s.spn || 0)];
// 장사 전에 서 있는 자리. 장사도 여기서 시작해야 사람이 갑자기 다른 데로 옮겨 가지 않는다
const standAt = (L, i, n) => [(L.W - 1) / 2 + (i - (n - 1) / 2) * Math.min(1.15, (L.W - 1.6) / n), KZ + 1 + (i % 2) * .12];
const KIND = { hurry: { n: '급해요', p: 1.5 }, slow: { n: '느긋', p: .6 }, gourmet: { n: '미식가', p: 1 }, rude: { n: '진상', p: 1 }, student: { n: '학생', p: .9 }, tourist: { n: '관광객', p: .85 }, rich: { n: '부자', p: 1.2 }, reg: { n: '단골', p: .8 }, group: { n: '단체', p: .75 }, sleepy: { n: '잠꾸러기', p: .9 }, dash: { n: '먹튀', p: .9 }, love: { n: '프러포즈', p: .8 }, birth: { n: '생일', p: .8 }, celeb: { n: '연예인', p: .9 } };
// 하루에 많아야 한 번 생기는 별난 일. 값은 처음 생기는 날. 처음에는 하나씩 차례로, 다 겪은 뒤에는 섞여서 온다
const ODD = { cat: 5, sleepy: 7, dash: 9, love: 11, dark: 13, birth: 15, leak: 17, celeb: 19 };
const mkOdd = s => { const l = Object.keys(ODD).filter(k => s.day >= ODD[k]), n = l.find(k => !s.odd[k]); return n || (l.length && Math.random() < .6 ? pick(l) : '') };
// 사장과 매니저만 배우는 영구 강화. 비싼 대신 사라지지 않는다
const PERK = {
  cheer: { who: 'boss', n: '카리스마', d: '힘내자! 응원이 5초 더 이어져요', base: 120000, g: 2.2, max: 4 },
  talk:  { who: 'boss', n: '말솜씨', d: '진상 손님을 40% 빨리 설득하고, 달랜 손님이 더 오래 기다려요', base: 100000, g: 2.2, max: 4 },
  lead:  { who: 'mgr', n: '리더십', d: '매니저와 알바 모두 4% 빨라져요', base: 180000, g: 2.3, max: 5 },
  eye:   { who: 'mgr', n: '매의 눈', d: '다 익은 음식을 모두가 더 빨리 알아채요', base: 120000, g: 2.2, max: 4 },
};
const RUDE_T = 85;
const PLATE = 2000, CHEER_T = 25;
const NAMES = ['민지', '도윤', '하루', '서아', '지호', '보리', '유나', '태오', '솔이', '다온', '은찬', '수빈', '라희', '재이', '콩이', '나래', '준서', '별이', '로운', '초롱', '하준', '예나', '시우', '가을', '지안', '봄이', '유찬', '소율', '건우', '아라', '동하', '미소', '현우', '채린', '바다', '윤슬', '정우', '단비', '찬희', '루아'];
const DAY_T = 122, LAST = 58, DK = DAY_T / 300, HK = 1.7, WK = .82, SLOW = { cook: 1.8, add: 1.5, take: 1.4, wash: 3.1, persuade: 3, burnt: 2, sweep: 1.8, mop: 1.8, clear: 1.6, order: 1.5 }, HELP = { add: '같이 요리하기', take: '같이 꺼내기', clear: '같이 치우기', order: '같이 주문받기', mop: '같이 닦기', wash: '같이 설거지', persuade: '같이 설득하기', burnt: '같이 닦기', sweep: '같이 치우기' }, TASK_N = { seat: '자리 안내', order: '주문받기', cook: '요리하기', add: '다음 재료 넣기', take: '불에서 꺼내기', burnt: '탄 냄비 닦기', serve: '서빙하기', clear: '테이블 치우기', wash: '설거지', persuade: '진상 설득하기', mop: '물 닦기', sweep: '쓰레기 치우기', scold: '알바 혼내기', wake: '손님 깨우기', chase: '먹튀 잡기', pet: '고양이 쓰다듬기', fuse: '전기 고치기', calm: '손님 달래기' };

/* ───── 저장되는 상태 ───── */
const mkStaff = (o = {}) => ({ id: Math.random().toString(36).slice(2, 8), name: pick(NAMES), cook: 1, speed: 1, hand: 1, sin: 8, iq: 8, role: 'all', look: Math.random() * 1e6 | 0, ...o });
function fresh() {
  const s = { v: 1, day: 1, money: 78000, rating: 2.5, lv: 1, tables: 3, st: { grill: 1, pot: 1, fry: 0, oven: 0 }, up: {}, menu: { ramen: 1, pork: 1 }, off: {},
    staff: [mkManager()], boss: { cook: 3, speed: 3, hand: 3, look: 7 }, cands: [], goal: null, ev: 'normal', hist: [], total: 0, best: 0, perk: { cheer: 0, talk: 0, lead: 0, eye: 0 }, name: '꼬마 식당', area: 'home', more: [], cur: 0, ach: {}, met: {}, cnt: { served: 0, five: 0, rude: 0, goal: 0, clean: 0 } };
  for (const k in UP) s.up[k] = 0;
  s.xc = s.xs = 0; s.kit = null; s.out = 0; s.odd = {}; s.bal = 32; s.nw = {}; s.own = {}; s.fur = {}; s.sk = {}; s.skin = {}; s.cos = { crown: 1 }; s.wear = 'crown'; s.reg = {}; s.ask = { i: 0, n: 0 }; s.bty = 0; s.grp = null; s.king = { n: 0, w: 0, l: 0, day: 0, yes: 0, seen: 0 }; s.open = {}; s.tut = {}; s.sp = s.spl = 0; s.spn = 0; s.goal = mkGoal(s); return s;
}
// 매니저는 가족 같은 사이라 일당이 없고 계약 기간도 없다. 알바는 이력서에 적힌 일당(pay)과 일할 날(days)을 따른다
const mkManager = () => mkStaff({ name: '민지', cook: 4, speed: 4, hand: 4, mgr: true });
const wage = p => p.mgr ? 0 : p.pay;
const fair = p => 1.12 * (5500 + [p.cook, p.speed, p.hand].reduce((a, v) => a + 1050 * Math.pow(v, 1.18), 0) + 450 * ((p.sin || 5) + (p.iq || 5) - 9));
const trainCost = (l, perm) => Math.round(14000 * Math.pow(1.5, l - 1) * (perm ? 2.2 : 1) / 1000) * 1000, statMax = perm => perm ? 15 : 10; // 사장과 매니저는 비싸지만 15까지
const perkCost = (s, k) => Math.round(PERK[k].base * Math.pow(PERK[k].g, s.perk[k]) / 1000) * 1000;
const upCost = (k, l) => Math.round(UP[k].base * Math.pow(UP[k].g, l) / 1000) * 1000;
const tableCost = n => Math.round(35000 * Math.pow(1.24, n - 3) / 1000) * 1000;
// 야외 테이블: 4단계부터 가게 앞에 한 줄로 놓는다. 가게 안이 다 차면 손님이 밖에도 앉는다
const OUT_LV = 4, outMax = s => s.lv < OUT_LV ? 0 : SIZE[s.lv - 1][0] / 4, outCost = s => [350000, 500000, 700000, 1000000][s.out] || 0;
const tableMax = s => SIZE[s.lv - 1][0] / 4 * SIZE[s.lv - 1][1];
const stCost = (k, n) => Math.round(ST[k].base * Math.pow(1.55, k === 'fry' || k === 'oven' ? n : n - 1) / 1000) * 1000;
const slotMax = s => SIZE[s.lv - 1][0] - (s.lv >= 5 ? 5 : s.lv >= 3 ? 4 : 3);
const XTRA = { cold: { k: 'xc', n: '냉장고', d: '재료를 꺼내러 가는 길이 짧아져요', c: 60000 }, sink: { k: 'xs', n: '싱크대', d: '둘이 같이 설거지할 수 있어요', c: 80000 } }, XMAX = 2, xCost = (s, w) => Math.round(XTRA[w].c * Math.pow(1.8, s[XTRA[w].k] || 0) / 1000) * 1000;
const slotUsed = s => fires(s) + (s.brd || 0) + (s.xc || 0) + (s.xs || 0), fires = s => s.st.grill + s.st.pot + s.st.fry + s.st.oven, BRD_MAX = 4, brdCost = s => Math.round(45000 * Math.pow(1.8, s.brd || 0) / 1000) * 1000, boardsOf = s => (s.lv >= 3 ? 2 : 1) + (s.brd || 0);
// 다음 단계로 넓히려면 갖춰야 할 것. [화구, 도마, 매니저를 뺀 알바]. 주방이 밀린 채로 커지지 않게만 한다
const NEED = { 2: [3, 1, 0], 3: [4, 1, 1], 4: [5, 2, 1], 5: [6, 3, 2], 6: [8, 3, 3] };
const needOf = s => { const n = NEED[s.lv + 1]; return n ? [['fire', '화구', '개', fires(s), n[0]], ['board', '손질대', '개', boardsOf(s), n[1]], ['crew', '알바', '명', s.staff.filter(p => !p.mgr).length, n[2]]].filter(q => q[4]).map(([k, n, u, x, y]) => ({ k, n, u, x, y, ok: x >= y })) : [] };
const recipeCost = (id, l) => Math.round((25000 + DISH[id].base * 5) * Math.pow(1.7, l - 1) / 1000) * 1000;
const price = (s, id) => Math.round(DISH[id].price * (1 + .08 * (s.menu[id] - 1)) * areaOf(s).pr * (beat(s, 3) ? 1.03 : 1) / 100) * 100;
const plates = s => 6 + s.up.plate * 3;
const menuOn = s => Object.keys(s.menu).filter(id => !s.off[id] && (!DISH[id].st || s.st[DISH[id].st] > 0));
/* 지점장: 점포마다 한 명. 사장이 없을 때 급한 일을 먼저 챙기고, 계약이 끝나지 않는다 */
const CHIEF = 300000, URG = ['scold', 'chase', 'persuade', 'fuse', 'burnt', 'mop', 'sweep', 'wake', 'seat'], chiefOf = s => s.staff.find(p => p.chief), chiefPay = p => Math.round(p.pay * 1.5 / 500) * 500;
function promote(s, p) { if (!p || p.mgr || p.chief || chiefOf(s)) return false; p.pay0 = p.pay; p.pay = chiefPay(p); p.chief = true; p.offer = null; return true }
function demote(p) { if (!p || !p.chief) return false; p.pay = p.pay0; p.days = Math.max(4, p.days); delete p.chief; delete p.pay0; return true }
const canGo = (p, to) => !!p && !p.mgr && !p.chief && to.staff.length < staffMax(to);
function send(from, to, p) { if (!canGo(p, to) || !from.staff.includes(p)) return false; from.staff = from.staff.filter(q => q !== p); to.staff = [...to.staff, p]; return true }
// 지점장 맡기기: 어느 점포의 지점장이 될지 고른다. 다른 점포를 고르면 그리로 옮겨 간다
// 이미 지점장이 있으면 자리를 넘겨받는다. 전 지점장은 알바로 돌아가고, 자리가 없으면 새 지점장이 있던 점포로 간다. 지점장끼리는 점포를 맞바꾼다
const canLead = (p, to) => !!p && !p.mgr && chiefOf(to) !== p && (!!chiefOf(to) || to.staff.includes(p) || to.staff.length <= staffMax(to));
function lead(from, to, p) {
  if (!canLead(p, to) || !from.staff.includes(p)) return false; const c = chiefOf(to), mv = (a, b, q) => { a.staff = a.staff.filter(x => x !== q); b.staff = [...b.staff, q] };
  if (c && p.chief) { mv(to, from, c); mv(from, to, p); return true }
  if (c) { demote(c); if (from !== to && to.staff.length > staffMax(to)) mv(to, from, c) }
  if (from !== to) mv(from, to, p); return p.chief || promote(to, p) }
const staffMax = s => SIZE[s.lv - 1][2] + (s.area && s.area !== 'home' ? 1 : 0) + (s.staff && chiefOf(s) ? 1 : 0); // 지점은 본점에서 도우러 올 자리가 하나 더 있다
const expect = s => Math.max(4, Math.round(FEW * (1 + beaFx(s.bty || 0)[0]) * (1.5 + (s.tables + s.out) * 1.9) * (.25 + .25 * s.rating) * (1 + Math.min(s.day, 50) * .012) * (1 + s.up.ad * .1) * (1 + .13 * Math.min(2, s.staff.length - 1)) * (beat(s, 7) ? 1.1 : 1) * (1 + .012 * Math.min(14, Math.max(0, menuOn(s).length - 2))) * EVENT[s.ev].m * (.8 + Math.min(16, ageOf(s)) * .026) * areaOf(s).m * (s.ev === 'week' ? areaOf(s).week : s.ev === 'heat' ? areaOf(s).heat || 1 : s.ev === 'rain' ? areaOf(s).rain || 1 : 1)) + (s.buzz || 0)); // 메뉴가 다양하면 손님도 조금씩 는다
const TERMS = [3, 5, 7, 7, 10, 10, 14, 14, 20, 20, 30], KEEP = 2, BOX = 6; // 이력서는 이틀 동안, 여섯 장까지 둔다
const INTRO = {
  cook: ['라면 하나는 기가 막히게 끓여요', '요리 학원에 다니고 있어요', '집에서 밥은 제가 다 해요', '불 앞이 제일 편해요'],
  speed: ['학교 계주 대표였어요', '걸음이 빨라서 배달도 해 봤어요', '가만히 있는 걸 못 견뎌요', '매일 아침 달리기를 해요'],
  hand: ['손이 야무지다는 말을 자주 들어요', '카페에서 설거지를 맡았어요', '정리 정돈이 취미예요', '접시 네 장을 한 번에 들어요'],
  low: ['처음이지만 열심히 할게요', '일찍 오고 늦게 갈게요', '이 집 단골이라 지원했어요', '용돈을 모으고 있어요'],
};
function mkCand(s) { // 실력도 부르는 일당도 제각각이라 잘 골라야 한다
  const used = [...s.staff, ...(s.cands || [])].map(p => p.name), f = NAMES.filter(n => !used.includes(n)), t = Math.min(5.2, 1.2 + s.day / 13), r = () => clamp(Math.round(t + rnd(-1.4, 1.9) * (1 + t * .14)), 1, 9), m = () => clamp(Math.round(rnd(.6, 8.4) + t * .35), 1, 10);
  const p = mkStaff({ name: pick(f.length ? f : NAMES), cook: r(), speed: r(), hand: r(), sin: m(), iq: m(), days: pick(TERMS), keep: KEEP }), top = ['cook', 'speed', 'hand'].sort((a, b) => p[b] - p[a])[0];
  if (Math.random() < .65) p.trait = Math.random() < .12 ? 'smoke' : pick(Object.keys(TRAIT)); if (p.trait === 'lazy') p.sin = Math.min(p.sin, 3); if (p.trait === 'clumsy') p.iq = Math.min(p.iq, 4);
  p.pay = Math.round(fair(p) * rnd(.7, 1.4) * (p.trait ? TRAIT[p.trait].w : 1) / 500) * 500; p.intro = pick(INTRO[p[top] >= 2 && p[top] > (p.cook + p.speed + p.hand) / 3 ? top : 'low']); return p;
}
// 계약이 사흘 이하로 남으면 재계약 조건을 들고 온다. 그동안 키워 줬으면 그만큼 더 부른다
function mkOffer(s, p) {
  if (p.trait !== 'loyal' && Math.random() < .15) return { no: true };
  const up = p.trait === 'loyal' ? p.pay : Math.max(p.pay * (rnd(1.05, 1.22) - (s.rating >= 4 ? .04 : 0)), fair(p) * .85); return { pay: Math.round(up / 500) * 500, days: pick([7, 10, 14, 20, 30]) };
}
function renew(p) { const o = p.offer; if (!o || o.no) return false; p.pay = o.pay; p.days += o.days; p.offer = null; return true }
/* 오늘의 목표: 그날 예상 손님과 메뉴 값에 맞춰 정한다 */
// 한꺼번에 할 수 있는 요리 수: 메뉴에 쓰는 화구와 요리할 사람 가운데 적은 쪽
const ableOf = s => { const kinds = new Set(menuOn(s).map(firstSt)); let n = 0; for (const k in s.st) if (kinds.has(k)) n += s.st[k]; return Math.max(1, Math.min(n, .5 + 1.5 * s.staff.filter(p => does(p, 'cook')).length)) };
const comeN = s => Math.round(Math.min(expect(s) * 1.65, 4 + 3 * ableOf(s))); // 준비 화면에 보이는 예상 손님 수
function mkGoal(s) {
  const m = menuOn(s), avg = m.reduce((a, id) => a + price(s, id), 0) / (m.length || 1), g0 = expect(s) * 1.5, g = Math.min(g0, 3 + 3 * ableOf(s)), k = s.day === 1 ? 'serve' : pick(['serve', 'sales', 'five', 'noburn', 'nolost', 'dish', 'tips']), dish = pick(m.length ? m : ['ramen']);
  const n = k === 'serve' ? Math.max(4, Math.round(g * .72)) : k === 'sales' ? Math.round(g * .66 * avg / 5000) * 5000 : k === 'five' ? Math.max(2, Math.round(g * .27)) : k === 'dish' ? Math.max(2, Math.round(g * .7 / m.length)) : k === 'tips' ? Math.max(3000, Math.round(g * avg * .05 / 1000) * 1000) : 0; return { k, n, dish, rw: Math.max(8000, Math.round(g0 * avg * (n ? .15 : .08) / 1000) * 1000) };
}
const goalText = g => g.k === 'serve' ? `손님 ${g.n}명 대접하기` : g.k === 'sales' ? `음식 ${g.n.toLocaleString('ko-KR')}원어치 팔기` : g.k === 'five' ? `별 네 개 이상 ${g.n}번 받기` : g.k === 'dish' ? `${DISH[g.dish].n} ${g.n}그릇 팔기` : g.k === 'tips' ? `팁 ${g.n.toLocaleString('ko-KR')}원 받기` : g.k === 'noburn' ? '음식 하나도 안 태우기' : '기다리다 떠나는 손님 없애기';
const goalNow = (g, l) => g.k === 'serve' ? l.served : g.k === 'sales' ? l.sales : g.k === 'five' ? l.stars[3] + l.stars[4] : g.k === 'dish' ? l.sold[g.dish] || 0 : g.k === 'tips' ? l.tips : g.k === 'noburn' ? l.burn : l.lost;
const goalOk = (g, l) => g.n ? goalNow(g, l) >= g.n : goalNow(g, l) === 0 && l.served > 0;
const applyP = s => clamp(.02 + .13 * s.rating, .08, .7); // 하루 세 번의 기회마다 이력서가 올 확률. 평점 1이면 15%, 3이면 41%, 5면 67%
function newCands(s) {
  if (!s.open.crew) { s.cands = []; s.fresh = 0; return }
  s.cands = s.cands.filter(p => --p.keep > 0); s.fresh = 0;
  for (let i = 0; i < 3; i++) if (Math.random() < applyP(s)) { if (s.cands.length >= BOX) s.cands.shift(); s.cands.push(mkCand(s)); s.fresh++ }
}
// 예전 저장에 있던 배속 버튼과 이름뿐인 지점은 낸 돈을 그대로 돌려준다
const refund = o => { let n = 0; const f = clamp(Math.round(+(o.up || {}).fast) || 0, 0, 2), b = clamp(Math.round(+o.branch) || 0, 0, 8); if (f) n += 1500000; if (f > 1) n += 4500000; for (let i = 0; i < b; i++) n += Math.round(8000000 * Math.pow(1.35, i) / 100000) * 100000; return n };
/* 업적. f는 [지금, 목표] */
const own = s => Object.keys(s.menu).length, ACH = [
  ['first', '첫 장사', '하루 장사를 마쳐요', 10000, s => [s.day - 1, 1]], ['week', '일주일 버티기', '7일 동안 장사해요', 30000, s => [s.day - 1, 7]], ['month', '한 달 사장님', '30일 동안 장사해요', 200000, s => [s.day - 1, 30]], ['hundred', '백일잔치', '100일 동안 장사해요', 2000000, s => [s.day - 1, 100]],
  ['s50', '단골이 생겼어요', '손님 50명을 대접해요', 20000, s => [s.cnt.served, 50]], ['s500', '동네 사랑방', '손님 500명을 대접해요', 200000, s => [s.cnt.served, 500]], ['s3000', '밥심의 전설', '손님 3000명을 대접해요', 2000000, s => [s.cnt.served, 3000]],
  ['f20', '맛있다고 소문났어요', '별 네 개 이상을 20번 받아요', 50000, s => [s.cnt.five, 20]], ['f300', '별이 쏟아져요', '별 네 개 이상을 300번 받아요', 1000000, s => [s.cnt.five, 300]], ['r45', '믿고 먹는 집', '평점 4.5를 넘겨요', 150000, s => [Math.floor(Math.max(s.rating, s.top || 0) * 10) / 10, 4.5]],
  ['d8', '요리 연구가', '요리 8가지를 배워요', 80000, s => [own(s), 8]], ['d16', '요리 박사', '요리 16가지를 배워요', 500000, s => [own(s), 16]], ['dall', '못 하는 요리가 없어요', '모든 요리를 배워요', 3000000, s => [own(s), Object.keys(DISH).length]],
  ['rude', '말로 해결해요', '진상 손님 5명을 겪어요', 100000, s => [s.cnt.rude, 5]], ['goal', '계획적인 사장님', '오늘의 목표를 15번 이뤄요', 150000, s => [s.cnt.goal, 15]], ['clean', '하나도 안 태웠어요', '안 태운 날을 10번 만들어요', 120000, s => [s.cnt.clean, 10]],
  ['met', '모두 다 만났어요', '특별한 손님을 모두 만나요', 200000, s => [Object.keys(KIND).filter(k => s.met[k]).length, Object.keys(KIND).length]], ['lv3', '소문난 식당', '가게를 3단계로 넓혀요', 100000, s => [s.lv, 3]], ['lv6', '전설의 대식당', '가게를 6단계로 넓혀요', 2000000, s => [s.lv, 6]], ['b1', '2호점 사장님', '다른 지역에 점포를 내요', 500000, s => [s.more.length, 1]], ['b8', '전국 맛집', '모든 지역에 점포를 내요', 10000000, s => [s.more.length, 5]],
  ['k1', '첫 승리', '외식왕 도전에서 한 번 이겨요', 200000, s => [s.king.n, 1]], ['king', '외식왕', '라이벌 8명을 모두 이겨요', 5000000, s => [s.king.n, 8]],
  ['fur', '우리 집 같은 가게', '가구를 5개 놓아요', 60000, s => [Object.keys(s.fur).length, 5]], ['cos', '옷 부자 사장님', '코스튬을 6벌 모아요', 300000, s => [Object.keys(s.cos).length, 6]],
].map(([id, n, d, rw, f]) => ({ id, n, d, rw, f }));
function claim(s) { const got = ACH.filter(a => { const [x, y] = a.f(s); return !s.ach[a.id] && x >= y }); for (const a of got) { s.ach[a.id] = s.day; s.money += a.rw } return got }
/* 불러온 저장은 남이 준 코드일 수도 있으니, 아는 칸만 알맞은 값으로 옮겨 담는다 */
function sanitize(o, sub) {
  if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.staff)) return null;
  const f = fresh(), num = (v, d, a = 0, b = 1e12) => Number.isFinite(v) ? clamp(v, a, b) : d, int = (v, d, a, b) => Math.round(num(v, d, a, b)), txt = (v, d, n) => typeof v === 'string' ? v.replace(/[<>&"'`\\]/g, '').slice(0, n) || d : d, obj = v => v && typeof v === 'object' ? v : {};
  const s = { ...f, day: int(o.day, 1, 1, 99999), money: int(o.money, 0, -1e10, 1e12), rating: num(o.rating, 2.5, 1, 5), lv: int(o.lv, 1, 1, 6), total: num(o.total, 0), best: num(o.best, 0, -1e12), top: num(o.top, 0, 0, 5), buzz: int(o.buzz, 0, 0, 4), name: txt(o.name, '꼬마 식당', 12), ev: EVENT[o.ev] ? o.ev : 'normal' };
  s.tables = int(o.tables, 3, 1, tableMax(s)); s.out = int(o.out, 0, 0, outMax(s)); for (const k in UP) s.up[k] = int(obj(o.up)[k], 0, 0, UP[k].max); for (const k in ST) s.st[k] = int(obj(o.st)[k], k === 'pot' || k === 'grill' ? 1 : 0, 0, 14); s.brd = int(o.brd, 0, 0, BRD_MAX); s.xc = int(o.xc, 0, 0, XMAX); s.xs = int(o.xs, 0, 0, XMAX); s.kit = Array.isArray(o.kit) && o.kit.length <= 40 && o.kit.every(k => k === '' || Object.hasOwn(KIT, k)) ? o.kit.slice() : null; while (slotUsed(s) > slotMax(s)) { if (s.xc) { s.xc--; continue } if (s.xs) { s.xs--; continue } if (s.brd) { s.brd--; continue } const k = Object.keys(ST).sort((a, b) => s.st[b] - s.st[a])[0]; s.st[k]-- }
  s.menu = {}; s.off = {}; for (const k in DISH) { if (obj(o.menu)[k]) s.menu[k] = int(o.menu[k], 1, 1, 6); if (obj(o.off)[k] && s.menu[k]) s.off[k] = 1 } if (!own(s)) s.menu = { ramen: 1, pork: 1 }; if (!menuOn(s).length) s.off = {};
  for (const k in PERK) s.perk[k] = int(obj(o.perk)[k], 0, 0, PERK[k].max); for (const k in s.cnt) s.cnt[k] = int(obj(o.cnt)[k], 0); s.odd = {}; for (const k in ODD) if (obj(o.odd)[k]) s.odd[k] = 1; s.nw = {}; for (const k in DISH) if (obj(o.nw)[k]) s.nw[k] = int(o.nw[k], 1); s.met = {}; for (const k in KIND) if (obj(o.met)[k]) s.met[k] = int(o.met[k], 1); s.ach = {}; for (const a of ACH) if (obj(o.ach)[a.id]) s.ach[a.id] = int(o.ach[a.id], 1, 1); if (Number.isInteger(o.style)) s.style = clamp(o.style, 0, 99);
  let id = 0; const man = (p, mx) => { p = obj(p); const q = { id: 'p' + id++ + Math.random().toString(36).slice(2, 6), name: txt(p.name, '알바', 6), look: int(p.look, 1, 0, 1e6), role: toRole(p.role) }; for (const k in STAT) q[k] = int(p[k], SKILL.includes(k) ? 1 : p.mgr ? 8 : 5, 1, SKILL.includes(k) ? mx : 10); if (p.mgr) return { ...q, mgr: true, ...(typeof p.wear === 'string' && Object.hasOwn(COS, p.wear) && obj(o.cos)[p.wear] ? { wear: p.wear } : {}) }; if (TRAIT[p.trait]) q.trait = p.trait; q.pay = int(p.pay, 0, 0, 1e6) || Math.round(fair(q) / 500) * 500; q.days = int(p.days, 20, 1, 400); if (Number.isFinite(p.keep)) q.keep = int(p.keep, 1, 1, 9); if (p.chief === true && Number.isFinite(p.pay0)) { q.chief = true; q.pay0 = int(p.pay0, 0, 0, 1e6) } if (p.intro) q.intro = txt(p.intro, '', 40); if (p.offer) q.offer = p.offer.no ? { no: true } : { pay: int(p.offer.pay, q.pay, 0, 1e6), days: int(p.offer.days, 7, 1, 60) }; return q };
  let one = false; s.staff = o.staff.slice(0, 13).map(p => man(p, 15)).filter(p => !p.mgr || !one && (one = true)); if (!one) migrate(s); s.area = sub && Object.hasOwn(AREA, o.area) ? o.area : 'home'; s.staff = s.staff.slice(0, Math.max(1, staffMax(s) + (chiefOf(s) ? 0 : 1))); if (!s.staff.some(p => p.mgr)) s.staff.unshift(mkManager()); s.staff.filter(p => p.chief).slice(1).forEach(demote);
  s.cands = (Array.isArray(o.cands) ? o.cands : []).slice(0, 6).filter(p => p && p.pay && p.intro).map(p => man({ ...p, mgr: false, chief: false }, 10)); for (const p of s.cands) p.keep = p.keep || 1; const b = obj(o.boss); for (const k of SKILL) s.boss[k] = int(b[k], 3, 1, 15); const op = obj(o.open), old = !o.open && s.day > 3; s.open = {}; if (op.crew || old || s.staff.length > 1 || s.cnt.served >= 35) s.open.crew = 1; if (op.learn || old || own(s) > 2 || s.cnt.served >= 20) s.open.learn = 1; const mg = s.staff.find(p => p.mgr); if (op.me || old || s.cnt.served >= 65 || SKILL.some(k => s.boss[k] > 3 || mg && mg[k] > 4) || Object.values(s.perk).some(Boolean)) s.open.me = 1; const seenMe = o.tut && s.open.me && op.me === undefined; if (!s.open.crew) s.cands = []; s.tut = {}; for (const [k, on] of [['shop', s.day > 2], ['learn', s.open.learn], ['crew', s.open.crew], ['me', s.open.me], ['room', 0], ['special', 0], ['togo', 0], ['reg', 0], ['group', 0], ['king', 0], ['land', 0], ['chief', 0]]) if (o.tut && !(k === 'me' && seenMe) ? obj(o.tut)[k] : on) s.tut[k] = 1; if (s.up.deco) s.open.room = 1; for (const [k, n] of [['room', 110], ['special', 170], ['togo', 240], ['reg', 330], ['group', 450], ['king', 560]]) if (op[k] || s.cnt.served >= n) s.open[k] = 1; s.reg = {}; for (const k in REG) if (s.open.reg && obj(o.reg)[k]) s.reg[k] = int(o.reg[k], 1, 1, HEART); { const q = obj(o.grp); s.grp = s.open.group && q.n ? { n: int(q.n, 2, 2, 5), rw: int(q.rw, 3e4, 0, 1e7), yes: q.yes ? 1 : 0 } : null } s.sp = s.menu[o.sp] && s.open.special ? o.sp : 0; s.spl = DISH[o.spl] ? o.spl : 0; s.spn = int(o.spn, 0, 0, 99); if (!s.open.togo) s.up.togo = 0;
  s.own = {}; for (const k in FUR) if (obj(o.own)[k]) s.own[k] = int(o.own[k], 1, 0, FUR_MAX); s.fur = {}; { const L = layout({ ...s, fur: {} }), P = Object.fromEntries(spotsOf(L).map(p => [p.id, p])); let n = 0; for (const [id, q] of Object.entries(obj(o.fur)).slice(0, 200)) { const f = typeof q === 'string' ? P[id] && { k: q, x: P[id].x, z: P[id].z, r: P[id].r } : obj(q); if (!f || !Object.hasOwn(FUR, f.k) || !Number.isFinite(f.x) || !Number.isFinite(f.z) || furLeft(s, f.k) < 1) continue; if (typeof q === 'string' && FUR[f.k].t !== P[id].t) continue; s.fur['f' + n++] = { k: f.k, x: Math.round(clamp(f.x, -1, L.W) * 100) / 100, z: Math.round(clamp(f.z, -1, L.D) * 100) / 100, r: num(f.r, 0, -7, 7) } } }
  s.sk = {}; s.skin = {}; for (const k in SKIN) { for (const i in SKIN[k].l) if (obj(o.sk)[k + '.' + i]) s.sk[k + '.' + i] = 1; const i = obj(o.skin)[k]; if (typeof i === 'string' && i && Object.hasOwn(SKIN[k].l, i)) s.skin[k] = i }
  s.cos = { crown: 1 }; for (const k in COS) if (obj(o.cos)[k]) s.cos[k] = 1; { const q = obj(o.king); s.king = { n: int(q.n, 0, 0, RIVAL.length), w: int(q.w, 0, 0, 9999), l: int(q.l, 0, 0, 99), day: int(q.day, 0, 0, s.day + KING_REST), yes: q.yes && s.open.king ? 1 : 0, seen: q.seen ? 1 : 0 }; if (s.king.n) s.open.king = 1; if (s.king.n < RIVAL.length) delete s.cos.king; else s.cos.king = 1 } s.wear = Object.hasOwn(s.cos, o.wear) ? o.wear : 'crown';
  s.hist = (Array.isArray(o.hist) ? o.hist : []).slice(-30).filter(h => Array.isArray(h) && h.slice(0, 3).every(Number.isFinite)).map(h => h.slice(0, 3)); const g = obj(o.goal); s.goal = ['serve', 'sales', 'five', 'noburn', 'nolost', 'tips', 'dish'].includes(g.k) && DISH[g.dish || 'ramen'] ? { k: g.k, n: int(g.n, 0), dish: g.dish || 'ramen', rw: int(g.rw, 0, 0, 1e7) } : mkGoal(s);
  s.bty = int(o.bty, 0, 0, BEA.length);
  s.ask = { i: int(obj(o.ask).i, 0, 0, ASK.length), n: int(obj(o.ask).n, 0, 0, 9999) };
  s.area = sub && Object.hasOwn(AREA, o.area) ? o.area : 'home'; s.more = []; s.cur = 0;
  if (!sub) { const n = refund(o); if (n) { s.money += n; s.back = n } const base = { ...o }; for (const k of OWN) delete base[k];
    for (const e of (Array.isArray(o.more) ? o.more : []).slice(0, 5)) { if (!e || !Object.hasOwn(AREA, e.area) || e.area === 'home' || s.more.some(q => q.area === e.area)) continue; const t = sanitize({ ...base, ...e, more: 0, branch: 0, up: { ...obj(e.up), fast: 0 }, grp: 0 }, 1); if (!t) continue; const d = {}; for (const k of OWN) if (t[k] !== undefined) d[k] = t[k]; d.grp = null; s.more.push(d) }
    s.cur = int(o.cur, 0, 0, s.more.length) }
  return s;
}
function migrate(s) { // 매니저와 이력서가 없던 때의 저장
  s.perk = { cheer: 0, talk: 0, lead: 0, eye: 0, ...s.perk };
  if (!s.staff.some(p => p.mgr)) { const m = s.staff[0]; if (m) { m.mgr = true; for (const k of SKILL) m[k] = Math.max(4, m[k]) } else s.staff.push(mkManager()) }
  for (const p of s.staff) if (!p.mgr && !p.pay) { p.pay = Math.round(fair(p) / 500) * 500; p.days = 20 }
  if (s.cands.some(p => !p.pay)) { s.cands = []; newCands(s) } s.goal = mkGoal(s); s.bal = 32; return s;
}

/* ───── 가게 배치. 칸 (x,z), z=0이 주방 벽, z=D-1이 문 쪽 ───── */
const KZ = 3.6, PX = 5, PZ = 2.6; // 카운터 줄의 z, 테이블 사이 가로와 세로 간격. 지나다닐 길이 넉넉하다
const KIT = { cold: '냉장고', board: '손질대', pot: ST.pot.n, grill: ST.grill.n, fry: ST.fry.n, oven: ST.oven.n, rack: '접시대', sink: '싱크대' };
// 주방 뒷줄에 무엇이 어디 있는지. 손대지 않았으면 알맞게 늘어놓고, 직접 옮겼으면 그 자리를 지킨다. 새로 산 것은 가까운 빈자리에 놓는다
function kitOf(s, W) {
  const o = Array(W).fill(''), ks = ['pot', 'grill', 'fry', 'oven'], ns = (s.lv >= 5 ? 2 : 1) + (s.xs || 0), nb = boardsOf(s), xc = s.xc || 0, n = fires(s), two = s.lv >= 3 && W - ns - nb - 1 - n - xc >= 3; let x = 0, m = 0; // 큰 가게는 주방 가운데에 냉장고와 손질대를 하나씩 더 둔다. 두 구역으로 나뉘어 한곳에 몰리지 않는다
  o[x++] = 'cold'; for (let i = 0; i < nb; i++) o[x++] = 'board'; for (const k of ks) for (let i = 0; i < s.st[k]; i++) { if (two && m++ === Math.ceil(n / 2)) { o[x++] = 'cold'; o[x++] = 'board' } o[x++] = k } for (let i = 0; i < xc; i++) o[x++] = 'cold'; for (let i = 1; i <= ns; i++) o[W - i] = 'sink'; o[W - ns - 1] = 'rack';
  if (!s.kit) return o; const need = {}, r = Array(W).fill(''); for (const k of o) if (k) need[k] = (need[k] || 0) + 1; for (let i = 0; i < W; i++) { const k = s.kit[i]; if (k && need[k]) { r[i] = k; need[k]-- } }
  for (let i = 0; i < W; i++) { const k = o[i]; if (!k || !need[k] || r[i] === k) continue; let b = -1; for (let j = 0; j < W; j++) if (!r[j] && (b < 0 || Math.abs(j - i) < Math.abs(b - i))) b = j; r[b] = k; need[k]-- }
  for (const k in need) while (need[k] > 0) { r[r.indexOf('')] = k; need[k]-- } return r;
}
function layout(s) {
  const [w0, rows] = SIZE[s.lv - 1], cols = w0 / 4, W = cols * PX, z0 = KZ + 2.4, D = z0 + (rows - 1) * PZ + 2.8, A = areaOf(s), door = PX * (A.door === 1 ? 1 : A.door === -1 ? cols - 1 : Math.ceil(cols / 2)) - 1;
  const L = { W, D, cols, rows, door, boards: [], sinks: [], stoves: [], counter: [], tables: [], fridge: 0, shelf: [-.42, 1.8], kz: KZ, rz: i => z0 + i * PZ, bin: [W - .74, KZ + 1.3], RL: A.rl || 1.4, RR: A.rr || 2.2, area: s.area || 'home' }; // RL, RR: 앞쪽 둥근 모서리의 반지름
  L.cold = []; L.free = []; L.kit = kitOf(s, W); L.kit.forEach((k, x) => { if (!k) L.free.push(x); else if (k === 'cold') L.cold.push(x); else if (k === 'board') L.boards.push(x); else if (k === 'sink') L.sinks.unshift(x); else if (k === 'rack') L.rack = x; else L.stoves.push({ kind: k, x }) });
  for (let c = 1; c < W - 1; c++) if (c !== door) L.counter.push(c);
  // 가운데(문 가까운) 자리부터 채우지 않고 주방 가까운 줄부터 채운다
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (L.tables.length < s.tables) L.tables.push({ x: c * PX + 2, z: L.rz(r) });
  L.pos = L.counter.includes(door - 1) ? door - .66 : door + .66; /* 포스기: 문 앞 통로 옆 카운터 끝 */ L.F = D + (s.out ? 3 : 0); L.qx = door + (s.out ? .95 : 0); // F: 가게 앞마당 끝, qx: 줄의 맨 앞. 야외 자리가 있으면 문 앞을 비워 둔다
  for (let c = 0; c < s.out && c < cols; c++) L.tables.push({ x: c * PX + 2, z: D + 2.45, out: 1 });
  L.fur = Object.entries(s.fur || {}).map(([id, f]) => ({ id, t: FUR[f.k].t, ...f })); L.nav = new Nav(L); return L;
}
/* ───── 길과 충돌. 가구와 벽은 네모, 사람은 반지름 BODY의 동그라미다 ───── */
const BODY = .23;
const CAP = L => 2 + L.boards.length; // 한꺼번에 새 요리를 시작하는 사람 수. 냉장고와 도마 앞이 붐비지 않게 한다
class Nav {
  constructor(L) {
    const { W, D, door } = L, S = this.solid = [[-.75, -.8, W - .25, .45], [-.75, -.8, -.55, D - .4 - L.RL], [W - .45, -.8, W - .25, D - .4 - L.RR], [-.65 + L.RL, D - .5, door - .6, D - .3], [door + .6, D - .5, W - .35 - L.RR, D - .3], [L.shelf[0] - .13, L.shelf[1] - .38, L.shelf[0] + .13, L.shelf[1] + .38], [L.bin[0] - .2, L.bin[1] - .2, L.bin[0] + .2, L.bin[1] + .2], [door - 1.95, D + .2, door - 1.45, D + .5], [W + 1, D + .05, W + 2.2, D + .4]];
    for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); for (const [x, r, k] of [[-.65 + L.RL, L.RL, -1], [W - .35 - L.RR, L.RR, 1]]) S.push([x + k * r * c - .11, D - .4 - r + r * s - .11, x + k * r * c + .11, D - .4 - r + r * s + .11]) } // 둥근 모서리
    for (const f of L.fur) if (f.t === 'f') S.push([f.x - .25, f.z - .25, f.x + .25, f.z + .25]); for (const c of L.counter) S.push([c - .5, KZ - .38, c + .5, KZ + .38]); for (const t of L.tables) S.push([t.x - .5, t.z - .48, t.x + .5, t.z + .48], [t.x - 1.3, t.z - .28, t.x + 1.3, t.z + .28]); for (const t of L.tables) if (t.out) S.push([t.x - 1.15, D + 3.85, t.x + 1.15, D + 4.1]); // 야외 자리 앞 화분
    this.x0 = -7; this.c = .125; this.nx = Math.round((W + 13) / this.c); this.nz = Math.round((L.F + 3.5) / this.c); this.f = new Uint8Array(this.nx * this.nz).fill(1); // 0 막힘, 1 지나감, 2 넉넉함
    const c = this.c; for (let z = 0; z < this.nz; z++) for (let x = 0; x < this.nx; x++) this.f[z * this.nx + x] = 2;
    for (const [a, b, e, g] of S) for (let z = Math.max(0, Math.floor((b - .5) / c)); z <= Math.min(this.nz - 1, Math.ceil((g + .5) / c)); z++) for (let x = Math.max(0, Math.floor((a - .5 + 7) / c)); x <= Math.min(this.nx - 1, Math.ceil((e + .5 + 7) / c)); x++) { const X = x * c - 7, Z = z * c, d = Math.hypot(X - clamp(X, a, e), Z - clamp(Z, b, g)), i = z * this.nx + x, v = d < BODY - .015 ? 0 : d < .36 ? 1 : 2; if (v < this.f[i]) this.f[i] = v }
  }
  at(x, z) { const X = Math.round((x + 7) / this.c), Z = Math.round(z / this.c); return X < 0 || Z < 0 || X >= this.nx || Z >= this.nz ? 0 : this.f[Z * this.nx + X] }
  see(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .1); for (let i = 1; i <= n; i++) if (!this.at(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true }
  snap(p) { // 가장 가까운 설 수 있는 곳(길찾기 칸 .25에 맞춘다)
    const X = Math.round((p[0] + 7) * 4), Z = Math.round(p[1] * 4); let b = null, bd = 1e9; for (let r = 0; r < 14; r++) { for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) { if (Math.max(Math.abs(x), Math.abs(z)) !== r) continue; const q = [(X + x) / 4 - 7, (Z + z) / 4]; if (!this.at(...q)) continue; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; b = q } } if (b && bd <= r * .25) break } return b || p }
  out(o) { for (const [a, b, e, g] of this.solid) { if (o.x < a - BODY || o.x > e + BODY || o.z < b - BODY || o.z > g + BODY) continue; const cx = clamp(o.x, a, e), cz = clamp(o.z, b, g), dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz); if (d >= BODY) continue; if (d > 1e-4) { o.x = cx + dx / d * BODY; o.z = cz + dz / d * BODY } else { const l = [o.x - a, e - o.x, o.z - b, g - o.z], m = l.indexOf(Math.min(...l)); if (m === 0) o.x = a - BODY; else if (m === 1) o.x = e + BODY; else if (m === 2) o.z = b - BODY; else o.z = g + BODY } } }
  path(a, b) { // A* 뒤에 보이는 데까지 곧게 편다
    if (!this.at(...b)) b = this.snap(b); if (this.at(...a) && this.see(a, b)) return [b];
    const NX = this.nx >> 1, NZ = this.nz >> 1, A = this.snap(a), B = this.snap(b), id = p => Math.round(p[1] * 4) * NX + Math.round((p[0] + 7) * 4), s = id(A), e = id(B), g = new Map([[s, 0]]), from = new Map(), H = [], bx = e % NX, bz = e / NX | 0, h = i => { const x = Math.abs(i % NX - bx), z = Math.abs((i / NX | 0) - bz); return Math.max(x, z) + .414 * Math.min(x, z) };
    const push = (f, i) => { let k = H.length; H.push([f, i]); while (k) { const p = k - 1 >> 1; if (H[p][0] <= f) break; H[k] = H[p]; k = p } H[k] = [f, i] }, popH = () => { const t = H[0], l = H.pop(); if (H.length) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= l[0]) break; H[k] = H[c]; k = c } H[k] = l } return t };
    push(h(s), s); const done = new Set(); while (H.length) { const [, i] = popH(); if (i === e) break; if (done.has(i)) continue; done.add(i); const x = i % NX, z = i / NX | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue; const v = this.f[Z * 2 * this.nx + X * 2]; if (!v || dx && dz && (!this.f[z * 2 * this.nx + X * 2] || !this.f[Z * 2 * this.nx + x * 2])) continue; const j = Z * NX + X, c = g.get(i) + (dx && dz ? 1.414 : 1) * (v === 1 ? 1.25 : 1); if (c < (g.get(j) ?? 1e9)) { g.set(j, c); from.set(j, i); push(c + h(j), j) } } }
    if (e !== s && !from.has(e)) return [b]; const p = [b]; for (let i = e; i !== s; i = from.get(i)) p.unshift([i % NX / 4 - 7, (i / NX | 0) / 4]); p.unshift(A);
    const o = []; let i = 0; while (i < p.length - 1) { let j = p.length - 1; while (j > i + 1 && !this.see(p[i], p[j])) j--; o.push(p[j]); i = j } return o.length ? o : [b];
  }
}
/* 가구를 놓아도 되는 곳인지. 벽, 테이블, 다른 가구, 문 앞을 피하고 사람이 다니는 길을 막지 않아야 한다 */
const HALF = .27, WZ = -.53;
const fits = (L, f) => { if (f.t === 'w') return f.x >= .6 && f.x <= L.W - 1.6 && L.fur.every(o => o.t !== 'w' || Math.abs(o.x - f.x) >= .92);
  if (f.x < -.3 || f.x > L.W - .68 || f.z < KZ + .95 || f.z > L.D - .85 || Math.abs(f.x - L.door) < 1 && f.z > L.D - 2) return false;
  return L.nav.solid.every(([a, b, c, d]) => f.x + HALF <= a || f.x - HALF >= c || f.z + HALF <= b || f.z - HALF >= d) };
const flood = L => { const n = L.nav, NX = Math.ceil(L.W + 1.5) * 4, NZ = Math.ceil(L.D + 1) * 4, o = new Uint8Array(NX * NZ), at = i => n.at(i % NX / 4 - 1, (i / NX | 0) / 4), s0 = Math.round((L.D - 1) * 4) * NX + Math.round((L.door + 1) * 4), q = [s0]; o[s0] = 1; while (q.length) { const i = q.pop(), x = i % NX; for (const j of [x ? i - 1 : -1, x < NX - 1 ? i + 1 : -1, i - NX, i + NX]) if (j >= 0 && j < o.length && !o[j] && at(j)) { o[j] = 1; q.push(j) } } return { o, at } };
// s에 지금 놓인 가구를 두고 f를 더 놓을 수 있는지 살피는 함수를 돌려준다
const furTest = s => { const L = layout(s), A = flood(L); return f => { if (!fits(L, f)) return false; if (f.t === 'w') return true; const M = { ...L, fur: [...L.fur, f] }; M.nav = new Nav(M); const B = flood(M); for (let i = 0; i < A.o.length; i++) if (A.o[i] && !B.o[i] && B.at(i)) return false; return true } };
const furSpot = (s, k, test = furTest(s)) => { const L = layout(s), t = FUR[k].t, l = spotsOf(L).filter(p => p.t === t); if (t === 'w') for (let x = .7; x <= L.W - 1.6; x += .25) l.push({ x, z: WZ, r: 0 }); else for (let z = KZ + 1; z < L.D - .8; z += .5) for (const x of [-.27, L.W - .73, L.W / 2 - .5]) l.push({ x, z, r: x < 0 ? Math.PI / 2 : x > L.W / 2 ? -Math.PI / 2 : 0 }); const p = l.find(p => test({ k, t, x: p.x, z: p.z })); return p ? { k, x: p.x, z: p.z, r: p.r } : null };
// 가게가 넓어지거나 테이블이 늘어 자리가 안 맞는 가구는 창고에 넣는다. 산 것은 그대로 남는다. 넣은 개수를 돌려준다
const tidy = s => { const l = Object.entries(s.fur); if (!l.length) return 0; const E = { ...s, fur: {} }, L0 = layout(E), A = flood(L0), L = layout(s), B = flood(L); let ok = true; for (const f of L.fur) if (!fits({ ...L0, fur: L.fur.filter(o => o !== f), nav: L0.nav }, f) || L.fur.some(o => o !== f && o.t === 'f' && f.t === 'f' && Math.abs(o.x - f.x) < HALF * 2 && Math.abs(o.z - f.z) < HALF * 2)) ok = false; for (let i = 0; ok && i < A.o.length; i++) if (A.o[i] && !B.o[i] && B.at(i)) ok = false; if (ok) return 0;
  let n = 0; for (const [id, f] of l) if (furTest(E)({ ...f, t: FUR[f.k].t })) E.fur[id] = f; else n++; s.fur = E.fur; return n };
const route = (L, a, b) => L.nav.path(a, b);

/* 모든 점포가 끝난 뒤 날짜를 넘긴다. leds는 점포 차례대로 */
function nextDay(r, leds) {
  const s = r, l0 = leds[0], lost = leds.reduce((a, l) => a + l.lost, 0); for (const l of leds) { l.open = []; l.bye = [] } { const was = askOf(s)?.ok; askStep(s, leds); const a = askOf(s); l0.ask = a && a.ok && !was ? a.n : '' }
  l0.open = Object.keys(OPEN).filter(k => { const [x, y] = OPEN[k].f(s); return !s.open[k] && (x >= y || k === 'crew' && s.day > 1 && lost >= 2) }).slice(0, 1); for (const k of l0.open) s.open[k] = 1; const first = l0.open.includes('crew');
  s.day++; s.ev = mkEv(s);
  leds.forEach((l, i) => { const s = shopOf(r, i); s.buzz = Math.min(4, l.buzz); for (const p of s.staff) if (!p.mgr && !p.chief && --p.days <= 0) l.bye.push(p.name); s.staff = s.staff.filter(p => p.mgr || p.days > 0); for (const p of s.staff) if (!p.mgr && !p.chief && p.days <= 3 && !p.offer) p.offer = mkOffer(s, p); newCands(s); if (!i && first) while (s.cands.length < 3) { s.cands.push(mkCand(s)); s.fresh++ } s.goal = mkGoal(s); s.grp = !i && s.open.group && !s.grp && Math.random() < .45 ? mkGrp(s) : null });
}
/* ───── 하루 장사 ───── */
class Day {
  constructor(s, o = {}) { // away: 사장이 다른 점포에 있다. multi: 점포가 여럿이라 정산을 밖에서 모아 한다
    this.away = !!o.away; this.multi = !!o.multi; this.area = areaOf(s); this.young = ageOf(s) < 8;
    this.s = s; this.L = layout(s); this.t = 0; this.ev = []; this.id = 1; this.parties = []; this.tickets = []; this.over = false; this.taskT = 0; this.tasks = [];
    this.tables = this.L.tables.map((t, i) => ({ i, ...t, party: null, dirty: 0 }));
    this.stoves = this.L.stoves.map((t, i) => ({ i, ...t, item: null, held: false }));
    this.sinks = this.L.sinks.map(x => ({ x, z: 0 })); this.clean = plates(s); this.res = 0; this.wet = 0; this.dirty = 0; // clean: 아직 임자 없는 접시, res: 만드는 요리가 쓸 접시(둘 다 접시대에 있다), wet: 씻었지만 아직 안 올린 접시
    this.washT = 0; this.cheerT = 0; this.cheered = false; this.mood = 1 + .05 * s.staff.filter(p => p.trait === 'mood').length + .04 * s.perk.lead; this.mess = false; this.bin = { id: 'bin', x: this.L.bin[0], z: this.L.bin[1] };
    this.spill = []; if (s.day >= 3 && Math.random() < .28) this.spill.push(rnd(50, 220) * DK); // 사나흘에 한 번쯤만 넘어진다
    this.duel = s.area === 'home' && s.king.yes && s.open.king && rival(s).wait < 1 && !rival(s).need ? { ...rival(s), raw: 0, cap: Math.max(4, Math.min(comeN(s), 10 + (comeN(s) - 10) * .62)), new: {}, bad: 0 } : null; this.rudeN = 0; this.brkN = 0; this.odd = this.away ? '' : mkOdd(s); this.oddT = rnd(18, 40); this.cat = null; this.dark = false; this.leak = null; this.song = 1 + .1 * Math.min(2, s.staff.filter(p => p.trait === 'singer').length);

    this.led = { bw: 0, pass: 0, lack: {}, sales: 0, tips: 0, ing: 0, waste: 0, broke: 0, served: 0, lost: 0, rude: 0, sold: {}, sm: {}, im: {}, pw: [], buzz: 0, gift: 0, burn: 0, guests: 0, stars: [0, 0, 0, 0, 0], rev: [], r0: s.rating };
    const L = this.L, mk = (p, i, boss) => ({ p, boss, x: standAt(L, i, s.staff.length + 1)[0], z: standAt(L, i, s.staff.length + 1)[1], vx: 0, vz: 0, path: [], idle: rnd(0, 2), rest: rnd(3, 8), job: null, carry: null, q: [], brk: null, daze: 0, awe: 0, off: boss || p.mgr || p.chief ? [] : this.breaks(p), think: rnd(.3, 1), say: '', face: null, id: boss ? 'boss' : p.id });
    this.actors = [mk(s.boss, 0, true), ...s.staff.map((p, i) => mk(p, i + 1, false))]; this.boss = this.actors[0]; if (this.away) this.gone();
    const n = expect(s); this.arr = []; // 점심과 저녁에 몰린다
    for (let i = 0; i < n; i++) { const u = Math.pow((i + rnd(.1, .9)) / n, this.area.rush ? 1.6 : 1); this.arr.push(4 + (DAY_T - LAST - 4) * (u + .055 * Math.sin(u * Math.PI * 4))) }
    // 문을 열고 한참 멍하니 기다리지 않게 첫 손님은 바로 온다
    this.tg = Array.from({ length: (s.up.togo || 0) * 3 }, () => rnd(15, DAY_T - LAST - 5)).sort((a, b) => a - b); this.arr.sort((a, b) => a - b); if (this.arr.length) this.arr[0] = rnd(.5, 2); if (this.arr.length > 6 && s.tables > 5) this.arr[1] = Math.min(this.arr[1], rnd(2, 4)); this.gt = s.grp && s.grp.yes ? rnd(95, 150) * DK : 0; this.gn = 0; { const l = Object.keys(REG).filter(k => DISH[REG[k].d] && menuOn(s).includes(REG[k].d)); this.regs = s.open.reg && l.length && s.area === 'home' ? [[rnd(20, 120) * DK, pick(l)], [rnd(140, 235) * DK, pick(l)]].filter((q, i, a) => !i || q[1] !== a[0][1]) : [] } this.vip = s.ev === 'blog' ? Math.floor(n * rnd(.3, .7)) : -1; this.came = 0;
  }
  // 성실하지 않을수록 자주 쉬러 나간다. 센스가 낮아도 가끔 일을 잊고 나간다
  breaks(p) {
    if (p.trait === 'smoke') { const t = rnd(22, 48); return Math.random() < .5 ? [{ t, smoke: 1 }] : [{ t, smoke: 1 }, { t: t + rnd(28, 40), smoke: 1 }] }
    return Math.random() < .55 * weak(p.sin) + .1 * weak(p.iq) ? [{ t: rnd(30, DAY_T - 45) }] : [];
  } // 한 사람이 하루에 많아야 한 번
  gone() { const b = this.boss; Object.assign(b, { x: -60, z: 60, vx: 0, vz: 0, path: [], q: [], job: null, moving: false }) }
  leads(a) { return this.away && !!a.p.chief } // 사장이 없으면 지점장이 급한 일을 맡는다
  sendOff(id) { // 사장 차를 타고 다른 점포로 간다. 맡던 일은 다른 사람이 이어받는다
    const a = this.actors.find(a => a.id === id); if (!a || a.boss || a.p.mgr || a.p.chief || a.brk || this.over) return null; this.drop(a); this.actors = this.actors.filter(o => o !== a); if (a.p.trait === 'mood') this.mood -= .05; return a }
  join(a) { const L = this.L; if (this.over || this.actors.includes(a)) return; Object.assign(a, { x: L.door + .7, z: L.D + 1.2, vx: 0, vz: 0, dir: Math.PI, face: null, q: [], daze: 0, tel: 0, think: .3, spot: null }); a.path = route(L, [a.x, a.z], [L.door + .5, L.D - 1.4]); this.actors.push(a); if (a.p.trait === 'mood') this.mood += .05 }
  bossOut() { this.drop(this.boss); this.away = true; this.gone() }
  bossIn() { const b = this.boss, L = this.L; this.away = false; Object.assign(b, { x: L.door, z: L.D + 1, vx: 0, vz: 0, dir: Math.PI, face: null }); b.path = route(L, [b.x, b.z], [L.door, L.D - 1.6]) }
  // 사장이 없는 점포에 무슨 일이 있는지. 화면에서는 가장 급한 하나만 보여 준다
  news() { const n = this.parties.filter(p => p.table && p.state !== 'leave').length, w = this.parties.filter(p => p.pat < .35 && ['queue', 'order', 'wait'].includes(p.state)).length; return { n, bad: this.over ? '' : this.parties.some(p => p.state === 'rude') ? '진상 손님이 있어요' : this.dark ? '정전이에요' : this.leak ? '천장에서 물이 새요' : w > 1 ? `${w}팀이 지쳐 가요` : '' } }
  emit(t, o) { this.ev.push({ t, ...o }) }
  step(dt) {
    if (this.over) return; this.t += dt; if (this.cheerT > 0) this.cheerT -= dt; if (this.away && !this.cheered && chiefOf(this.s) && this.parties.filter(p => p.pat < .6 && ['queue', 'order', 'wait'].includes(p.state)).length > 2) this.cheer(); // 지점장이 응원도 외친다
    while (this.arr.length && this.arr[0] <= this.t) { if (this.young && this.t < DAY_T - 4 && !this.closed && this.tables.filter(t => !t.party && !t.dirty).length <= this.parties.filter(p => p.state === 'queue').length) { this.arr[0] = this.t + rnd(4, 8); this.arr.sort((a, b) => a - b); break } if (!this.young && !this.closed && (this.packed() || this.tables.filter(t => !t.party && !t.dirty).length <= this.parties.filter(p => p.state === 'queue').length)) { if (this.t > DAY_T - 10) { this.arr.shift(); this.led.pass++; continue } this.arr[0] = this.t + rnd(5, 9); this.arr.sort((a, b) => a - b); break } /* 자리가 날 즈음에 다시 온다. 마감이 가까우면 그냥 지나간다 */ if (this.young && this.t >= DAY_T - 4) { this.arr = []; break } this.arr.shift(); this.arrive() } // 초반에는 자리가 날 즈음에 온다
    if (this.gt && this.t >= this.gt) { this.gt = 0; for (let i = 0; i < this.s.grp.n; i++) this.arrive({ kind: 'group' }); this.emit('group', {}) } if (this.regs.length && this.t >= this.regs[0][0]) this.arrive({ kind: 'reg', reg: this.regs.shift()[1] });
    if (this.tg.length && this.tg[0] <= this.t) { if (this.closed) this.tg = []; else if (this.parties.some(p => p.togo && p.state !== 'leave')) this.tg[0] = this.t + 5; else { this.tg.shift(); this.rider() } }
    if (this.spill.length && this.t > this.spill[0]) { this.spill.shift(); if (!this.mess) { this.mess = true; this.emit('spill', { x: this.bin.x, z: this.bin.z }) } }
    this.crowd = [...(this.away ? this.actors.slice(1) : this.actors), ...this.parties.flatMap(p => p.guests.filter(g => !g.sit && !g.off && !(g.path[0] && g.path[0][2]) && (g.path.length || !g.in)))]; this.stepParties(dt); this.stepStoves(dt); this.stepOrphans(dt);
    if (this.s.up.washer && this.dirty > 0) { this.washT += dt * this.s.up.washer; if (this.washT > 4) { this.washT = 0; this.dirty--; this.wet++ } }
    this.stepOdd(dt);
    this.taskT -= dt; if (this.taskT <= 0) { this.taskT = .12; this.tasks = this.listTasks(); this.lack() }
    for (const a of this.actors) if (!a.boss || !this.away) this.stepActor(a, dt);
    this.apart();
    if (this.t > DAY_T && !this.closed) { this.closed = true; this.emit('close', {}); for (const p of this.parties) if (p.state === 'queue') this.leave(p, false) }
    if (this.closed) { this.out = this.parties.every(p => p.state === 'leave') ? (this.out || 0) + dt : 0; if (!this.parties.length || this.out > 3) this.finish() } // 마지막 손님이 일어나 나가면 끝난다
  }
  finish() {
    this.over = true; const s = this.s, l = this.led; l.wage = s.staff.reduce((a, p) => a + wage(p), 0); l.pw = s.staff.filter(p => wage(p)).map(p => [p.name, wage(p)]); l.rent = rentOf(s);
    l.goal = s.goal; l.goalOk = s.day > 2 && goalOk(s.goal, l); l.reward = l.goalOk ? s.goal.rw : 0;
    l.grp = s.grp && s.grp.yes ? { n: s.grp.n, ok: this.gn >= s.grp.n } : null; if (l.grp && l.grp.ok) l.gift += s.grp.rw;
    if (this.duel) { const q = this.duel, me = this.me(), win = me >= q.R, k = s.king; l.king = { i: q.i, me, R: q.R, win, def: q.def, rw: win ? q.rw : 0 }; k.yes = 0; k.day = s.day + (win && q.def ? 5 : win ? KING_REST : 2); if (win) { l.gift += q.rw; k.l = 0; if (q.def) k.w++; else if (++k.n === RIVAL.length) s.cos.king = 1 } else k.l++ } l.net = l.sales + l.tips + l.reward + l.gift - l.ing - l.broke - l.wage - l.rent; s.money += l.net; s.total += l.sales + l.tips; s.best = Math.max(s.best, l.net);
    if (s.sp && menuOn(s).includes(s.sp)) { s.spn = s.spl === s.sp ? s.spn + 1 : 1; s.spl = s.sp } s.cnt.served += l.served; s.cnt.five += l.stars[3] + l.stars[4]; s.cnt.rude += l.rude; s.cnt.goal += l.goalOk ? 1 : 0; s.cnt.clean += l.burn ? 0 : 1; s.top = Math.max(s.top || 0, s.rating);
    l.day = s.day; l.r1 = s.rating; l.name = shopName(s); s.hist.push([s.day, l.net, +s.rating.toFixed(2)]); if (s.hist.length > 30) s.hist.shift(); if (!this.multi) nextDay(s, [l]);
    this.emit('over', {});
  }

  /* 별난 일: 손님 일은 arrive에서, 고양이와 정전은 여기서 시작한다 */
  stepOdd(dt) {
    const L = this.L, c = this.cat;
    if (['cat', 'dark', 'leak'].includes(this.odd) && this.t > this.oddT && !this.closed) {
      if (this.odd === 'cat') { this.cat = { id: 'cat', x: L.door - 2.5, z: L.F + 1, vx: 0, vz: 0, path: [], t: 0, wait: 0, n: 0 }; this.cat.path = route(L, [L.door - 2.5, L.F + 1], [L.door, L.D - 1]) } else if (this.odd === 'leak') { const x = L.door + (L.cols > 2 ? PX / 2 : 0), q = L.nav.snap([clamp(x, 1, L.W - 1.6), KZ + 1.75]); this.leak = { id: 0, x: q[0], z: q[1] } } else this.dark = true;
      this.s.odd[this.odd] = 1; this.emit(this.odd, { x: L.door, z: L.D - 1 }); this.odd = '';
    }
    if (!c) return; c.t += dt; this.walk(c, c.out ? 1.7 : 1.05, dt); if (c.path.length) return;
    if (c.out) { this.cat = null; return }
    if (c.held) return; if (c.t > 45 || c.pet && c.t > c.pet || this.closed) { c.out = 1; c.path = route(L, [c.x, c.z], [L.door - 4, L.F + 1.2]); return }
    if ((c.wait -= dt) <= 0) { c.wait = rnd(1.5, 5); c.path = route(L, [c.x, c.z], [rnd(.6, L.W - 1.6), rnd(KZ + 1, L.D - 1.2)]) }
  }

  /* 손님 */
  arrive(o) { // o: 단골이나 단체처럼 정해진 손님
    if (!o && this.packed()) { this.led.pass++; return } // 너무 붐비면 그냥 지나간다
    let s = this.s, L = this.L, side = Math.random() < .5 ? -5 : L.W + 4, n = o ? o.reg ? 1 : 2 : Math.random() < .35 ? 1 : 2, vip = !o && this.came++ === this.vip;
    let u = Math.random(), rude = !o && !vip && this.s.day >= 4 && this.rudeN < 1 + (this.s.lv > 2) + (this.s.lv > 4) && Math.random() < .0235 * this.area.rude && ++this.rudeN, kind = o ? o.kind : rude ? 'rude' : vip || this.s.day < 2 ? null : this.area.kind && Math.random() < this.area.kind[1] ? this.area.kind[0] : EVENT[s.ev].k && u < EVENT[s.ev].k[1] ? EVENT[s.ev].k[0] : u < .1 ? 'hurry' : u < .18 ? 'slow' : this.duel && this.duel.k === 'gourmet' && u < .7 && s.day > 1 ? 'gourmet' : u < .27 ? 'student' : u < .34 && s.day > 3 ? 'gourmet' : u < .41 && s.day > 3 ? 'tourist' : u < .46 && s.day > 5 ? 'rich' : null, odd = !o && !vip && !rude && KIND[this.odd] && this.came > 1;
    if (odd) { kind = this.odd; if (kind === 'love' || kind === 'birth') n = 2; if (kind === 'celeb') n = 1; this.odd = ''; s.odd[kind] = 1 }
    const p = { id: this.id++, n, vip, kind, tipx: 0, state: 'queue', pat: 1, table: null, t: 0, taste: 0, got: 0, calm: false, guests: [] };
    for (let i = 0; i < n; i++) p.guests.push({ id: p.id + '_' + i, look: Math.random() * 1e6 | 0, x: side + (side < 0 ? -i : i) * .7, z: L.F + 1.5 + i * .55, vx: 0, vz: 0, sp: rnd(.92, 1.1), path: [], sit: false, dish: null, kid: i > 0 && !kind && Math.random() < .3 });
    if (o && o.reg) { p.reg = o.reg; p.guests[0].look = REG[o.reg].look } this.parties.push(p); this.led.guests += n; if (kind) s.met[kind] = (s.met[kind] || 0) + 1;
  }
  rider() { // 포장 주문: 포스기로 주문이 먼저 들어와 바로 만들기 시작하고, 기사는 조금 뒤에 문 앞으로 온다. 자리도 접시도 안 쓴다
    const L = this.L, x = Math.random() < .5 ? -5 : L.W + 4, p = { id: this.id++, n: 1, vip: false, kind: null, togo: true, tipx: 0, state: 'come', pat: 1, table: { x: L.door - .9, z: L.D - .95, togo: 1 }, t: 0, taste: 0, got: 0, calm: false, eta: this.t + rnd(30, 42), from: x, guests: [] };
    p.guests.push({ id: p.id + '_0', look: Math.random() * 1e6 | 0, x: -60, z: 60, vx: 0, vz: 0, sp: 1.15, path: [], sit: false, dish: null }); this.parties.push(p); this.led.guests++; this.takeOrder(p); p.state = 'come'; this.emit('phone', { x: this.L.pos, z: KZ, dish: p.guests[0].dish });
  }
  // 문 앞에 온 손님 가운데 빈자리 수만큼만 부를 수 있다
  lack() { // 요리가 밀린 까닭을 잰다. 정산에서 무엇을 늘리면 좋을지 알려 준다
    const l = this.led.lack, w = this.tasks.filter(k => k.type === 'cook' && k.ref.state === 'wait' && !k.ref.claimed); if (w.length < 2) return;
    const no = w.filter(k => k.no === 'stove'), k = w.filter(k => k.no === 'plate').length > w.length / 2 ? 'plate' : no.length > w.length / 2 ? firstSt(no[0].ref.dish) : this.actors.some(a => !a.boss && !a.job && !a.brk) ? '' : 'hand'; if (k) l[k] = (l[k] || 0) + .12;
  }
  // 화구 하나에 밀린 요리 수. 불이 필요 없는 요리는 0
  jam(k) { const n = k && this.stoves.filter(v => v.kind === k).length; return n ? this.tickets.filter(t => t.state === 'wait' && firstSt(t.dish) === k).length / n : 0 }
  // 주방이 벅찬가: 아직 시작 못 한 요리와 곧 들어올 주문을 쓸 수 있는 화구, 요리할 사람 수와 견준다. 마감이 가까울수록 덜 받아서 마감 뒤에 오래 끌지 않는다
  packed() { return this.parties.filter(p => p.state === 'queue').length >= Math.max(2, Math.ceil(this.tables.length * .4)) || this.swamped() }
  swamped() { return this.tickets.filter(t => t.state === 'wait').length + this.parties.reduce((a, p) => a + (['queue', 'walk', 'order'].includes(p.state) ? p.n : 0), 0) > ableOf(this.s) * Math.min(1.5, (DAY_T + LAST - this.t) / 70) + 1 }
  callable() { let n = this.tables.filter(t => !t.party && !t.dirty).length; return this.parties.filter(p => p.held && p.state === 'queue' && n-- > 0 && p.slot != null && p.guests.every(g => Math.hypot(g.x - this.L.qx, g.z - this.L.D) < 4)) }
  seat(p, self) { // 자리로 걸어간다. self: 빈자리가 있어 스스로 들어왔다
    const L = this.L, t = this.tables.find(t => !t.party && !t.dirty); if (!t || p.state !== 'queue') return false;
    t.party = p; p.table = t; p.state = 'walk'; p.busy = false; p.pat = Math.min(1, p.pat + .35); this.emit(self ? 'hello' : 'seat', { x: L.door, z: L.D - .9, p });
    p.guests.forEach((g, i) => { const sx = t.x + (i ? .95 : -.95); g.path = [...route(L, [g.x, g.z], [sx, t.z + .8]), [sx, t.z, 1]] }); return true;
  }
  spot(p, k) { const L = this.L; p.guests.forEach((g, i) => { g.path = route(L, [g.x, g.z], [L.qx + k * 1.15 + rnd(-.08, .08), L.D + .6 + i * .58]) }) }
  stepParties(dt) {
    const L = this.L, s = this.s, slow0 = this.area.pat * (beat(s, 1) ? 1.08 : 1) * this.song * (this.cat && !this.cat.out ? 1.25 : 1) * (this.dark ? .75 : 1) * (this.leak ? .85 : 1) * (1 + cozy(s) * .1) * (1.1 - .035 * s.rating) * (this.s.day === 1 ? 1.25 : 1) / (1 + .35 * this.parties.filter(p => p.state === 'rude').length + (this.mess ? .2 : 0)); let k = 0; // 진상과 쓰레기는 다른 손님까지 지치게 한다
    const none = this.closed && noOne(s.staff).some(k => k === 'cook' || k === 'hall'); // 요리나 서빙을 맡은 사람이 없으면 마감 뒤에 하염없이 기다리지 않는다
    for (const p of this.parties) {
      const slow = slow0 / (p.kind ? KIND[p.kind].p : 1); p.t += dt; if (none && !p.busy && ['queue', 'order', 'wait'].includes(p.state)) p.pat -= dt / 90; for (const g of p.guests) this.walk(g, (p.state === 'dash' ? 1.15 : p.kind === 'hurry' ? 2.2 : p.kind === 'slow' ? 1.6 : 2.1) * (p.mad ? 1.25 : 1) * g.sp, dt);
      if (p.state === 'queue') {
        if (p.slot !== k) { p.slot = k; this.spot(p, k) } k++; if (p.held) p.pat -= dt / 150 / slow * (p.busy ? .3 : 1); else if (p.guests.every(g => Math.hypot(g.x - L.qx, g.z - L.D) < 3.2)) { const free = this.tables.filter(t => !t.party && !t.dirty).length; if (free <= this.parties.filter(q => q.held && q.state === 'queue').length || !this.seat(p, 1)) p.held = true } // 빈자리가 있으면 바로 들어가고, 꽉 찼으면 불러 줄 때까지 기다린다
      } else if (p.state === 'come') { if (p.eta) { if (this.t >= p.eta) { const g = p.guests[0]; p.eta = 0; g.x = p.from; g.z = L.F + 1.5; g.path = route(L, [g.x, g.z], [p.table.x, p.table.z]) } } else if (!p.guests[0].path.length) p.state = 'wait' }
      else if (p.state === 'walk') { if (p.guests.every(g => !g.path.length)) { p.guests.forEach(g => g.sit = true); p.t = 0; if (p.kind === 'rude') { p.state = 'rude'; p.rt = RUDE_T; this.emit('rude', { x: p.table.x, z: p.table.z }) } else p.state = 'order' } }
      else if (p.state === 'rude') { if (!p.busy) p.rt -= dt; if (p.rt <= 0) { this.led.rude += p.n; this.review(p, 1, '여기 서비스가 왜 이래요!'); if (!this.mess) { this.mess = true; this.emit('spill', { x: this.bin.x, z: this.bin.z, by: 1 }) } this.leave(p, true) } } // 그냥 두면 쓰레기통을 차고 나간다
      else if (p.state === 'order') p.pat -= dt / 150 / slow * (p.busy ? .3 : 1);
      else if (p.state === 'wait') p.pat -= dt / 240 / slow * (p.got ? .55 : this.tickets.some(k => k.party === p && k.state === 'wait' && !k.claimed) ? 1 : .75); // 내 음식을 만들기 시작하면 덜 지친다
      else if (p.state === 'eat') { p.eat -= dt; if (p.eat <= 0) {
        if (p.kind === 'sleepy' && !p.act) { p.act = 1; p.state = 'sleep'; p.nap = 38; this.emit('sleep', { x: p.table.x, z: p.table.z }) }
        else if (p.kind === 'love' && !p.act) { p.act = 1; p.eat = 4.5; this.emit('propose', { x: p.guests[0].x, z: p.guests[0].z }) }
        else if (p.kind === 'birth' && !p.act) { p.act = 1; p.eat = 4.5; for (const q of this.parties) if (['queue', 'order', 'wait'].includes(q.state)) q.pat = Math.min(1, q.pat + .12); this.emit('birth', { x: p.guests[0].x, z: p.guests[0].z, p }) }
        else if (p.kind === 'celeb' && !p.act) { p.act = 1; p.eat = 3.5; this.led.buzz += 2; for (const q of this.parties) if (['queue', 'order', 'wait'].includes(q.state)) q.pat = Math.min(1, q.pat + .3); this.emit('celeb', { x: p.guests[0].x, z: p.guests[0].z, p }) }
        else if (p.kind === 'dash') { p.state = 'dash'; p.t = 0; p.guests.forEach((g, i) => { const up = [g.x, p.table.z + .8]; g.sit = false; g.path = [[...up, 1], ...route(L, up, [L.door - 1.3 - i * .7, L.D + .9])] }); this.emit('dash', { x: p.table.x, z: p.table.z }) }
        else this.pay(p) } }
      else if (p.state === 'sleep') { if ((p.nap -= dt) <= 0) { p.state = 'eat'; p.eat = .1 } }
      else if (p.state === 'dash') { if (p.hold) p.t = 0; else if (p.guests.every(g => !g.path.length) && p.t > 3) { this.led.run = (this.led.run || 0) + p.guests.reduce((a, g) => a + price(s, g.dish), 0); p.table.dirty = p.n; this.tickets = this.tickets.filter(k => k.party !== p); this.emit('dashed', { x: p.guests[0].x, z: p.guests[0].z }); this.leave(p, true) } else if (p.guests.some(g => g.path.length)) p.t = 0 }
      else if (p.state === 'leave') { for (const g of p.guests) if (g.x < -4.3 || g.x > L.W + 3.3) { g.off = true; g.path = [] } if (p.guests.every(g => !g.path.length)) p.gone = true }
      if (p.pat <= 0 && (p.state === 'queue' || p.state === 'order' || p.state === 'wait')) { this.angry(p) }
    }
    this.parties = this.parties.filter(p => !p.gone);
  }
  /* 걷기: 속도를 서서히 바꾸고, 모퉁이는 둥글게 돌고, 앞사람은 옆으로 비켜 간다 */
  // 주방 안에서 옆으로 갈 때는 일하는 사람 뒤의 통로로 다닌다. 오른쪽으로 가는 길과 왼쪽으로 가는 길이 달라서 마주쳐도 부딪히지 않는다
  lane(a, to) {
    const dx = to[0] - a.x, d = Math.sign(dx); if (a.z > KZ - .4 || to[1] > KZ - .4 || Math.abs(dx) < 1.2) return route(this.L, [a.x, a.z], to);
    const z = d > 0 ? 1.55 : 2.1, m = Math.min(.45, Math.abs(dx) / 3); return [[a.x + d * m, z, 0, 1], [to[0] - d * m, z, 0, 1], to];
  }
  walk(o, v, dt) {
    if (!o.path.length) { o.vx *= Math.max(0, 1 - dt * 12); o.vz *= Math.max(0, 1 - dt * 12); o.moving = false; o.stk = 0; return }
    const N = this.L.nav, raw = o.path[0][2]; if (raw) { const [x, z] = o.path[0], d = Math.hypot(x - o.x, z - o.z), m = Math.min(1, v * .75 * dt / (d || 1)); o.dir = Math.atan2(x - o.x, z - o.z); o.x += (x - o.x) * m; o.z += (z - o.z) * m; o.moving = true; o.v = v * .75; if (d < .03 || m >= 1) { o.path.shift(); o.vx = o.vz = 0; o.in = !o.path.length } return } // 의자에 앉고 일어서기
    o.look2 = (o.look2 || 0) - dt; if (o.look2 <= 0) { o.look2 = .12; while (o.path.length > 1 && !o.path[1][2] && !o.path[0][3] && N.see([o.x, o.z], o.path[1])) o.path.shift() }
    const end = o.path.length === 1 || o.path[1][2], [tx, tz] = o.path[0], dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz) || 1e-6; if (o.tg !== o.path[0] || d < o.near - .03) { o.tg = o.path[0]; o.near = d; o.stk = 0 } else o.stk = (o.stk || 0) + dt; // 가까워지지 못한 시간
    if (d < (end ? .07 : .2) || end && d < .5 && o.stk > .5) { o.path.shift(); o.stk = 0; if (!o.path.length) o.moving = false; return }
    let ux = dx / d, uz = dz / d, sp = v * (end ? clamp(d / .55, .3, 1) : 1), sx = 0, sz = 0; o.ghost = Math.max(0, (o.ghost || 0) - dt);
    if (!o.ghost) for (const q of this.crowd) { if (q === o || q.ghost) continue; const rx = q.x - o.x, rz = q.z - o.z, a = rx * ux + rz * uz; if (a < 0 || a > 1.15) continue; const l = rx * -uz + rz * ux; if (Math.abs(l) > .5) continue; const same = q.moving && q.vx * ux + q.vz * uz > .4; if (same) { if (a < .7) sp *= .55; continue } const k = (1 - a / 1.15) * 1.7 * (l > .04 ? -1 : l < -.04 ? 1 : -1); sx += -uz * k; sz += ux * k }
    ux += sx; uz += sz; const m = Math.hypot(ux, uz) || 1, k = Math.min(1, dt * (o.boss ? 16 : 9)); o.vx += (ux / m * sp - o.vx) * k; o.vz += (uz / m * sp - o.vz) * k; o.x += o.vx * dt; o.z += o.vz * dt; N.out(o);
    o.v = Math.hypot(o.vx, o.vz); o.moving = true; if (o.v > .12) o.dir = Math.atan2(o.vx, o.vz); else if (!Number.isFinite(o.dir)) o.dir = o.path.length ? Math.atan2(o.path[0][0] - o.x, o.path[0][1] - o.z) : 0;
    // 오래 못 나아가면 길을 다시 찾고, 그래도 막히면 잠깐 스쳐 지나간다
    if (o.stk > .4) { o.stk = 0; o.tg = null; o.ghost = .9; this.squeeze = (this.squeeze || 0) + 1; const tail = o.path[o.path.length - 1][2] ? o.path.slice(-1) : [], g = tail.length ? o.path[o.path.length - 2] : o.path[o.path.length - 1]; o.path = [...N.path([o.x, o.z], g), ...tail] }
  }
  apart() { // 사람끼리 겹치면 서로 밀어낸다. 일하는 사람은 버티고 지나가는 사람이 비킨다
    const C = this.crowd, N = this.L.nav, w = o => o.job && !o.path.length ? .08 : 1; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i], b = C[j]; if (a.sit || b.sit || a.ghost || b.ghost || a.path[0] && a.path[0][2] || b.path[0] && b.path[0][2]) continue; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= BODY * 2) continue; if (d < 1e-3) { dx = .01; dz = .01; d = .014 } const A = w(a), B = w(b), p = (BODY * 2 - d) * .6 / (A + B) / d; a.x -= dx * p * A; a.z -= dz * p * A; b.x += dx * p * B; b.z += dz * p * B; N.out(a); N.out(b) }
  }
  leave(p, mad) {
    const L = this.L, out = Math.random() < .5 ? -6 : L.W + 5; p.mad = mad; const was = p.state; p.state = 'leave';
    p.guests.forEach((g, i) => { g.sit = false; const e = [out, L.F + 1.5 + i * .6], up = [g.x, p.table ? p.table.z + .8 : 0]; g.path = p.table && !p.togo && was !== 'queue' && was !== 'walk' && was !== 'dash' ? [[...up, 1], ...route(L, up, e)] : route(L, [g.x, g.z], e) });
    if (p.table && p.table.party === p) p.table.party = null;
  }
  /* 대결 점수: 별점을 더해 오늘 받을 수 있는 손님 수로 나눈다. 작은 가게도 큰 가게도 똑같이 겨룬다 */
  point(p, stars) {
    const q = this.duel; for (const g of p.guests) { const uses = DISH[g.dish].steps.some(x => x.to === q.k), k = q.k; let m = 1;
      if ((k === 'pot' || k === 'grill') && uses) m = 1.5; if (k === 'fast') m = p.pat > .6 ? 1.5 : .75; if (k === 'gourmet' && p.kind === 'gourmet' && stars > 3) m = 1.5; if (k === 'five' || k === 'all') m = stars === 5 ? 1.5 : k === 'five' && stars < 3 ? .5 : 1; if (k === 'kinds') q.new[g.dish] = 1; q.raw += stars / 5 * m }
  }
  me() { const q = this.duel, l = this.led; return Math.max(0, Math.round(q.raw / q.cap * 100 + (q.k === 'kinds' ? Object.keys(q.new).length * 3 : 0) - (q.k === 'clean' || q.k === 'all' ? 3 * (l.burn + l.lost) * Math.min(1, 10 / q.cap) : 0))) }
  foe() { const q = this.duel, u = clamp((this.t - 25) / (DAY_T - 25), 0, 1); return this.over ? q.R : Math.round(q.R * clamp(u + Math.sin(u * 19 + q.i) * .03 * (u < 1), 0, 1)) }
  review(p, stars, txt) { const s = this.s, w = (p.vip ? .3 : p.kind === 'gourmet' ? .12 : .06) * (stars > s.rating ? .7 : 1.2); s.rating = clamp(s.rating + (stars - s.rating) * w, 1, 5); this.led.stars[stars - 1]++; this.led.rev.push([stars, txt, p.vip ? 1 : 0]); this.emit('review', { x: p.guests[0].x, z: p.guests[0].z, p, stars, vip: p.vip }) }
  angry(p) {
    const q = p.state === 'queue'; this.led.lost += p.n; if (p.got && p.table) { p.table.dirty = p.got }
    this.tickets = this.tickets.filter(k => { if (k.party !== p || k.state === 'done') return k.party !== p; if (k.state === 'wait') return false; k.orphan = true; k.party = null; k.ot = 0; return true });
    this.review(p, q ? 2 : 1, q ? pick(['줄이 너무 길어서 그냥 갔어요', '밖에서 기다리다 지쳤어요']) : p.state === 'order' ? pick(['주문도 안 받아 줘요!', '앉아 있는데 아무도 안 와요']) : pick(['음식이 너무 안 나와요!', '배고파서 그냥 나왔어요'])); this.leave(p, true);
  }
  pay(p) {
    const s = this.s, l = this.led, taste = p.taste / p.n, wait = clamp(p.pat * 1.08, 0, 1), dirt = this.tables.filter(t => t.dirty).length / this.tables.length + (this.mess ? .4 : 0);
    const stars = clamp(Math.round(.65 + 4.4 * (p.kind === 'gourmet' ? .8 * taste + .2 * wait : .5 * taste + .5 * wait) - dirt * .7 + rnd(-.35, .35)), 1, 5), sum = p.guests.reduce((a, g) => a + Math.round(price(s, g.dish) * (1 + spRate(s, g.dish) + (p.togo ? .2 : 0)) / 100) * 100, 0); if (p.togo) l.togo = (l.togo || 0) + sum;
    const tip = Math.round(sum * (stars < 4 ? 0 : (stars === 5 ? .2 : .1) + this.area.tip + (beat(s, 6) ? .05 : 0) + charmTip(s) + beaFx(s.bty || 0)[1] + (EVENT[s.ev].tip || 0) + p.tipx + (p.reg ? .04 * (s.reg[p.reg] || 0) : 0) + (p.kind === 'hurry' ? .2 : p.kind === 'gourmet' ? .25 : p.kind === 'rich' ? .5 : p.kind === 'love' ? .8 : p.kind === 'birth' ? .6 : p.kind === 'celeb' ? .5 : 0)) * (s.ev === 'fest' ? 2 : 1) / 100) * 100; for (const g of p.guests) { const v = Math.round(price(s, g.dish) * (1 + spRate(s, g.dish) + (p.togo ? .2 : 0)) / 100) * 100; l.sold[g.dish] = (l.sold[g.dish] || 0) + 1; l.sm[g.dish] = (l.sm[g.dish] || 0) + v } if (p.kind === 'tourist' && stars > 3) l.buzz++; if (p.kind === 'group') this.gn++; if (p.reg && stars > 3 && (s.reg[p.reg] || 0) < HEART) { const h = s.reg[p.reg] = (s.reg[p.reg] || 0) + 1; if (h === HEART) l.gift += GIFT; this.emit('heart', { x: p.table.x, z: p.table.z, reg: p.reg, h }) } l.sales += sum; l.tips += tip; l.served += p.n;
    const d = DISH[pick(p.guests).dish].n, txt = stars === 5 ? pick([`${d} 정말 맛있어요!`, '빠르고 맛있고 최고예요', '또 올게요!']) : stars === 4 ? pick([`${d} 맛있게 먹었어요`, '친절하고 좋았어요']) : wait < .58 ? pick(taste > .6 ? ['맛은 있는데 오래 걸려요', '맛있는데 기다리다 지쳤어요'] : ['기다리다 배고파 혼났어요', '음식이 너무 늦게 나왔어요']) : dirt > .3 ? this.mess ? '바닥에 쓰레기가 굴러다녀요' : '옆 테이블이 지저분해요' : taste < .7 ? pick([`${d} 맛이 조금 아쉬워요`, '맛이 평범했어요']) : pick(['무난하게 잘 먹었어요', '나쁘지 않았어요']);
    this.emit('pay', { x: p.table.x, z: p.table.z, sum: sum + tip, tip }); if (this.duel) this.point(p, stars); this.review(p, stars, txt); p.table.dirty = p.n; this.tickets = this.tickets.filter(k => k.party !== p); this.leave(p, false);
  }

  /* 불 위 음식 */
  stepStoves(dt) {
    const s = this.s; for (const v of this.stoves) { const k = v.item; if (!k) continue; const d = DISH[k.dish], T = k.T = d.steps[k.ph].heat * HK * Math.pow(.92, s.up.fire) * (beat(s, 0) ? .92 : 1), end = k.ph >= d.last; k.heat += dt;
      if (k.state === 'cook' && k.heat >= T) { k.state = end ? 'ready' : 'next'; k.over = 0; if (end) this.emit('ding', { x: v.x, z: 0 }) }
      else if (k.state === 'ready' || k.state === 'next') { const nx = d.steps[k.ph + 1]; if (k.state === 'next' && nx.to !== v.kind && !k.claimed && !this.stoves.some(q => q.kind === nx.to && !q.item && !q.held)) continue; // 옮길 자리가 없으면 불을 줄여 둔다
        k.over += dt * (end ? 1 : .55); if (k.over >= this.burnT()) { k.state = 'burnt'; this.led.burn++; this.led.waste += d.cost; this.emit('burn', { x: v.x, z: 0, cost: d.cost }) } }
      k.prog = k.state === 'cook' ? k.heat / T : 1; k.danger = k.state === 'ready' || k.state === 'next' ? k.over / this.burnT() : 0 }
  }
  burnT() { return (26 + this.s.up.timer * 4) * (beat(this.s, 4) ? 1.2 : 1) }
  stepOrphans(dt) { // 주인 떠난 음식은 같은 주문에 돌려 쓰고, 안 되면 버린다. 이미 나르는 중이면 버려질 음식이라 돌려 쓰지 않는다
    for (const o of this.tickets) { if (!o.orphan || o.held || o.state === 'carry') continue; const w = this.tickets.find(k => k.state === 'wait' && k.dish === o.dish && !k.claimed && !k.tg === !o.tg);
      if (w && o.state !== 'burnt') { o.party = w.party; o.guest = w.guest; o.orphan = false; w.dead = true; continue }
      if (o.state === 'counter' && !o.held) { o.ot += dt; if (o.ot > 22) { o.dead = true; if (!o.tg) this.dirty++; this.led.waste += DISH[o.dish].cost; this.emit('trash', { x: this.slotX(o.slot), z: KZ }) } } }
    for (const o of this.tickets) if (o.state === 'counter' && !o.tg) o.cold = (o.cold || 0) + dt;
    this.tickets = this.tickets.filter(k => !k.dead);
  }
  slotX(i) { return this.L.counter[i % this.L.counter.length] }
  freeSlot(x) { const u = new Set(this.tickets.filter(k => k.state === 'counter').map(k => k.slot)); let b = 0, bd = 99; this.L.counter.forEach((c, i) => { const d = Math.abs(c - x) + (u.has(i) ? 50 : 0); if (d < bd) { bd = d; b = i } }); return b }

  /* 할 일 목록 */
  listTasks() {
    const o = [], add = (type, ref, x, z, pri, extra) => o.push({ key: type + ':' + (ref.id ?? ref.i ?? ref.x), type, ref, x, z, pri, ...extra }), full = this.parties.some(p => p.held && p.state === 'queue');
    for (const p of this.callable()) add('seat', p, this.L.door, this.L.D - .9, 74 + (1 - p.pat) * 30);
    for (const p of this.parties) if (p.state === 'order') add('order', p, p.table.x, p.table.z, 72 + (1 - p.pat) * 30, { party: p });
    for (const v of this.stoves) if (v.item) { { const k = v.item, d = DISH[k.dish], n = d.steps[k.ph + 1]; if (k.state === 'burnt') add('burnt', v, v.x, 0, 56); else if (k.ph < d.last) { if (k.state === 'next' || k.T - k.heat < 3.4 + n.items.length * 3 + n.cut * 3.2) add('add', k, v.x, 0, 92 + (k.danger || 0) * 60, { v, party: k.party, no: n.to !== v.kind && !this.stoves.some(q => q.kind === n.to && !q.item && !q.held) ? 'stove' : null }) } else if (k.state === 'ready' || k.prog > .8) add('take', v, v.x, 0, 100 + (v.item.danger || 0) * 60, { early: v.item.state !== 'ready' }) } }
    const by = new Map(); for (const k of this.tickets) if (k.state === 'counter' && !k.held && k.party) { if (!by.has(k.party)) by.set(k.party, []); by.get(k.party).push(k) }
    for (const [p, ks] of by) if (p.state !== 'come') add('serve', p, this.slotX(ks[0].slot), KZ, 82 + (1 - p.pat) * 25, { party: p });
    for (const k of this.tickets) if (k.state === 'wait' && k.claimed) { if (!this.begun('cook:' + k.id)) add('cook', k, this.L.boards[0], 0, 60, { party: k.party, no: null }) } else if (k.state === 'wait') { const st = firstSt(k.dish), v = !st || this.stoves.find(v => v.kind === st && !v.item && !v.held); add('cook', k, this.L.boards[0], 0, 60 + (1 - k.party.pat) * 28, { party: k.party, no: !v ? 'stove' : !this.plateOk(k) ? 'plate' : null }) }
    for (const t of this.tables) if (t.dirty && !t.party) add('clear', t, t.x, t.z, 44 + (full ? 38 : 0));
    for (const p of this.parties) if (p.state === 'rude') add('persuade', p, p.table.x, p.table.z, 76 + (1 - p.rt / RUDE_T) * 26);
    for (const a of this.actors) if (a.brk) add('scold', a, a.x, a.z, 40); // 사장만 할 수 있다
    for (const p of this.parties) if (p.state === 'sleep') add('wake', p, p.table.x, p.table.z, 50 + (full ? 30 : 0)); else if (p.state === 'dash') add('chase', p, p.guests[0].x, p.guests[0].z, 40);
    if (this.cat && !this.cat.out && !this.cat.pet) add('pet', this.cat, this.cat.x, this.cat.z, 10);
    if (this.dark) add('fuse', { id: 0 }, this.L.shelf[0], this.L.shelf[1], 96);
    if (this.leak) add('mop', this.leak, this.leak.x, this.leak.z, 74);
    if (this.mess) add('sweep', this.bin, this.bin.x, this.bin.z, 58);
    if (this.dirty > 0 || this.wet > (this.s.up.washer && this.clean > 1 ? 1 : 0)) this.sinks.forEach((k, i) => (!i || this.dirty > i * 4 || this.owner('wash:' + k.x)) && add('wash', k, k.x, 0, 26 + (this.dirty + this.wet) * 3 + (this.clean < 2 ? 60 : 0)));
    return o;
  }
  owner(key) { return this.actors.find(a => a.job && a.job.key === key) }
  begun(key) { const o = this.actors.find(a => a.job && a.job.key === key && !a.job.race); return !o || o.job.i > 0 || o.job.prog > 0 } // 맡기만 하고 아직 도착하지 않았으면 false
  can(task) { return !this.owner(task.key) && !task.no }

  /* 일하는 순서: 어디로 가서(at) 얼마나(dur) 하고 무엇이 바뀌나(fn) */
  mkJob(a, k) {
    const D = this, s = this.s, L = this.L, near = (x, z) => [x + rnd(-.3, .3), z + (a.z < z ? -.84 : .84)], cnt = x => [x, a.z <= KZ ? KZ - .76 : KZ + .76], r = k.ref;
    const job = { key: k.key, type: k.type, i: 0, prog: 0, valid: () => true, release() {} }, tb = t => ({ at: () => t.togo ? [t.x + .8, t.z] : near(t.x, t.z), face: [t.x, t.z] }), st = x => ({ at: () => [Math.max(-.2, x - .5), .8], face: [x, 0] }), cold = shelf => { const o = { face: [0, 0], at: () => { const l = [...L.cold.map(x => [[x, .8], [x, 0]])]; if (shelf) l[L.cold[0] ? l.length : 0] = [[L.shelf[0] + .42, L.shelf[1]], L.shelf]; const c = ([p]) => Math.abs(p[0] - a.x) + 5 * D.actors.filter(o => o !== a && o.job && (o.spot && Math.hypot(o.spot[0] - p[0], o.spot[1] - p[1]) < .44 || o.wt && o.job.to && Math.hypot(o.job.to[0] - p[0], o.job.to[1] - p[1]) < .44)).length; l.sort((p, q) => c(p) - c(q)); o.face = l[0][1]; return l[0][0] } }; return o }, tap = (() => { const o = { face: [L.sinks[0], 0], at: () => { const c = x => Math.abs(x - a.x) + 5 * D.actors.filter(q => q !== a && q.job && q.spot && Math.hypot(q.spot[0] - x - .28, q.spot[1] - .8) < .44).length, x = L.sinks.slice().sort((p, q) => c(p) - c(q))[0]; o.face = [x, 0]; return [x + .28, .8] } }; return o })(); // 조리대 일은 왼쪽으로 비켜 서서 한다. 물만 쓰는 사람은 싱크대 오른쪽에 선다
    if (k.type === 'seat') { // 문 앞에 간 김에 빈자리만큼 이어서 부른다
      let p = r; const call = () => ({ at: () => [L.door, L.D - .95], face: [L.door, L.D + 1], dur: .8, start: () => p.busy = true, fn: () => { D.seat(p); const n = D.callable().find(q => !D.owner('seat:' + q.id)); if (n) { p = n; job.key = 'seat:' + n.id; job.steps.push(call()) } } });
      job.valid = () => p.state === 'queue' && D.tables.some(t => !t.party && !t.dirty); job.release = () => p.busy = false; job.steps = [call()] }
    if (k.type === 'order') { job.valid = () => r.state === 'order'; job.steps = [{ ...tb(r.table), dur: 1.5, start: () => r.busy = true, fn: () => D.takeOrder(r) }]; job.release = () => r.busy = false }
    if (k.type === 'calm') { job.valid = () => job.i > 0 || (['queue', 'order', 'wait'].includes(r.state) && !r.calm); const at = r.table ? tb(r.table) : { at: () => [L.door, L.D - .95], face: [L.door, L.D + 1] }; job.steps = [{ ...at, dur: 1.2, fn: () => { r.calm = true; r.pat = Math.min(1, r.pat + .35 + .08 * s.perk.talk); D.emit('calm', { x: r.guests[0].x, z: r.guests[0].z }) } }] }
    if (k.type === 'scold') { job.valid = () => !!r.brk; job.steps = [{ at: () => [L.door, L.D - .95], face: [r.x, r.z], dur: .8, fn: () => { const smoke = r.brk.smoke; r.brk = null; r.path = []; r.think = 0; if (!smoke) r.awe = 45; D.emit('scold', { x: r.x, z: r.z, smoke, id: r.id, by: a.boss ? null : a.id }) } }] }
    if (k.type === 'persuade') { job.ref = r; job.valid = () => r.state === 'rude'; job.release = () => r.busy = false; job.steps = [{ ...tb(r.table), dur: 6.5 / (a.p.trait === 'strong' ? 2 : 1) / (a.boss ? 1 + .4 * s.perk.talk : 1), start: () => r.busy = true, fn: () => { D.led.rude += r.n; D.leave(r, false); D.emit('persuaded', { x: r.guests[0].x, z: r.guests[0].z }) } }] }
    if (k.type === 'wake') { job.valid = () => r.state === 'sleep'; job.steps = [{ ...tb(r.table), dur: 2.6, act: 'wave', fn: () => { r.state = 'eat'; r.eat = .1; r.tipx = .08; D.emit('woke', { x: r.guests[0].x, z: r.guests[0].z }) } }] }
    if (k.type === 'chase') { job.valid = () => r.state === 'dash'; job.release = () => r.hold = 0; job.steps = [{ at: () => [L.door, L.D - .95], face: [L.door - 1.3, L.D + .9], dur: .9, act: 'wave', start: () => r.hold = 1, fn: () => { D.emit('caught', { x: r.guests[0].x, z: r.guests[0].z }); D.pay(r) } }] }
    if (k.type === 'pet') { job.valid = () => D.cat === r && !r.out && !r.pet; r.held = 1; r.path = []; job.release = () => r.held = 0; job.steps = [{ at: () => near(r.x, r.z), face: [r.x, r.z], dur: 2, act: 'wipe', fn: () => { r.held = 0; r.pet = r.t + 5; for (const p of D.parties) if (['queue', 'order', 'wait'].includes(p.state)) p.pat = Math.min(1, p.pat + .15); D.emit('petted', { x: r.x, z: r.z }) } }] }
    if (k.type === 'fuse') { job.valid = () => D.dark; job.steps = [{ at: () => [L.shelf[0] + .42, L.shelf[1]], face: L.shelf, dur: 5, act: 'fetch', fn: () => { D.dark = false; D.emit('light', { x: a.x, z: a.z }) } }] }
    if (k.type === 'mop') { job.valid = () => D.leak === r; job.steps = [{ at: () => near(r.x, r.z), face: [r.x, r.z], dur: 3.6, act: 'sweep', fn: () => { D.leak = null; D.emit('wipe', { x: r.x, z: r.z }) } }] }
    if (k.type === 'sweep') { job.valid = () => D.mess; job.steps = [{ at: () => [r.x - .62, r.z + .1], face: [r.x, r.z], dur: 4, fn: () => { D.mess = false; D.emit('wipe', { x: r.x, z: r.z }) } }] }
    /* 요리: 재료를 가지러 가서, 손질하고, 불에 올린다. 익는 동안 다음 재료를 챙겨 온다 */
    const got = [], hand = (x, id) => { if (x) a.carry2 = id; else a.carry = id }, bench = () => L.boards.slice().sort((p, q) => this.actors.filter(o => o !== a && o.job && o.job.bx === p).length - this.actors.filter(o => o !== a && o.job && o.job.bx === q).length || Math.abs(p - a.x) - Math.abs(q - a.x))[0];
    const fetch = (p, x, first) => { // p 단계의 재료 꺼내기와 손질. x: 다른 손에 음식을 들고 있나
      const o = [], where = i => i === 'water' ? 0 : SHELF.has(i) ? 1 : 2, now = []; for (const w of [2, 1, 0]) { const l = p.items.filter(i => where(i) === w); if (!l.length) continue; const n = w ? l.length > 1 ? '재료 꺼내기' : ING[l[0]] + ' 꺼내기' : '물 받기';
        o.push({ ...(w ? 0 : tap), n, act: w ? 'fetch' : 'water', dur: w ? .8 + .5 * (l.length - 1) : 1.3, fn: () => { now.push(...l); hand(x, 'box:' + [...new Set([...got, ...now])].join()) } }); if (w) { const c = cold(w === 1), q = o[o.length - 1]; q.at = () => { const p = c.at(); q.face = c.face; return p }; q.face = c.face } }
      if (p.cut) { let bx; o.push({ at: () => [(job.bx = bx = bench()) - .5, .8], face: 'b', n: CUT_N[p.items[0]] || '썰기', cut: 1, act: /flour|rice|milk/.test(p.items[0]) ? 'knead' : 'chop', dur: p.cut * 1.7, start: () => { hand(x, null); a.cut = { x: bx, id: 'raw:' + p.items.join() } }, fn: () => { a.cut = null; got.push(...p.items); hand(x, 'raw:' + got.join()) } }) } else got.push(...p.items);
      if (first && o.length) { const f = o[0].fn; o[0].fn = () => { first(); f() } } return o };
    // 넣고 나서 잠깐 저어 준다. 이때는 음식이 이미 불 위에 있어서 그만둬도 잃는 것이 없다
    const stir = v => v.kind === 'pot' || v.kind === 'grill' ? [{ ...st(v.x), dur: 1.3, n: v.kind === 'pot' ? '국자로 젓기' : '뒤적이기', act: 'stir', x: v.x, fn() {} }] : [];
    // 접시대에서 접시를 꺼내야 음식을 담을 수 있다. 앞자리가 둘이라 덜 붐빈다. 포장 음식은 접시를 안 쓴다
    const rackAt = () => [Math.max(-.2, L.rack - .5), L.rack].map(x => [x, .8]).sort((p, q) => { const c = p => Math.abs(p[0] - a.x) + 5 * D.actors.filter(o => o !== a && o.job && o.spot && Math.hypot(o.spot[0] - p[0], o.spot[1] - p[1]) < .44).length; return c(p) - c(q) })[0], dish = it => it.tg ? [] : [{ at: rackAt, face: [L.rack, 0], n: '접시 꺼내기', act: 'fetch', dur: .2, fn: () => D.grab(it) }];
    const table = (it, x) => ({ at: () => cnt(L.counter[it.slot = D.freeSlot(x())]), face: 'c', n: it.tg ? '포장하기' : '그릇에 담기', act: 'plate', dur: 1, fn: () => { it.state = 'counter'; a.carry = a.carry2 = null; it.slot = D.freeSlot(D.slotX(it.slot)); D.emit('ready', {}) } });
    if (k.type === 'cook') {
      const d = DISH[r.dish], kind = firstSt(r.dish), v = kind && this.stoves.find(v => v.kind === kind && !v.item && !v.held); r.claimed = true; if (v) v.held = true; this.hold(r); let done = false; job.steps = []; r.added = [];
      const pay = () => { if (!r.paid) { const v = Math.round(costOf(s, r.dish) * (a.p.trait === 'frugal' ? .85 : a.p.trait === 'eater' ? 1.12 : 1) * (EVENT[s.ev].ing || 1) / 100) * 100; D.led.ing += v; D.led.im[r.dish] = (D.led.im[r.dish] || 0) + v } r.paid = 1; r.state = 'prep'; r.skill = a.p.cook + (a.p.trait === 'chef' ? 3 : 0); r.lag = Math.random(); r.by = a.id; done = true };
      for (let i = 0; i < d.steps.length; i++) { const p = d.steps[i]; job.steps.push(...fetch(p, 0, i ? null : pay)); if (!p.to) continue;
        job.steps.push({ ...st(v.x), dur: .6, n: '불에 올리기', act: 'put', x: v.x, fn: () => { r.ph = i; r.state = 'cook'; r.claimed = false; r.heat = 0; r.prog = 0; r.added = got.slice(); v.item = r; v.held = false; a.carry = null; D.emit('sizzle', { x: v.x }) } }, ...stir(v)); break }
      if (!v) job.steps.push(...dish(r), { ...table(r, () => a.x), fn: () => { r.done = 1; r.state = 'counter'; r.slot = D.freeSlot(D.slotX(r.slot)); a.carry = null; D.emit('ready', {}) } });
      job.valid = () => done || (r.state === 'wait' && !r.dead && D.tickets.includes(r)); job.release = () => { if (!done) { r.claimed = false; if (v) v.held = false; D.free(r) } }; job.left = () => { if (done && r.state === 'prep') { if (v) v.held = false; D.redo(r) } };
    }
    if (k.type === 'add') { // 익는 중인 요리에 다음 재료를 넣거나, 뒤집거나, 다른 조리대로 옮긴다
      const v = this.stoves.find(v => v.item === r), p = DISH[r.dish].steps[r.ph + 1], ph = r.ph + 1; if (!v || !p) { job.valid = () => false; job.steps = []; return job } let mv = false; const w = p.to === v.kind ? v : this.stoves.find(q => q.kind === p.to && !q.item && !q.held); if (w && w !== v) w.held = true; r.claimed = true;
      const put = () => { put1 = true; r.ph = ph; r.state = 'cook'; r.heat = 0; r.prog = 0; r.over = 0; r.danger = 0; r.claimed = false; r.added = [...r.added, ...got]; r.by = a.id; r.skill = r.skill * .6 + (a.p.cook + (a.p.trait === 'chef' ? 3 : 0)) * .4; w.item = r; w.held = false; a.carry = a.carry2 = null; D.emit('sizzle', { x: w.x }) }, ripe = () => r.state === 'next', n = p.flip ? '뒤집기' : '재료 넣기'; let put1 = false;
      job.steps = [...fetch(p, 1)]; if (w === v) job.steps.push({ ...st(v.x), dur: p.flip ? 1.3 : .8, n, act: p.flip ? 'flip' : 'put', x: v.x, wait: ripe, fn: put }); else if (w) job.steps.push({ ...st(v.x), dur: .5, n: '옮겨 담기', act: 'flip', x: v.x, wait: ripe, fn: () => { mv = true; v.item = null; r.state = 'prep'; a.carry = 'in:' + r.added.join() } }, { ...st(w.x), dur: .7, n, act: 'put', x: w.x, fn: put });
      if (w) job.steps.push(...stir(w)); job.valid = () => put1 || mv || (!!w && v.item === r && r.state !== 'burnt'); job.release = () => { if (put1) return; r.claimed = false; if (w && w !== v) w.held = false }; job.left = () => { if (mv && !put1) D.redo(r) };
    }
    if (k.type === 'take') { const it = r.item, d = DISH[it.dish]; let up = false; job.left = () => { if (up && it.state === 'plate') D.toCounter(it, a.x) }; job.valid = () => up || (r.item === it && it.state !== 'burnt');
      job.steps = [{ ...st(r.x), dur: .45, wait: () => it.state === 'ready', fn: () => { up = true; it.done = 1 - .3 * it.danger; r.item = null; it.state = 'plate'; a.carry = it.dish } }, ...d.steps.slice(d.last + 1).flatMap(p => fetch(p, 1)), ...dish(it), table(it, () => a.x)] }
    if (k.type === 'burnt') { job.valid = () => r.item && r.item.state === 'burnt'; job.steps = [{ ...st(r.x), dur: 3.5, fn: () => { const it = r.item; r.item = null; D.free(it); if (it.orphan) it.dead = true; else { it.state = 'wait'; it.claimed = false; it.heat = 0; it.danger = 0; it.ph = 0 } } }] }
    if (k.type === 'serve') { let ks = null; job.left = () => { for (const t of ks || []) if (t.state === 'carry') D.toCounter(t, a.x) }; job.valid = () => ks || D.tickets.some(t => t.party === r && t.state === 'counter' && !t.held);
      const f = D.tickets.find(t => t.party === r && t.state === 'counter' && !t.held);
      job.steps = [{ at: () => cnt(D.slotX(f.slot)), face: 'c', dur: .25, fn: () => { ks = D.tickets.filter(t => t.party === r && t.state === 'counter' && !t.held); ks.forEach(t => { t.held = true; t.state = 'carry' }); a.carry = r.togo ? 'takeout' : ks[0].dish; a.carry2 = ks[1] && ks[1].dish; if (D.slip(a, .1)) { const m = L.nav.snap([(a.x + r.table.x) / 2, Math.max(KZ + .8, (a.z + r.table.z) / 2)]); job.steps[1] = { at: () => m, face: [r.table.x, r.table.z], n: '떨어뜨렸어요', dur: 1.8, start: () => { a.carry = a.carry2 = null; D.dropFood(a, ks) }, fn() {} } } } },
        { ...tb(r.table), dur: .4, fn: () => { a.carry = a.carry2 = null; if (a.p.trait === 'smile') r.tipx = .1; D.serve(r, ks) } }] }
    if (k.type === 'clear') { let n = 0; job.left = () => { D.dirty += n }; job.valid = () => n || r.dirty > 0; job.steps = [{ ...tb(r), dur: 1.7, fn: () => { n = r.dirty; r.dirty = 0; a.carry = 'dirty'; D.emit('wipe', { x: r.x, z: r.z }) } }, { ...tap, dur: .3, fn: () => { if ((a.p.trait === 'clumsy' && Math.random() < .14 || D.slip(a, .07)) && D.led.broke / PLATE < plates(s) / 3) { n--; D.led.broke += PLATE; D.emit('crash', { x: a.x, z: a.z }) } D.dirty += n; a.carry = null } }] }
    if (k.type === 'wash') { job.n = 0; job.hand = 0; // 몇 장 씻어서 접시대에 올려야 한 번이 끝난다. 접시가 급하면 조금씩 나른다
      const up = () => [{ ...st(r.x), dur: .12, n: '접시 들기', act: 'fetch', fn: () => { job.hand = D.wet; D.wet = 0; if (job.hand) a.carry = 'plates' } }, { at: rackAt, face: [L.rack, 0], dur: .2, n: '접시 올리기', act: 'put', fn: () => { D.clean += job.hand; job.hand = 0; a.carry = null; D.emit('rack', { x: L.rack, z: 0 }) } }];
      const w = () => ({ ...st(r.x), dur: 1.35 / (a.p.trait === 'tidy' ? 1.6 : 1) / (1 + .25 * s.up.sink), fn: () => { if (D.dirty > 0) { D.dirty--; D.wet++ } if (++job.n < (D.clean < 1 ? 2 : 4) && D.dirty > 0) job.steps.push(w()); else job.steps.push(...up()) } });
      job.valid = () => D.dirty > 0 || D.wet > 0 || job.hand > 0; job.left = () => { D.wet += job.hand; job.hand = 0 }; job.steps = D.dirty > 0 ? [w()] : up() }
    return job;
  }
  hold(k) { if (!k.tg) { this.clean--; this.res++; k.pl = 1 } } // 요리를 시작할 때 접시 한 장을 맡아 둔다. 다 만들고 담을 접시가 없는 일이 없다
  // 이미 요리를 시작한 일행의 남은 몫. 새 일행은 그 몫을 빼고도 접시가 넉넉할 때만 시작한다. 안 그러면 반만 받은 테이블들이 접시를 붙들고 서로 끝없이 기다린다
  owe() { const on = new Set(this.tickets.filter(k => !k.tg && !k.orphan && (k.state !== 'wait' || k.claimed)).map(k => k.party)); return this.tickets.filter(k => !k.tg && k.state === 'wait' && !k.claimed && on.has(k.party)).length }
  plateOk(k) { if (k.tg) return true; if (this.clean < 1) return false; const l = this.tickets.filter(q => q.party === k.party && !q.orphan); return l.some(q => q.state !== 'wait' || q.claimed) || this.clean >= this.owe() + l.length }
  grab(k) { if (k.pl) { k.pl = 0; this.res-- } }
  free(k) { if (!k.tg) { this.grab(k); this.clean++ } }
  get rack() { return this.clean + this.res }
  get plateN() { return plates(this.s) - Math.round(this.led.broke / PLATE) }
  slip(a, k) { return !a.boss && !a.p.mgr && !a.p.chief && a.awe <= 0 && Math.random() < k * weak(a.p.iq) } // 센스가 낮을수록 자주 실수한다. 혼난 뒤 한동안은 정신을 차린다
  dropFood(a, ks) { // 나르던 음식을 쏟았다. 같은 주문을 처음부터 다시 만든다
    for (const k of ks) { this.led.waste += DISH[k.dish].cost; if (k.tg) ; else if (this.clean > this.owe() && this.led.broke / PLATE < plates(this.s) / 3) this.led.broke += PLATE; else this.dirty++; if (k.party && !k.orphan) Object.assign(k, { state: 'wait', claimed: false, held: false, heat: 0, ph: 0, prog: 0, over: 0, danger: 0, cold: 0, done: 0, added: [] }); else k.dead = true }
    this.emit('drop', { x: a.x, z: a.z });
  }
  mind(a) { return a.brk && a.brk.smoke ? a.path.length ? '담배 피우러 가요' : '담배 한 대' : a.brk ? a.path.length ? '슬쩍 나가는 중' : '몰래 쉬는 중' : a.daze > 0 ? a.tel ? '휴대폰 보는 중' : '딴생각 중' : a.wrong ? '어디였더라?' : '' }
  takeOrder(p) {
    const s = this.s, all = menuOn(s).sort((a, b) => price(s, a) - price(s, b)), hf = Math.max(2, Math.ceil(all.length / 2)), m = p.kind === 'student' ? all.slice(0, hf) : p.kind === 'rich' ? all.slice(-hf) : all, hot = EVENT[s.ev].like || []; p.busy = false; p.state = 'wait'; p.pat = Math.min(1, p.pat + .3);
    // 새로 배운 요리는 사흘 동안 더 찾는다. 오늘 많이 나간 요리와 일행이 시킨 요리는 덜 골라서 주문이 한 가지로 쏠리지 않는다
    const cnt = this.ordN = this.ordN || {}, low = Math.min(...m.map(id => cnt[id] || 0)), mate = [];
    for (const g of p.guests) {
      const jam = m.map(id => this.jam(firstSt(id))), ease = Math.max(1, Math.min(...jam) + .5), w = m.map((id, i) => (spRate(s, id) ? 9 : (2.5 + (s.menu[id] || 1) * .25 + (s.nw[id] && s.day - s.nw[id] < 3 ? 2.5 : 0) + (this.area.like.includes(id) ? LIKE * 2 : 0) + (hot.includes(id) ? 1.5 : 0)) / (1 + .3 * ((cnt[id] || 0) - low)) * (mate.includes(id) ? .5 : 1)) * (jam[i] > ease ? .01 : 1 / (1 + jam[i]) ** 2)); /* 밀린 화구를 쓰는 요리는 덜 시킨다 */ let u = Math.random() * w.reduce((a, b) => a + b, 0), n = 0; while (n < m.length - 1 && (u -= w[n]) > 0) n++;
      g.dish = p.reg && menuOn(s).includes(REG[p.reg].d) ? REG[p.reg].d : m[n]; cnt[g.dish] = (cnt[g.dish] || 0) + 1; mate.push(g.dish); this.tickets.push({ id: this.id++, party: p, guest: g, dish: g.dish, tg: !!p.togo, state: 'wait', heat: 0, ph: 0, added: [] }) }
    if (!p.togo) this.emit('order', { x: p.guests[0].x, z: p.table.z, d: mate, p });
  }
  serve(p, ks) {
    if (p.state !== 'wait' && p.state !== 'come') { for (const k of ks) { k.dead = true; if (!k.tg) this.dirty++; this.led.waste += DISH[k.dish].cost } this.emit('trash', { x: p.guests[0].x, z: p.guests[0].z }); return }
    const s = this.s; for (const k of ks) { const taste = (.48 + k.skill * .042 + s.up.fridge * .035 + (s.menu[k.dish] - 1) * .035 + (beat(s, 5) ? .04 : 0)) * (k.done || 1) - clamp(((k.cold || 0) - 25) * .006, 0, .2); p.taste += clamp(taste, 0, 1); k.guest.served = true; k.state = 'done'; p.got++ }
    if (p.got >= p.n) { p.state = 'eat'; p.eat = p.togo ? .1 : rnd(7, 10) } this.emit('serve', { x: p.table.x, z: p.table.z, p });
  }

  /* 일꾼 */
  assign(a, k, j) { a.job = j || this.mkJob(a, k); a.path = []; a.say = k.type }
  // 만들던 요리를 놓으면 다른 사람이 처음부터 다시 만들 수 있게 돌려 놓는다. 재료값은 한 번만 낸다
  redo(k) { this.free(k); if (k.orphan || k.dead) k.dead = true; else Object.assign(k, { state: 'wait', claimed: false, heat: 0, ph: 0, prog: 0, over: 0, danger: 0, done: 0, added: [] }) }
  toCounter(k, x) { this.grab(k); k.state = 'counter'; k.held = false; k.slot = this.freeSlot(x) }
  drop(a) { if (a.job) { a.job.release(); if (a.job.left) a.job.left() } a.job = null; a.path = []; a.carry = a.carry2 = a.cut = a.wt = null; a.hold = 0; a.wrong = 0; a.think = .15 }
  /* 일 나누기. 손이 빈 사람 모두와 남은 일 모두를 한꺼번에 견줘 제일 잘 맞는 짝부터 정한다.
     그래서 둘이 같은 일로 몰리지 않고, 가까운 사람이나 담당이 먼저 맡는다 */
  fit(a, k) { // 이 사람이 이 일을 하면 얼마나 좋은가
    const nag = k.type === 'scold' && (a.p.mgr || a.p.chief) && k.ref.brk && k.ref.brk.nag && k.ref.brk.t > 3, lead = nag || this.leads(a) && URG.includes(k.type); if (k.type === 'pet' || !lead && (k.type === 'scold' || k.type === 'chase')) return null; // 사장이나 지점장만 한다
    if (k.type === 'take') { const it = k.ref.item, lag = a.p.trait === 'careful' ? 0 : Math.max(0, 6.5 - a.p.cook) * 1.5 * (1 - .2 * this.s.perk.eye); if (!it || (it.state !== 'ready' && a.p.cook < 4) || (it.state === 'ready' && it.over < it.lag * lag)) return null }
    const it = k.type === 'take' ? k.ref.item : k.type === 'add' ? k.ref : null, near = it ? 2.4 : 1.3; if (it && it.by !== a.id && (it.danger || 0) < (this.keeper(it)?.job ? .1 : .3) && this.keeper(it)) return null; // 하던 사람이 곧 온다. 그 사람이 다른 일로 바쁘면 덜 기다린다
    if (!lead && !does(a.p, k.type)) return null; const skill = k.type === 'cook' || k.type === 'add' ? a.p.cook : a.p.hand;
    return k.pri - (Math.abs(k.x - a.x) + Math.abs(k.z - a.z)) * near + skill * .8 + (it && it.by === a.id ? 40 : 0) + (lead ? 45 : 0); // 하던 요리는 하던 사람이 이어서 한다
  }
  keeper(it) { return this.actors.length > 2 && this.actors.find(o => o.id === it.by && !o.boss && !o.brk && !(o.daze > 0)) } // 그 요리를 하던 사람. 혼자 일할 때는 따지지 않는다
  // 곧 손이 갈 요리가 있으면 멀리 가지 않고 불 앞에서 기다린다
  minding(a) { return !a.boss && this.actors.length > 2 && this.stoves.some(v => { const k = v.item; return k && k.by === a.id && k.state !== 'burnt' && !k.claimed && (k.state !== 'cook' || k.T - k.heat < 3.6) }) }
  hot(k) { return k.type === 'fuse' || k.type === 'take' && k.ref.item && k.ref.item.danger > .45 || k.type === 'add' && k.ref.danger > .5 || k.type === 'persuade' && k.ref.rt < 15 } // 급한 일
  choose(a) {
    const open = this.tasks.filter(k => this.can(k)), pairs = [];
    for (const o of this.actors) { if (o.boss || o.job || o.brk || o.daze > 0) continue; const mind = this.minding(o), lead = this.leads(o);
      for (const k of open) { if (o.skip === k.key && this.t < o.skipT) continue; if (mind && k.type !== 'add' && k.type !== 'take' && !this.hot(k) && !(lead && URG.includes(k.type))) continue; const v = this.fit(o, k); if (v !== null) pairs.push([v, o, k]) } }
    pairs.sort((p, q) => q[0] - p[0]); const who = new Set(), what = new Set();
    // 요리는 조리대와 그릇 수만큼만 나눠 갖는다
    let room = CAP(this.L) - this.actors.filter(o => o.job && o.job.type === 'cook' && !o.boss).length; const free = {}; for (const v of this.stoves) if (!v.item && !v.held) free[v.kind] = (free[v.kind] || 0) + 1; let dish = this.clean;
    for (const [, o, k] of pairs) { if (who.has(o) || what.has(k)) continue; if (k.type === 'cook') { const st = firstSt(k.ref.dish); if (dish < 1 && !k.ref.tg || !this.plateOk(k.ref) || room < 1 || (st && !free[st])) continue; if (!k.ref.tg) dish--; room--; if (st) free[st]-- } if (o === a) return k; who.add(o); what.add(k) }
    return null;
  }
  stepActor(a, dt) {
    if (a.awe > 0) a.awe -= dt;
    if (a.brk) { // 가게 앞에 나가서 쉰다. 사장이 혼내거나 다 쉬면 돌아온다
      a.work = 0; if (this.closed) { a.brk = null; a.path = [] } else { this.walk(a, 2, dt); if (!a.path.length && (a.brk.t += dt) >= a.brk.T) { if (a.brk.smoke) this.emit('back', { x: a.x, z: a.z }); a.brk = null; a.think = 0 } return } }
    if (a.daze > 0) { a.daze -= dt; a.work = 0; this.walk(a, 0, dt); return }
    if (!a.job && a.off.length && this.t > a.off[0].t && !this.closed) { const smoke = a.off.shift().smoke; if (smoke) { a.brk = { t: 0, T: rnd(13, 19), smoke, nag: Math.random() < .25 }; const n = this.actors.filter(o => o !== a && o.brk && o.brk.smoke).length; a.path = route(this.L, [a.x, a.z], [this.L.door - 2.1 - n * .75, this.L.D + 1.5]); this.emit('smoke', { id: a.id, x: a.x, z: a.z }); return } if (!this.actors.some(o => o.brk) && this.brkN < 1 + (this.actors.length > 7)) { this.brkN++; a.brk = { t: 0, T: rnd(22, 38), nag: Math.random() < .35 }; a.path = route(this.L, [a.x, a.z], [this.L.door - 2.7, this.L.D + .75]); this.emit('break', { id: a.id, x: a.x, z: a.z }); return } }
    if (!a.job) {
      if (a.boss) { a.q = a.q.filter(q => { if (!this.taskOk(q)) return false; q.w = q.no ? (q.w || 0) + dt : 0; if (q.w > 20) { this.emit('skip', { no: q.no }); return false } return true }); const i = a.q.findIndex(q => !q.no); if (i >= 0) this.race(a, a.q.splice(i, 1)[0]); /* 접시나 화구가 없어 못 하는 일은 남겨 두고 할 수 있는 일부터 한다 */ else if (a.q.length && (a.ut = (a.ut || 0) - dt) < 0 && (a.ut = .5) && this.unblock(a.q[0].no)) { this.command(this.unblock(a.q[0].no)); const k = a.q.pop(); k && a.q.unshift(k) } else if (a.q.length && !a.path.length) { const q = a.q[0], x = clamp(q.x - .5, 0, this.L.W - 1.2); if (Math.hypot(x - a.x, 1.4 - a.z) > .7) a.path = route(this.L, [a.x, a.z], [x, 1.4]) } else if (a.to && !a.q.length) { const g = a.to; a.to = null; a.path = route(this.L, [a.x, a.z], g); a.face = null } }
      else { a.think -= dt; if (a.think <= 0 && a.p.trait === 'phone' && !a.p.chief && a.awe <= 0 && this.t > (a.telT || 8)) { a.telT = this.t + rnd(60, 90); a.tel = 1; a.daze = rnd(4, 6); a.path = []; return } a.tel = 0; if (a.think <= 0 && this.slip(a, .028)) { a.daze = rnd(1.5, 3.5); a.path = []; return } if (a.think <= 0) { const k = this.choose(a); if (k) { this.assign(a, k); a.think = rnd(.1, .5) * (1.3 - a.p.hand * .08) + (a.p.trait === 'lazy' ? rnd(.5, 2) : 0) } else { a.think = .25; a.say = ''; if (this.minding(a)) a.idle = 0 } } }
    }
    const fast = a.boss ? 1 : this.mood * (this.away && chiefOf(this.s) ? 1.12 : 1) * (this.cheerT > 0 ? 1.6 : 1) * (this.dark ? .7 : 1), v = (a.boss ? 6.3 + a.p.speed * .17 : 2.65 + a.p.speed * .19) * fast; a.work = 0;
    if (!a.job) { a.idle += dt; if (!a.boss && !a.path.length && a.idle > a.rest) { a.idle = 0; a.rest = rnd(6, 14); if (this.tasks.some(k => k.type !== 'pet' && k.type !== 'scold')) return; /* 밀린 일이 있으면 돌아다니지 않고 바로 맡을 수 있게 선다 */ const in1 = (a.p.role !== 'all' ? does(a.p, 'cook') : Math.random() < .3) && this.actors.filter(o => o !== a && o.z < KZ).length < 2; a.path = route(this.L, [a.x, a.z], [rnd(.6, this.L.W - 1.6), in1 ? 2.6 : rnd(KZ + .8, KZ + 1.3)]) } this.walk(a, a.boss ? v : v * .5, dt); if (a.boss) a.say = ''; return } a.idle = 0; // 할 일이 없으면 슬슬 거닌다
    const j = a.job; if (!j.valid()) { a.wrong = 0; this.drop(a); return }
    if (a.wrong) { if (a.path.length) { this.walk(a, v * .8, dt); return } a.wrong = 0 } // 엉뚱한 데까지 갔다가 되돌아온다
    if (j.go == null && !j.sure) { j.sure = 1; if (this.slip(a, .08)) { a.wrong = 1; a.path = route(this.L, [a.x, a.z], [rnd(.6, this.L.W - 1.6), a.z > KZ ? rnd(1.4, KZ - 1) : rnd(KZ + .8, KZ + 1.3)]); return } }
    const s = j.steps[j.i]; if (j.go !== j.i) { const to = j.to && j.toi === j.i ? j.to : s.at().slice(); j.to = to; j.toi = j.i;
      if (to[1] < KZ && !j.race) { // 주방 자리는 한 번에 한 사람만. 누가 쓰고 있으면 밀치지 않고 비켜서서 기다린다
        const at = o => o !== a && o.job && !o.job.race && o.spot && Math.hypot(o.spot[0] - to[0], o.spot[1] - to[1]) < .44; if (this.actors.some(at) && (a.hold = (a.hold || 0) + dt) < (a.boss ? .3 : 2.6)) {
          if (!a.boss && !j.i && !j.prog && a.hold > .7 && this.tasks.some(k => k.key !== j.key && k.type !== 'pet' && this.can(k) && this.fit(a, k) !== null)) { a.skip = j.key; a.skipT = this.t + 2.5; this.drop(a); a.think = 0; return } // 서서 기다리지 않고 할 수 있는 다른 일부터 한다
          a.spot = null; if (!a.wt) { let w = [to[0], 2.1], b = 1e9; for (let i = 0; i < 24; i++) { const x = .1 + (i % 12) * .55, z = i < 12 ? 1.4 : 2.45, c = Math.hypot(x - to[0], z - to[1]) + Math.hypot(x - a.x, z - a.z) * .3; if (c < b && x < this.L.W - .9 && !this.actors.some(o => o !== a && Math.hypot(o.x - x, o.z - z) < .54 && !o.path.length || o !== a && o.wt && Math.hypot(o.wt[0] - x, o.wt[1] - z) < .5)) { b = c; w = [x, z] } } a.wt = w; a.path = Math.hypot(w[0] - a.x, w[1] - a.z) < .3 ? [] : this.lane(a, w) } a.face = [to[0], to[1] > 2 ? KZ : 0]; this.walk(a, v, dt); return } }
      a.hold = 0; a.wt = null; j.go = j.i; const near = to[1] < KZ ? 0 : this.actors.filter(o => o !== a && o.job && o.spot && !o.gone && Math.hypot(o.spot[0] - to[0], o.spot[1] - to[1]) < .3).length; if (near) to[0] = clamp(to[0] + (near % 2 ? .45 : -.45), -.2, this.L.W - .8); a.spot = to; a.path = Math.hypot(to[0] - a.x, to[1] - a.z) < .1 ? [] : this.lane(a, to); a.face = s.face === 'c' ? [to[0], KZ] : s.face === 'b' ? [to[0] + .5, 0] : s.face }
    if (a.path.length) { this.walk(a, v, dt); return } this.walk(a, 0, dt);
    if (j.prog === 0) { if (s.start) s.start(); const k = s.cut ? 'chop' : s.n === '물 받기' || j.type === 'wash' ? 'water' : s.n && s.n.endsWith('꺼내기') && j.type !== 'take' ? 'fetch' : s.n === '뒤집기' ? 'flip' : { seat: 'talk', order: 'write', persuade: 'talk', burnt: 'scrub', sweep: 'scrub', take: 'flip' }[j.type]; if (k) this.emit(k, {}) } const h = this.boss.job; j.prog += dt * fast * WK * (1.15 + (a.p.hand - 1) * .12 + (a.boss ? 1.9 : 0)) / s.dur / (j.race ? 1 : SLOW[j.type] || 1) * (h && h.help === j && this.boss.work > 0 ? 1.9 : 1);
    if (j.type === 'persuade' && !j.race) { const n = Math.min(4, j.prog * 5 | 0); if (n > (j.talk || 0)) { j.talk = n; const g = j.ref.guests[0], me = n % 2; this.emit('argue', { n, x: me ? a.x : g.x, z: me ? a.z : g.z }) } } a.work = Math.min(1, j.prog);
    if (j.prog >= 1 && (!s.wait || s.wait())) { s.fn(); j.i++; j.prog = 0; if (j.i >= j.steps.length) { if (a.boss && !j.race) this.led.bw++; a.job = null; a.carry = a.carry2 = a.cut = null; a.work = 0 } }
  }
  // 지금 어떤 몸짓을 하는지. 화면에서 손과 도구를 움직이는 데 쓴다
  act(a) { if (a.daze > 0 && a.tel) return 'phone'; if (a.brk) return a.brk.smoke && !a.path.length ? 'smoke' : ''; const j = a.job, s = j && a.work > 0 && j.go === j.i && !a.path.length && j.steps[j.i]; return s ? s.act || { wash: 'wash', burnt: 'scrub', sweep: 'sweep', clear: j.i ? '' : 'wipe', order: 'write', take: 'flip', seat: 'wave', persuade: 'wave', calm: 'wave' }[j.type] || '' : '' }
  // 지금 하는 일이 얼마나 됐는지(0~1). 시작하기 전이면 null. 할 일이 늘어도 뒤로 가지 않는다
  done(a) { const j = a.job; if (j && j.help) { const o = a.work > 0 && this.actors.find(o => o.job === j.help); return o ? this.done(o) : null } if (!j || a.brk || a.daze > 0 || !(j.i > 0 || j.prog > 0)) return null; let t = 0, n = 0; j.steps.forEach((s, i) => { const w = (s.dur || 0) + .4; t += w; n += i < j.i ? w : i === j.i ? Math.min(1, j.prog) * w : 0 }); return j.fp = Math.max(j.fp || 0, t ? Math.min(1, n / t) : 0) }
  // 만들고 있는 음식
  dishOf(a) { const j = a.job; if (!j) return null; const [t, id] = j.key.replace('help:', '').split(':'); if (t === 'take') { if (j.dish) return j.dish; const v = this.stoves[id]; return v && v.item ? j.dish = v.item.dish : DISH[a.carry] ? a.carry : null } if (t !== 'cook' && t !== 'add') return null; const k = this.tickets.find(k => String(k.id) === id); return k ? j.dish = k.dish : j.dish || null }
  doing(a) { const j = a.job, s = j && j.steps[j.i]; return s && s.n || (j ? TASK_N[j.type] : '') }
  taskOk(q) { if (q.help) return !!this.partner(q);
    if (q.type === 'calm') return ['queue', 'order', 'wait'].includes(q.ref.state) && !q.ref.calm; if (this.lt !== this.t) { this.lt = this.t; this.ll = this.listTasks() } const now = this.ll.find(k => k.key === q.key); if (!now || this.owner(q.key) && this.begun(q.key)) return false; q.no = now.no; return true }
  // 알바가 이미 가고 있는 일이면 사장도 같이 간다. 먼저 닿은 사람이 하고, 늦은 사람은 다른 일을 찾는다
  // 알바가 하고 있는 오래 걸리는 일은 사장이 옆에서 같이 한다. 둘이 하면 거의 두 배 빠르다
  partner(k) { const o = HELP[k.type] && this.owner(k.key.replace('help:', '')); return o && !o.boss && !(this.boss.job && this.boss.job.help === o.job) ? o : null }
  help(b, k) {
    const o = this.partner(k), j = o.job, r = k.ref, kz = k.z < KZ - .5, kx = k.type === 'cook' ? o.x : k.x, z = k.type === 'persuade' ? [r.table.x, r.table.z] : k.type === 'sweep' ? [r.x, r.z] : [kx, kz ? 0 : k.z];
    this.assign(b, k, { key: k.key, type: k.type, race: 1, help: j, i: 0, prog: 0, release() {}, steps: [{ at: () => k.type === 'persuade' ? [z[0], 2 * z[1] - o.z] : k.type === 'sweep' ? [z[0] - .62, z[1] + .95] : kz ? [z[0] < 1.2 ? z[0] + .9 : z[0] - 1.35, .8] : this.L.nav.snap([2 * z[0] - o.x, z[1] + .85]), face: z, n: HELP[k.type], act: ['cook', 'add', 'take'].includes(k.type) ? 'stir' : null, dur: 1e9, fn() {} }], valid: () => o.job === j });
  }
  race(b, k) {
    if (k.help) return this.help(b, k);
    const o = this.owner(k.key); if (!o) return this.assign(b, k); const j = o.job, f = j.steps[0], win = () => { if (o.job === j) { this.drop(o); o.think = .3 } b.job = null; if (this.taskOk(k) && !k.no) this.assign(b, k) };
    this.assign(b, k, { key: k.key, type: k.type, race: 1, i: 0, prog: 0, release() {}, steps: [{ at() { const p = f.at(); this.face = f.face; return p }, dur: 1e9, start: win }], valid: () => { if (o.job === j && !(j.i > 0 || j.prog > 0)) return true; if (o.job !== j && this.taskOk(k) && !k.no) b.q.unshift(k); return false } });
  }
  // 사장에게 시키기. 돌려주는 말은 화면에 띄운다
  command(k) {
    const b = this.boss; if (this.owner(k.key) && this.begun(k.key) && this.partner(k)) k = { ...k, key: 'help:' + k.key, help: 1, no: null }; const i = b.q.findIndex(q => q.key === k.key); if (i >= 0) { b.q.splice(i, 1); return 'cancel' }
    if (b.job && (b.job.key === k.key || b.job.key === 'help:' + k.key)) return 'mine'; if (b.q.length >= 5) return 'full'; b.to = null;
    if (k.no) { // 접시가 없으면 설거지부터, 화구가 꽉 찼으면 다 된 요리부터 꺼낸다. 그것도 없으면 앞에 가서 기다린다
      const no = k.no, l = this.unblock(no), r = l ? this.command(l) : ''; b.q.push(k); return r === 'ok' ? 'do-' + no : 'wait-' + no }
    if (!k.help && this.owner(k.key) && this.begun(k.key)) return 'taken'; // 아직 손대기 전이면 먼저 도착한 사람이 한다
    k.type === 'chase' ? b.q.unshift(k) : b.q.push(k); return 'ok';
  }
  unblock(no) { const b = this.boss; return this.tasks.filter(t => !t.no && (no === 'plate' ? t.type === 'wash' : t.type === 'take' && !t.early || t.type === 'burnt') && !b.q.some(q => q.key === t.key || q.key === 'help:' + t.key) && (!this.owner(t.key) || !this.begun(t.key) || this.partner(t))).sort((p, q) => !!this.owner(p.key) - !!this.owner(q.key))[0] } // 막힌 일을 풀어 줄 일
  stop() { const b = this.boss; b.to = null; const n = b.q.length + (b.job ? 1 : 0); b.q = []; if (b.job) this.drop(b); return n } // 사장이 맡은 일을 모두 놓는다
  cheer() { if (this.cheered || this.over) return false; this.cheered = true; this.cheerT = CHEER_T + 5 * this.s.perk.cheer; return true }
  moveBoss(x, z) { const b = this.boss, L = this.L; x = clamp(x, 0, L.W - 1); z = clamp(z, 0, L.D - 1); if (b.job || b.q.some(q => !q.no) || !L.nav.at(x, z)) { if (b.job && L.nav.at(x, z)) { b.to = [x, z]; return true } return false } b.path = route(L, [b.x, b.z], [x, z]); b.face = null; return true }
}
root.SIM = { PT, BEA, beauty, beaLv, beaFx, beautyUp, KIT, kitOf, XTRA, XMAX, xCost, ASK, askOf, askDone, askGift, mkGoal, cozy, furTest, furSpot, tidy, WZ, HALF, BRD_MAX, brdCost, boardsOf, needOf, fires, mkEv, NEED, RIVAL, RULE, rival, beat, comeN, SKIN, skinOf, hasSkin, CHIEF, chiefOf, chiefPay, canLead, lead, promote, demote, canGo, send, AREA, areaOf, areaCost, rentOf, costOf, shopOf, shopName, mkShop, nextDay, SHOP_LV, OWN, OUT_LV, outMax, outCost, ODD, HELP, REG, HEART, GIFT, mkGrp, FUR, FUR_MAX, COS, charm, charmTip, furLeft, spRate, KZ, standAt, SKILL, keysOf, iqN, fxText, OPEN, mkCand, stepText, BODY, DISH, ST, SIZE, SIZE_N, UP, STAT, STAT_D, ROLE, roleName, flipRole, noOne, toRole, EVENT, DAY_T, TASK_N, Day, ACH, claim, sanitize, ING, SEASON, season, TRAIT, KIND, PERK, perkCost, statMax, RUDE_T, ROLE_T, renew, mkOffer, goalText, goalNow, goalOk, CHEER_T, fresh, migrate, applyP, wage, trainCost, upCost, tableCost, tableMax, stCost, slotMax, slotUsed, recipeCost, price, plates, menuOn, staffMax, expect, layout, clamp, mkStaff };
})(typeof window === 'undefined' ? globalThis : window);

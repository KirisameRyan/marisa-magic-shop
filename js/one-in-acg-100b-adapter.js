// One in ACG adapter for the 1 in 100 Billion engine.
(() => {
  'use strict';

  const ATTRIBUTES = ['体质', '智力', '幸福', '名气', '相貌', '运气'];
  const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR'];
  const CHARACTER_BASE = 99000000000;
  const ARKNIGHTS_BASE = 99100000000;
  const legendaryPairs = new Map([
    [99300000001, {
      title: '主角组', members: ['博丽灵梦', '雾雨魔理沙'],
      bio: '博丽神社的巫女与魔法森林的人类魔法使。灵梦擅用符札退治妖怪，魔理沙以扫帚和星光探索幻想乡，两人常各自出发解决同一场异变。',
      art: 'protagonists.png', pid: 20851936, credit: '純（すなお）'
    }],
    [99300000002, {
      title: '咏唱组', members: ['雾雨魔理沙', '爱丽丝·玛格特洛依德'],
      bio: '魔理沙擅长光与热的魔法，爱丽丝以丝线操纵人偶。两位住在魔法森林的魔法使曾在《东方永夜抄》中结伴调查假月。',
      art: 'chanting.jpg', pid: 100185795, credit: 'さとまち'
    }],
    [99300000003, {
      title: '红魔组', members: ['蕾米莉亚·斯卡蕾特', '十六夜咲夜'],
      bio: '蕾米莉亚是红魔馆的吸血鬼主人，咲夜是能操纵时间的女仆长。一个统领红魔馆，一个打理馆中的日常。',
      art: 'scarlet.jpg', pid: 62840877, credit: 'Tmkw（画面落款）'
    }],
    [99300000004, {
      title: '千年组', members: ['八云紫', '西行寺幽幽子'],
      bio: '操纵境界的妖怪八云紫与白玉楼的亡灵公主西行寺幽幽子是旧识。两人在《东方妖妖梦》中分别登场，故事横跨现世与冥界。',
      art: 'millennium.jpg', pid: 120240749, credit: '八里'
    }],
    [99300000005, {
      series: '明日方舟', title: '德克萨斯 × 拉普兰德', members: ['德克萨斯', '拉普兰德'],
      bio: '同出叙拉古的两位鲁珀干员。德克萨斯在企鹅物流找到了新的生活，拉普兰德却执意追逐那段她想留在身后的旧日往事。',
      art: 'texas-lappland.png', pid: 78962488
    }],
    [99300000006, {
      series: '轻音少女', title: '放学后茶会', members: ['平泽唯', '秋山澪', '田井中律', '琴吹紬', '中野梓'],
      bio: '樱丘高中轻音部的五个人，常在放学后围坐喝茶，也会拿起乐器排练。茶点、练习和登台演出一起组成了她们的校园生活。',
      art: 'after-school-tea-time.jpg', pid: 34375658
    }],
    [99300000007, {
      series: '葬送的芙莉莲', title: '勇者小队', members: ['辛美尔', '芙莉莲', '海塔', '艾森'],
      bio: '勇者、魔法使、僧侣和战士结伴旅行十年，最终打倒魔王。那趟旅程中的许多小事，后来成为芙莉莲重新理解伙伴的线索。',
      art: 'frieren-hero-party.jpg', pid: 112207321
    }],
    [99300000008, {
      series: '银魂', title: '万事屋三人组', members: ['坂田银时', '志村新八', '神乐'],
      bio: '银时、新八和神乐在歌舞伎町经营万事屋。三人接下大大小小的委托，平时总在拌嘴，真遇到麻烦时又会一起出面。',
      art: 'yorozuya.jpg', pid: 151401525
    }],
    [99300000009, {
      series: '航海王', title: '草帽一伙', members: ['路飞', '索隆', '娜美', '乌索普', '山治', '乔巴', '罗宾'],
      bio: '路飞带着各有梦想的伙伴驶向伟大航路。这张卡收录插画中的七位船员，记录他们在航程中难得的一顿热闹午餐。',
      art: 'straw-hat-crew.jpg', pid: 101411428
    }],
    [99300000010, {
      series: '孤独摇滚！', title: '结束乐队 · Abbey Road', members: ['后藤一里', '山田凉', '伊地知虹夏', '喜多郁代'],
      bio: '结束乐队的四位成员走过斑马线。这张插画借用了《Abbey Road》专辑封面的构图，把她们平日里的神态和小动作画进了同一幕。',
      art: 'kessoku-abbey-road.jpg', pid: 150214210
    }],
    [99300000011, {
      series: '明日方舟', title: '塞雷娅 × 赫默', members: ['塞雷娅', '赫默'],
      bio: '曾在莱茵生命共事的两人，一位负责防卫，一位从事研究。围绕伊芙利特的经历让她们产生分歧，也让两人的选择始终彼此牵连。',
      art: 'saria-silence.jpg', pid: 86897025
    }],
    [99300000012, {
      series: '火影忍者', title: '鸣人 × 佐助', members: ['漩涡鸣人', '宇智波佐助'],
      bio: '同属第七班的两名忍者，曾并肩执行任务，也曾沿着不同的道路走到对立面。二人的竞争与牵绊贯穿了各自的成长。',
      art: 'naruto-sasuke.jpg', pid: 95406405, credit: 'hineshika（画面落款）'
    }]
  ]);
  const legendaryArtSource = 'https://www.bilibili.com/video/BV1srNH6pEXi/';
  const touhouArtRoot = 'images/one-in-acg/touhou/';
  const GENERIC_BASE = 98000000000;
  // Older saved residents keep the name generated from their original ID range.
  const NAMED_GENERIC_BASE = 98000010000;
  const GENERIC_SLOTS = 500;
  const GENERIC_TIERS = 3;
  const arknightsResidents = {
    name: '明日方舟', residentBase: 98000050000,
    district: {
      name: '龙门', nameSeed: 0x7c41a93b,
      nameStarts: '陈 林 许 周 沈 叶 梁 苏 顾 吴 方 何 郑 徐 孙 胡 罗 高 秦 白 任 贺 袁 乔 唐 程 蒋 冯 蔡 杜 邓 陆 宋 谢 余 田 卓 卢 姚 卫 黎 温',
      nameEnds: '晓雯 允文 静宜 明钧 慧言 嘉裕 家朗 芷晴 宇恒 德荣 思翰 安琪 志宁 静仪 雅雯 皓轩 启文 沛琳 宜康 俊杰 健柏 慕青 艺玲 子阳 逸辰 乐宜 海川 嘉铭 曼莉 志海 映彤 嘉谦 若仪 嘉慧 志豪 乐晴 孟然 鸿远 玉珊 冠霖 映雪 昭安',
      jobs: [
        { name: '街市送货员', talent: '辨认巷道', stories: ['想在收摊前把最后一袋米送到。', '知道哪条小巷能绕开早市。', '封路那天帮街坊送齐了日用品。'] },
        { name: '移动城维修学徒', talent: '检查机件', stories: ['正跟着师傅学看检修图。', '听仪表响声就知道哪只阀门松了。', '换岗前修好了一处公共通风口。'] },
        { name: '诊所登记员', talent: '整理档案', stories: ['想赶在交班前把登记簿填齐。', '记得每位老病人的复诊时间。', '临时停电时用纸笔维持了诊所的登记。'] }
      ]
    }
  };
  const RADAR_ORDER = [0, 1, 2, 3, 5, 4];
  const RADAR_LABELS = [[50, 5.5], [87, 31], [87, 69], [50, 94.5], [13, 69], [13, 31]];
  const RADAR_DIRECTIONS = [[0, -1], [Math.sqrt(3) / 2, -.5], [Math.sqrt(3) / 2, .5], [0, 1], [-Math.sqrt(3) / 2, .5], [-Math.sqrt(3) / 2, -.5]];
  const districts = [
    { name: '雾之湖', names: ['水芽', '阿澄', '青芦'], nameSeed: 0x348ec6b2,
      nameStarts: '白露 青苇 薄雾 山溪 素月 明波 晴湾 夜汀 水荇 星砂 松针 落潮 浮石 野棠 湖蓝 赤蓼 雪柳 霜桥 暮泉 浅滩 竹影 冬鹭 雨涧 薄冰 夏莲 秋波 木舟 风铃 云沼 沉枝 潮声 苔原 雾松 森露 湿羽 碎星 河岬 原野 雨珠 石径',
      nameEnds: '芽 翎 灯 芽儿 泉 叶 澄 沙 蝉 鱼 鹿 麦 舟 铃 雨 苓 朵 羽 鹤 桐 苇 星 霞 萤 萝 莲 棠 鸢 枝 螺 桃 雪 晴 岚 露 茸 渚 芒 坞 音', jobs: [
      { name: '湖畔采集者', talent: '辨认水草', stories: ['天黑前想凑齐一篮野菜。', '想找回漂走的小木船。', '记得一片从没被霜打过的水草。'] },
      { name: '河童修理学徒', talent: '故障排查', stories: ['正在给漏水的木桶换零件。', '从湖里捞出一只还在走的表。', '大雨里用自制水泵保住了一间工坊。'] }
    ] },
    { name: '人间之里', names: ['阿穗', '冬枝', '久平'], nameSeed: 0xabee5643,
      nameStarts: '井上 石川 川原 小野 松原 北村 野村 中井 橋本 白石 高田 内田 三浦 野口 大森 水野 宫川 原田 森田 上田 河野 今井 梶原 安藤 石田 古川 平野 水田 川口 森下 藤井 杉浦 若林 山内 新井 原口 河合 川瀬 吉野 矢野',
      nameEnds: '千夏 春江 理一 由奈 里穗 晴夫 春木 夏海 里香 美津 乃纪 纱和 冬实 叶月 千穗 尚子 知惠 福太 清治 文平 健一 晃介 昌久 瑞希 若菜 丈治 千代 和枝 早纪 宽太 光树 静江 珠音 小晴 凉子 秀平 守彦 春音 信生 美雪', jobs: [
      { name: '杂货铺跑腿', talent: '熟悉街巷', stories: ['想赶在天黑前送完最后一单。', '光听脚步声就能认出几个老顾客。', '曾在浓雾里把一队迷路的人领回村。'] },
      { name: '灯笼匠学徒', talent: '糊纸裱架', stories: ['今晚还差三盏灯笼没糊完。', '刚做出一盏在雨里也能用的灯。', '去年停电的那晚，给整条街送了灯。'] }
    ] }
  ];
  const roster = typeof oneInAcgTouhouRoster !== 'undefined' && Array.isArray(oneInAcgTouhouRoster) ? oneInAcgTouhouRoster : [];
  const prtsEntries = new Map([...oneInAcgArknightsDirectory.operators, ...oneInAcgArknightsDirectory.special]
    .map(entry => [entry[2], entry]));
  const prtsUrl = title => `https://prts.wiki/w/${title.split('/').map(encodeURIComponent).join('/')}`;
  const arknightsRoster = new Map(oneInAcgArknightsCards.map(([number, name, stars, variants]) => {
    const main = prtsEntries.get(variants[0]);
    const artFiles = [...new Set(variants.flatMap(title => prtsEntries.get(title)[3]))];
    const speciality = main[1].split(' · ')[1];
    return [ARKNIGHTS_BASE + number, {
      name, stars, rarity: stars === 6 ? 'UR' : 'SSR', work: main[1],
      wikiUrl: prtsUrl(main[2]), artLinks: artFiles.map(file => ({ url: prtsUrl(`文件:${file}`), label: file.startsWith('头像_') ? '头像' : '立绘' })),
      talents: speciality ? [[speciality]] : [], variants
    }];
  }));
  const portraitCache = new Map();

  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function mulberry32(seed) {
    let value = seed >>> 0;
    return function random() {
      value += 0x6D2B79F5;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function residentNames(district, reserved) {
    const joiner = district.nameJoiner || '';
    const names = district.nameStarts.split(' ').flatMap(start => district.nameEnds.split(' ').map(end => start + joiner + end))
      .filter(name => !reserved.has(name));
    const random = mulberry32(district.nameSeed);
    for (let i = names.length - 1; i > 0; i--) {
      const swap = Math.floor(random() * (i + 1));
      [names[i], names[swap]] = [names[swap], names[i]];
    }
    return names;
  }

  const reservedNames = new Set(roster.map(person => person.name));
  const districtNames = new Map(districts.map(district => [district, residentNames(district, reservedNames)]));
  const additionalWorlds = Object.entries(oneInAcgSeriesCards);
  const additionalRosters = new Map(additionalWorlds.map(([series]) => [series, { SSR: [], UR: [] }]));
  const additionalCharacters = new Map();
  const animeTalentBook = typeof oneInAcgAnimeTalents !== 'undefined' ? oneInAcgAnimeTalents : {};
  for (const [key, world] of additionalWorlds) {
    const entries = oneInAcgSeriesDirectory[key];
    for (const [name, metadata, wikiUrl, artworks] of entries) {
      const rarity = oneInAcgSeriesRarity(key, name, metadata);
      const id = world.characterBase + seriesCardNumber(name);
      if (additionalCharacters.has(id)) throw new Error(`系列角色编号重复：${name}`);
      additionalCharacters.set(id, {
        name, tier: rarity === 'UR' ? 4 : 3, series: world.name, wikiUrl,
        work: `${world.name} · ${metadata.replace(/^(UR候选|SSR候选|扩展候选) · /, '')}`,
        talents: seriesTalents(key, name, metadata),
        artLinks: artworks.map(([url, label]) => ({ url, label }))
      });
      additionalRosters.get(key)[rarity].push(id);
    }
  }
  for (const [key, { name, cards }] of oneInAcgAnimePacks) {
    const pools = { SSR: [], UR: [] };
    const talentRow = animeTalentBook[name] || [];
    for (const rarity of ['SSR', 'UR']) {
      for (const [index, { id, name: character, wikiUrl, artLinks, portraitUrls }] of cards[rarity].entries()) {
        if (additionalCharacters.has(id)) throw new Error(`系列角色编号重复：${character}`);
        const talentIndex = rarity === 'UR' ? index : cards.UR.length + index;
        const pair = talentRow[talentIndex];
        additionalCharacters.set(id, {
          name: character, tier: rarity === 'UR' ? 4 : 3, series: name,
          work: name, wikiUrl, artLinks, portraitUrls,
          talents: pair ? pair.map(talent => [talent]) : []
        });
        pools[rarity].push(id);
      }
    }
    additionalRosters.set(key, pools);
  }
  const additionalResidents = [...additionalWorlds, ['arknights', arknightsResidents]].map(([key, world]) => {
    const officialNames = key === 'arknights' ? [...arknightsRoster.values()].map(entry => entry.name) : oneInAcgSeriesDirectory[key].map(([name]) => name);
    const names = residentNames(world.district, new Set(officialNames));
    if (names.length < GENERIC_SLOTS * GENERIC_TIERS) throw new Error(`系列路人姓名不足：${world.name}`);
    return { key, world, names };
  });

  function seriesCardNumber(name) {
    let hash = 2166136261;
    for (const character of name) hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
    return (hash >>> 0) % 100000000;
  }

  function seriesTalents(key, name, metadata) {
    if (key === 'naruto') return (oneInAcgNarutoTalents[name] || ['忍者修行']).map(talent => [talent]);
    const fields = metadata.split(' · ');
    const weapons = ['单手剑', '双手剑', '长柄武器', '法器', '弓', '迅刀', '长刃', '佩枪', '臂铠', '音感仪'];
    const element = fields.find(value => /^(风|岩|雷|草|水|火|冰|冷凝|热熔|导电|气动|衍射|湮灭)$/.test(value));
    const weapon = fields.find(value => weapons.includes(value));
    return [element ? [`${element}${key === 'wuwa' ? '共鸣' : '元素亲和'}`] : null, weapon ? [`${weapon}运用`] : null].filter(Boolean);
  }

  function scoreTier(score) {
    if (score >= 88) return 4;
    if (score >= 74) return 3;
    if (score >= 60) return 2;
    if (score >= 45) return 1;
    return 0;
  }

  function rankForScore(score) {
    return Math.max(1, Math.round(1200000000 * Math.pow(0.93, score)));
  }

  function normalizeStats(stats, seed) {
    const source = Array.isArray(stats) ? stats : [];
    const random = mulberry32((seed ^ 0x5f356495) >>> 0);
    return ATTRIBUTES.map((_, index) => {
      const value = Number(source[index]);
      if (Number.isFinite(value)) return Math.max(1, Math.min(100, Math.round(value)));
      return 30 + Math.floor(random() * 55);
    });
  }

  function normalizeTalents(talents) {
    if (!Array.isArray(talents)) return [];
    return talents.map(item => Array.isArray(item) ? [String(item[0] || ''), item[1] ? String(item[1]) : ''] : [String(item || ''), '']).filter(item => item[0]);
  }

  function buildPerson(options) {
    const stats = normalizeStats(options.stats, options.id);
    const talents = normalizeTalents(options.talents);
    const total = stats.reduce((sum, value) => sum + value, 0);
    return {
      id: options.id,
      age: 0,
      name: options.name,
      tier: options.tier,
      rarity: RARITIES[options.tier],
      score: total,
      origin: options.origin || options.work || '',
      attributes: stats.map((score, index) => ({ name: ATTRIBUTES[index], score, rank: rankForScore(score), tier: scoreTier(score) })),
      tags: [],
      wish: options.wish || null,
      wishId: null,
      wishKind: null,
      historical: null,
      life: null,
      remaining: null,
      maxAge: 0,
      birth: 0,
      month: 0,
      year: 0,
      nation: options.series || '东方',
      place: options.work || options.origin || '',
      era: '',
      role: options.role || '幻想乡居民',
      female: false,
      touhou: true,
      touhouStats: stats,
      touhouTalents: talents,
      touhouWork: options.work || options.origin || '',
      resident: options.resident || null,
      touhouPortrait: options.portrait || null,
      wikiUrl: options.wikiUrl || null,
      hasWikiArt: Boolean(options.hasWikiArt),
      portraitUrls: options.portraitUrls || [],
      artLinks: options.artLinks || []
    };
  }

  function characterPerson(index) {
    const entry = roster[index] || {};
    const tier = entry.rarity === 'UR' ? 4 : 3;
    return buildPerson({
      id: CHARACTER_BASE + index,
      name: entry.name || `东方角色 ${index + 1}`,
      tier,
      stats: entry.stats,
      talents: entry.talents,
      origin: `东方 Project · ${entry.work || '幻想乡'}`,
      work: entry.work || '幻想乡',
      role: '原作角色',
      portrait: entry.portrait || null,
      wikiUrl: entry.wikiUrl,
      hasWikiArt: entry.hasWikiArt
    });
  }

  function arknightsPerson(id) {
    const entry = arknightsRoster.get(id);
    return buildPerson({
      id, name: entry.name, tier: entry.rarity === 'UR' ? 4 : 3, stats: entry.stats,
      talents: entry.talents, work: `明日方舟 · ${entry.work}`, role: '原作干员', series: '明日方舟',
      wikiUrl: entry.wikiUrl, artLinks: entry.artLinks
    });
  }

  function genericPerson(id) {
    const legacyName = id < NAMED_GENERIC_BASE;
    const offset = id - (legacyName ? GENERIC_BASE : NAMED_GENERIC_BASE);
    const tier = Math.max(0, Math.min(GENERIC_TIERS - 1, Math.floor(offset / GENERIC_SLOTS)));
    const random = mulberry32((id ^ 0x9e3779b9) >>> 0);
    const district = districts[Math.floor(random() * districts.length)];
    const job = district.jobs[Math.floor(random() * district.jobs.length)];
    const name = legacyName ? district.names[Math.floor(random() * district.names.length)] : districtNames.get(district)[offset];
    const stats = ATTRIBUTES.map(() => Math.min(100, 22 + Math.floor(random() * 51) + tier * 12));
    return buildPerson({
      id,
      name,
      tier,
      stats,
      talents: [[job.talent]],
      origin: `东方 Project · ${district.name} · ${job.name}`,
      work: `${district.name} · ${job.name}`,
      role: job.name,
      resident: { world: '东方 Project', district: district.name },
      wish: job.stories[tier]
    });
  }

  function additionalResidentPerson(id, { world, names }) {
    const offset = id - world.residentBase;
    const tier = Math.floor(offset / GENERIC_SLOTS);
    const random = mulberry32((id ^ 0x9e3779b9) >>> 0);
    const district = world.district;
    const job = district.jobs[Math.floor(random() * district.jobs.length)];
    return buildPerson({
      id, tier, name: names[offset], series: world.name, role: job.name,
      work: `${world.name} · ${district.name} · ${job.name}`, wish: job.stories[tier],
      resident: { world: world.name, district: district.name },
      stats: ATTRIBUTES.map(() => 22 + Math.floor(random() * 51) + tier * 12),
      talents: [[job.talent]]
    });
  }

  const isGenericId = (id, base) => id >= base && id < base + GENERIC_SLOTS * GENERIC_TIERS;
  const animeResidentWorld = id => oneInAcgAnimePacks.get(`anime${Math.floor((id - 72000000000) / (GENERIC_SLOTS * GENERIC_TIERS))}`);
  const animeWorlds = [...oneInAcgAnimePacks.values()];
  const residentTalentPool = [
    '认路', '记账', '搬运', '烹饪', '缝补', '木工', '园艺', '观察',
    '传话', '算账', '修理', '急救', '酒量', '讨价还价', '驱虫', '照料动物',
    '整理', '抄写', '守夜', '驾车', '晾晒', '挑水', '生火', '辨向',
    '修补屋顶', '采买', '做点心', '看孩子', '清扫', '磨刀', '编织', '钓鱼',
    '摘菜', '摆摊', '照看店铺', '寻物'
  ];
  const animeResidentProfiles = {
    钢之炼金术师: ['亚美斯多利斯', '机械铠维修学徒', '车站行李员', '图书馆抄录员'],
    葬送的芙莉莲: ['北部诸国', '商队伙计', '药草采集者', '旅店招待'],
    银魂: ['歌舞伎町', '街边摊主', '快递送货员', '澡堂帮工'],
    全职猎人: ['友克鑫市', '拍卖场搬运工', '旅店接待员', '地图绘制学徒'],
    电锯人: ['东京', '便利店店员', '社区巡夜员', '咖啡店帮工'],
    进击的巨人: ['城墙内', '钟楼修理工', '粮仓记录员', '城门工匠'],
    航海王: ['海港小镇', '船厂学徒', '码头送货员', '航海图绘制员'],
    命运石之门: ['秋叶原', '电子零件店学徒', '二手电脑维修员', '咖啡店店员'],
    时光代理人: ['圭都', '照相馆冲印学徒', '报亭店员', '街巷快递员'],
    胆大党: ['郊外街区', '旧书店店员', '社区巡逻志愿者', '电器维修学徒']
  };

  function isId(id) {
    return Number.isInteger(id) && (
      (roster.length > 0 && id >= CHARACTER_BASE && id < CHARACTER_BASE + roster.length) ||
      arknightsRoster.has(id) || legendaryPairs.has(id) ||
      additionalCharacters.has(id) || additionalResidents.some(({ world }) => isGenericId(id, world.residentBase)) ||
      Boolean(animeResidentWorld(id)) || isGenericId(id, GENERIC_BASE) || isGenericId(id, NAMED_GENERIC_BASE)
    );
  }

  function personFor(id) {
    if (legendaryPairs.has(id)) {
      const { series = '东方', title, members, bio, art, credit, pid } = legendaryPairs.get(id);
      const work = `${series === '东方' ? '东方 Project' : series} · ${title}`;
      return {
        ...buildPerson({ id, name: members.length === 2 ? members.join(' × ') : title, tier: 4, series, work, role: '组合', wikiUrl: series === '东方' ? legendaryArtSource : null }),
        legendary: true,
        pairTitle: title,
        pairMembers: members,
        pairBio: bio,
        duoPortraits: series === '东方' ? members.map(name => oneInAcgTouhouPortraits[name]) : [],
        illustration: { path: `images/one-in-acg/lr/${art}`, credit, pid }
      };
    }
    if (roster.length > 0 && id >= CHARACTER_BASE && id < CHARACTER_BASE + roster.length) return characterPerson(id - CHARACTER_BASE);
    if (arknightsRoster.has(id)) return arknightsPerson(id);
    if (additionalCharacters.has(id)) return buildPerson({ id, ...additionalCharacters.get(id), role: '原作角色' });
    const animeWorld = animeResidentWorld(id);
    if (animeWorld) {
      const resident = genericPerson(NAMED_GENERIC_BASE + id - animeWorld.residentBase);
      const [district, ...jobs] = Object.hasOwn(animeResidentProfiles, animeWorld.name)
        ? animeResidentProfiles[animeWorld.name]
        : ['地方街区', '商店帮工', '街巷信使', '修理学徒'];
      const role = jobs[Math.floor(mulberry32(id >>> 0)() * jobs.length)];
      const work = `${animeWorld.name} · ${district} · ${role}`;
      const talentRandom = mulberry32((id ^ 0x6d2b79f5) >>> 0);
      const firstTalent = residentTalentPool[Math.floor(talentRandom() * residentTalentPool.length)];
      let secondTalent = residentTalentPool[Math.floor(talentRandom() * residentTalentPool.length)];
      if (secondTalent === firstTalent) secondTalent = residentTalentPool[(residentTalentPool.indexOf(firstTalent) + 1) % residentTalentPool.length];
      return {
        ...resident, id, role, nation: animeWorld.name, origin: work, place: work, touhouWork: work,
        wish: null, touhouTalents: [[firstTalent], [secondTalent]], resident: { world: animeWorld.name, district }
      };
    }
    if (isGenericId(id, GENERIC_BASE) || isGenericId(id, NAMED_GENERIC_BASE)) return genericPerson(id);
    const residents = additionalResidents.find(({ world }) => isGenericId(id, world.residentBase));
    if (residents) return additionalResidentPerson(id, residents);
    return null;
  }

  const legendarySeriesName = key => key === 'touhou' ? '东方'
    : key === 'arknights' ? '明日方舟'
    : oneInAcgAnimePacks.get(key)?.name ?? oneInAcgSeriesCards[key]?.name;
  const legendaryIds = series => [...legendaryPairs].filter(([, card]) =>
    series === 'all' || (card.series ?? '东方') === legendarySeriesName(series)).map(([id]) => id);

  function drawLegendary(save, series = 'all') {
    const owned = new Set(save.keys);
    const ids = legendaryIds(series);
    const fresh = ids.filter(id => !owned.has(`${id}:0:L`));
    const pool = fresh.length ? fresh : ids;
    return personFor(pool[Math.floor(Math.random() * pool.length)]);
  }

  function draw(save, famous = null, series = 'touhou', weights = null) {
    const owned = new Set(save && Array.isArray(save.keys) ? save.keys : []);
    const roll = Math.random() * 1000;
    let tier = 0;
    if (famous) tier = roll < famous.urChance * 1000 ? 4 : 3;
    else if (Array.isArray(weights) && weights.length) {
      const total = weights.reduce((sum, weight) => sum + Math.max(0, Number(weight) || 0), 0);
      if (total > 0) {
        let cursor = Math.random() * total;
        tier = weights.length - 1;
        for (let i = 0; i < weights.length; i++) {
          const weight = Math.max(0, Number(weights[i]) || 0);
          if ((cursor -= weight) < 0) { tier = i; break; }
        }
      }
    }
    else if (roll >= 999) tier = 4;
    else if (roll >= 995) tier = 3;
    else if (roll >= 970) tier = 2;
    else if (roll >= 800) tier = 1;
    if (tier >= 3) {
      const rarity = RARITIES[tier];
      const pool = series === 'all' || series === 'touhou' ? roster.flatMap((entry, index) => entry.rarity === rarity ? [CHARACTER_BASE + index] : []) : [];
      if (series === 'all' || series === 'arknights') {
        for (const [id, entry] of arknightsRoster) if (entry.rarity === rarity) pool.push(id);
      }
      if (series === 'all') {
        for (const levels of additionalRosters.values()) pool.push(...levels[rarity]);
      } else if (additionalRosters.has(series)) {
        pool.push(...additionalRosters.get(series)[rarity]);
      }
      if (!pool.length && oneInAcgAnimePacks.has(series)) {
        pool.push(...additionalRosters.get(series)[tier === 4 ? 'SSR' : 'UR']);
      }
      if (famous && !pool.length) throw new Error(`名人包缺少 ${RARITIES[tier]} 原作角色`);
      if (pool.length) {
        const fresh = pool.filter(id => !owned.has(`${id}:0`));
        const choices = fresh.length ? fresh : pool;
        return personFor(choices[Math.floor(Math.random() * choices.length)]);
      }
      tier = 2;
    }
    const residentWorld = series === 'all'
      ? [null, ...additionalResidents][Math.floor(Math.random() * (additionalResidents.length + 1))]
      : additionalResidents.find(world => world.key === series);
    const animeWorld = series === 'all' && Math.random() < .5
      ? animeWorlds[Math.floor(Math.random() * animeWorlds.length)]
      : oneInAcgAnimePacks.get(series);
    const residentBase = animeWorld?.residentBase ?? residentWorld?.world.residentBase ?? NAMED_GENERIC_BASE;
    for (let attempt = 0; attempt < 24; attempt++) {
      const slot = Math.floor(Math.random() * GENERIC_SLOTS);
      const id = residentBase + tier * GENERIC_SLOTS + slot;
      if (!owned.has(`${id}:0`) || attempt === 23) return personFor(id);
    }
    return personFor(residentBase);
  }

  function radarMarkup(stats) {
    const max = 100;
    const at = (axis, score) => {
      const [x, y] = RADAR_DIRECTIONS[axis];
      const radius = 58 * Math.max(0, Math.min(max, score)) / max;
      return [(120 + x * radius).toFixed(2), (80 + y * radius).toFixed(2)];
    };
    const ring = fraction => RADAR_DIRECTIONS.map((_, index) => at(index, max * fraction).join(',')).join(' ');
    const grids = [.25, .5, .75, 1].map(fraction => `<polygon class="radar-grid${fraction === 1 ? ' radar-limit' : ''}" points="${ring(fraction)}"/>`).join('');
    const axes = RADAR_DIRECTIONS.map((_, index) => {
      const [x, y] = at(index, max);
      return `<line class="radar-axis" x1="120" y1="80" x2="${x}" y2="${y}"/>`;
    }).join('');
    const values = RADAR_ORDER.map(index => stats[index]);
    const vertices = values.map((value, index) => at(index, value));
    const shape = `<polygon class="radar-shape" points="${vertices.map(vertex => vertex.join(',')).join(' ')}"/>`;
    const dots = vertices.map(([x, y], index) => `<circle class="radar-dot ${RARITIES[scoreTier(values[index])]}" cx="${x}" cy="${y}" r="2.8"/>`).join('');
    const labels = RADAR_ORDER.map((attributeIndex, index) => {
      const [x, y] = RADAR_LABELS[index];
      const tier = RARITIES[scoreTier(stats[attributeIndex])];
      return `<span class="radar-label ${tier}" data-attribute="${attributeIndex}" style="--label-x:${x}%;--label-y:${y}%"><span>${ATTRIBUTES[attributeIndex]}</span><span class="radar-readout"><b>${stats[attributeIndex]}</b></span></span>`;
    }).join('');
    return `<div class="attributes"><div class="radar" role="group" aria-label="六维属性雷达图"><svg viewBox="0 0 240 160" aria-hidden="true">${grids}${axes}${shape}${dots}</svg>${labels}</div></div>`;
  }

  function cardContent(person, options) {
    const stats = normalizeStats(person.touhouStats, person.id);
    const total = stats.reduce((sum, value) => sum + value, 0);
    const ranked = stats.map((value, index) => ({ name: ATTRIBUTES[index], value }));
    const top = ranked.reduce((best, item) => item.value > best.value ? item : best);
    const low = ranked.reduce((best, item) => item.value < best.value ? item : best);
    const grade = options.grade;
    const talents = normalizeTalents(person.touhouTalents);
    const tags = talents.map(([name, description]) => `<span class="ability-tag ${grade}"${description ? ` title="${escapeHtml(description)}"` : ''}><b>天赋</b><span>${escapeHtml(name)}</span></span>`).join('');
    const wish = person.wish ? `<p class="wish"><b>心愿</b>「${escapeHtml(person.wish)}」</p>` : '';
    const sourceLabel = person.nation === '明日方舟' ? 'PRTS 干员档案' :
      person.nation === '东方' ? (person.hasWikiArt ? 'THBWiki 立绘' : 'THBWiki 角色条目') : '角色条目';
    const source = person.wikiUrl
      ? `<a class="one-in-acg-source" href="${escapeHtml(person.wikiUrl)}" target="_blank" rel="noopener">资料 · ${sourceLabel}</a>`
      : '';
    const art = person.artLinks.map(({ url, label }, index) => `<a class="one-in-acg-source" href="${escapeHtml(url)}" target="_blank" rel="noopener">${label}${person.artLinks.length > 1 ? ` ${index + 1}` : ''}</a>`).join(' ');
    return `<div class="portrait"><canvas width="672" height="352" aria-hidden="true"></canvas>${options.editionBadge || ''}<div class="portrait-meta">${options.serial}</div></div>
    <div class="record"><div class="record-content">
      <div class="name-row"><span class="rarity name-grade ${grade}">${grade}</span><h2 id="personName" tabindex="-1">${escapeHtml(person.name)}</h2><span class="card-score" aria-label="六维总和 ${total}">${total}</span></div>
      <p class="origin">${escapeHtml(person.origin)}</p>
      <dl class="life">
        <div><dt>最高</dt><dd>${top.name} ${top.value}</dd></div>
        <div><dt>最低</dt><dd>${low.name} ${low.value}</dd></div>
        <div><dt>天赋</dt><dd>${talents.length} 项</dd></div>
      </dl>
      <div class="life-line" role="progressbar" aria-label="六维总评" aria-valuemin="0" aria-valuemax="600" aria-valuenow="${total}"><i style="width:${Math.min(100, total / 600 * 100).toFixed(2)}%"></i></div>
      ${radarMarkup(stats)}
      ${wish}
      <div class="tags-heading"><strong>天赋</strong></div>
      ${tags ? `<div class="tag-row">${tags}</div>` : '<p class="no-rare">没有记录天赋。</p>'}
      ${source} ${art}
    </div></div>`;
  }

  function drawBackdrop(ctx, width, height, person) {
    const random = mulberry32(((person.id || 1) ^ 0x41c64e6d) >>> 0);
    const base = ctx.createLinearGradient(0, 0, 0, height);
    base.addColorStop(0, '#262145');
    base.addColorStop(1, '#151127');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width / 2, height * .48, 0, width / 2, height * .48, height * .8);
    glow.addColorStop(0, 'rgba(120, 150, 255, .22)');
    glow.addColorStop(1, 'rgba(120, 150, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    const count = Math.round(width * height / 9000);
    for (let i = 0; i < count; i++) {
      const x = random() * width;
      const y = random() * height;
      const alpha = .15 + random() * .5;
      const radius = random() < .82 ? .6 + random() : 1.6 + random() * .8;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    const shade = ctx.createLinearGradient(0, height * .6, 0, height);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,.38)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }

  function drawGlyph(ctx, width, height, person) {
    const glyph = String(person.name || '？').trim().charAt(0) || '？';
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(height * .42)}px Georgia, "Songti SC", "SimSun", serif`;
    ctx.shadowColor = 'rgba(240, 201, 106, .45)';
    ctx.shadowBlur = height * .12;
    ctx.fillStyle = '#f0d08a';
    ctx.fillText(glyph, width / 2, height * .5);
    ctx.restore();
  }

  function drawResidentPortrait(ctx, width, height, person) {
    const random = mulberry32((person.id ^ 0x92bfc821) >>> 0);
    const pick = values => values[Math.floor(random() * values.length)];
    const [skin, shade] = pick([['#f5c69c', '#ca8a72'], ['#e9ab89', '#ae6e59'], ['#bb805e', '#855140'], ['#8f5b48', '#663c35']]);
    const hair = pick(['#27253d', '#49333a', '#693b35', '#a56b43', '#313d55', '#665a6b']);
    const palettes = [['#427376', '#263f54', '#97cbc0'], ['#8e5359', '#4c3049', '#e3a071'], ['#65759b', '#353a66', '#b8cee9'], ['#688055', '#394c3b', '#b5cb82'], ['#ae805e', '#644a43', '#f1cd92']];
    const [cloth, shadow, accent] = palettes[seriesCardNumber(person.resident.world) % palettes.length];
    const ink = '#222235';
    const scale = Math.max(1, Math.floor(Math.min(width / 44, height / 39)));
    const style = Math.floor(random() * 6);
    const variant = Math.floor(random() * 3);
    const dot = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };

    ctx.save();
    ctx.translate(Math.round((width - 40 * scale) / 2), Math.round((height - 38 * scale) / 2));
    ctx.scale(scale, scale);
    // A low-contrast scene behind the silhouette leaves the face readable at thumbnail size.
    ctx.globalAlpha = .32;
    dot(1, 9, 38, 25, shadow);
    dot(2, 13, 8, 21, cloth); dot(30, 16, 8, 18, cloth);
    dot(4, 16, 3, 5, accent); dot(32, 19, 3, 4, accent);
    dot(4, 28, 3, 2, accent); dot(33, 25, 3, 2, accent);
    ctx.globalAlpha = 1;
    if (person.tier === 2) {
      dot(7, 8, 1, 3, accent); dot(6, 9, 3, 1, accent);
      dot(32, 5, 1, 3, accent); dot(31, 6, 3, 1, accent);
    }

    if (style === 1 || style === 3) {
      dot(9, 13, 22, 16, ink); dot(10, 14, 20, 14, hair);
    }
    dot(7, 29, 26, 9, ink); dot(10, 27, 20, 8, ink); dot(4, 33, 32, 5, ink);
    dot(11, 29, 18, 9, cloth); dot(8, 31, 24, 7, cloth); dot(5, 35, 30, 3, shadow);
    dot(16, 25, 8, 5, shade); dot(17, 25, 6, 3, skin);
    dot(14, 29, 4, 2, accent); dot(22, 29, 4, 2, accent);
    dot(18, 31, 4, 7, shadow);

    dot(11, 9, 18, 16, ink); dot(13, 7, 14, 2, ink); dot(14, 25, 12, 2, ink);
    dot(13, 12, 14, 12, skin); dot(14, 24, 12, 2, shade);
    dot(10, 17, 3, 5, shade); dot(27, 17, 3, 5, shade);
    dot(11, 9, 18, 5, hair); dot(13, 8, 14, 4, hair);
    dot(12, 12, 3 + variant * 2, 5, hair); dot(25 - variant, 12, 3 + variant, 4, hair);
    if (style === 2) { dot(16, 5, 9, 3, hair); dot(19, 3, 5, 3, hair); }
    if (style === 4) { dot(10, 10, 20, 3, cloth); dot(13, 7, 14, 4, cloth); dot(11, 12, 18, 1, accent); }
    if (style === 5) { dot(15, 13, 5, 2, hair); dot(18, 15, 2, 2, hair); }
    dot(15, 17, 2, 3, ink); dot(23, 17, 2, 3, ink); dot(19, 20, 2, 1, shade);
    dot(18, 23, 4, 1, '#7e484d');
    if (style === 0) { dot(14, 18, 12, 1, ink); dot(14, 19, 4, 1, ink); dot(22, 19, 4, 1, ink); }
    if (person.tier >= 1) {
      const tool = seriesCardNumber(person.role) % 3;
      if (tool === 0) { dot(27, 29, 7, 9, ink); dot(28, 30, 5, 7, accent); dot(29, 31, 3, 1, shadow); }
      if (tool === 1) { dot(29, 27, 2, 11, '#a78569'); dot(28, 26, 4, 3, accent); }
      if (tool === 2) { dot(27, 32, 7, 6, ink); dot(28, 33, 5, 4, accent); dot(30, 33, 1, 4, shadow); }
    }
    ctx.restore();
  }

  function portraitSlot(src, canvas, person) {
    let slot = portraitCache.get(src);
    if (!slot) {
      slot = { state: 'loading', image: new Image(), waiters: new Map() };
      portraitCache.set(src, slot);
      const finish = state => {
        slot.state = state;
        for (const [waiting, waitingPerson] of slot.waiters) {
          if (waiting.isConnected) paintPortrait(waiting, waitingPerson);
        }
        slot.waiters.clear();
      };
      slot.image.onload = () => finish('ready');
      slot.image.onerror = () => finish('missing');
      slot.image.src = src;
    }
    if (slot.state === 'loading') slot.waiters.set(canvas, person);
    return slot;
  }

  function paintPortrait(canvas, person) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = canvas.width || 336;
    const height = canvas.height || 176;
    drawBackdrop(ctx, width, height, person);
    if (person.resident) {
      drawResidentPortrait(ctx, width, height, person);
      return;
    }
    if (person.illustration && canvas.isConnected) {
      const illustration = portraitSlot(person.illustration.path, canvas, person);
      if (illustration.state === 'ready') {
        const image = illustration.image;
        const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
        const artWidth = image.naturalWidth * scale, artHeight = image.naturalHeight * scale;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(image, (width - artWidth) / 2, (height - artHeight) / 2, artWidth, artHeight);
        return;
      }
    }
    const portraits = person.duoPortraits ?? (person.touhouPortrait ? [person.touhouPortrait] : []);
    if (portraits.length) {
      portraits.forEach((file, index) => {
        const slot = portraitSlot(touhouArtRoot + file, canvas, person);
        if (slot.state === 'ready') {
          const image = slot.image;
          let drawHeight = height * .94;
          let drawWidth = drawHeight * image.naturalWidth / image.naturalHeight;
          const column = width / portraits.length;
          if (drawWidth > column * .94) {
            drawWidth = column * .94;
            drawHeight = drawWidth * image.naturalHeight / image.naturalWidth;
          }
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(image, column * index + (column - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
        } else {
          if (portraits.length === 1) drawGlyph(ctx, width, height, person);
        }
      });
    } else {
      drawGlyph(ctx, width, height, person);
    }
  }

  function remotePortraitUrls(person) {
    if (person.portraitUrls?.length) return person.portraitUrls.slice();
    return person.artLinks.flatMap(({ url }) => {
      const link = new URL(url);
      if (link.hostname === 'prod-alicdn-community.kurobbs.com') return [link.href];
      const filePath = link.pathname.match(/^(\/w|\/ys)\/(?:%E6%96%87%E4%BB%B6%3A|%E6%96%87%E4%BB%B6:)(.+)$/i);
      if (filePath && link.hostname === 'prts.wiki') {
        const file = decodeURIComponent(filePath[2]);
        const folder = oneInAcgPrtsPortraitFolders[file];
        if (folder) return [`https://media.prts.wiki/${folder[0]}/${folder}/${encodeURIComponent(file.replaceAll(' ', '_'))}`];
      }
      if (filePath && link.hostname === 'wiki.biligame.com') {
        const [, base, file] = filePath;
        return [link.origin + base + '/Special:Redirect/file/' + file];
      }
      const narutoId = link.searchParams.get('c');
      if (link.hostname === 'naruto-game-sc.bn-ent.net' && /^chara\d+$/.test(narutoId ?? '')) {
        return [`${link.origin}/images/character/detail/${narutoId}/ill.png`, `${link.origin}/images/character/ico/${narutoId}.png`];
      }
      return [];
    });
  }

  function mountRemotePortrait(canvas, person) {
    const frame = canvas.parentElement;
    if (!frame || !frame.matches('.portrait, .thumb, .market-card-thumb, .community-card-thumb, .multi-thumb')) return;
    const urls = remotePortraitUrls(person);
    if (!urls.length) return;
    const image = document.createElement('img');
    image.className = 'remote-portrait';
    if (frame.matches('.multi-thumb')) image.loading = 'lazy';
    image.alt = '';
    image.hidden = true;
    image.decoding = 'async';
    image.addEventListener('load', () => {
      image.hidden = false;
      const ctx = canvas.getContext('2d');
      if (ctx) drawBackdrop(ctx, canvas.width, canvas.height, person);
    }, { once: true });
    image.addEventListener('error', () => {
      if (urls.length) image.src = urls.shift();
      else image.remove();
    });
    frame.append(image);
    image.src = urls.shift();
  }

  const brand = {
    title: 'One in ACG',
    number: 'One',
    rest: ' in ACG',
    tagline: '从各个作品的世界中，抽一位与你相遇'
  };
  const rulesTitle = '抽卡概率与说明';
  const rulesHtml = '<p>基础包概率随等级变化；未抽中 LR 时，系列包按 N 80%、R 17%、SR 2.5%、SSR 0.4%、UR 0.1% 抽取。基础包覆盖所有已接入系列，系列包限定一个作品。N／R／SR 为原创路人，SSR／UR 为原作角色。通用包与东方包每张有 0.01% 概率抽到独立 LR 双人卡，抽中后可在卡面下方翻面。</p><p>未抽中 LR 时，系列角色包必出原作角色，SSR 95%、UR 5%。名人包为 SSR 99%、UR 1%，黄金名人包覆盖所有已接入系列，SSR 95%、UR 5%。</p><p>每张卡抽出角色后，再决定卡面版本：闪卡 1%，错版卡 0.01%，常规卡 98.99%。LR 也适用，三个版本可以分别收藏。错版卡有独立编号。</p><p>原神和鸣潮按五、四星分为 UR 与 SSR。原神旅行者按空／荧和元素分别收录，鸣潮漂泊者按性别和属性分别收录。六维数值为本作初版设定，立绘出处可以从卡片及图鉴打开。</p><p>东方角色名录参考 <a href="https://thwiki.cc/官方角色列表/纯文字列表" target="_blank" rel="noopener">THBWiki</a>，像素肖像由 <a href="https://www.bilibili.com/video/BV1srNH6pEXi/" target="_blank" rel="noopener">苗库里</a> 绘制。明日方舟干员档案参考 <a href="https://prts.wiki/w/干员一览" target="_blank" rel="noopener">PRTS</a>。</p>';
  const attrNote = '六维评分 · 本作设定';
  const scoreTitle = '六维总和';
  const scoreNote = '六维评分 · 本作设定';

  const shopCardKeys = [...new Set([
    ...roster.flatMap((entry, index) => entry.rarity === 'UR' || entry.rarity === 'SSR' ? [`${CHARACTER_BASE + index}:0`] : []),
    ...[...arknightsRoster].filter(([, entry]) => entry.rarity === 'UR' || entry.rarity === 'SSR').map(([id]) => `${id}:0`),
    ...[...additionalCharacters].filter(([, entry]) => entry.tier >= 3).map(([id]) => `${id}:0`)
  ])];
  window.oneInAcgShopCards = shopCardKeys;

  window.oneInAcgIsId = isId;
  window.oneInAcgPerson = (id) => personFor(id);
  window.oneInAcg = { brand, draw, drawLegendary, hasLegendarySeries: series => legendaryIds(series).length > 0, isLegendaryId: id => legendaryPairs.has(id), cardContent, paintPortrait, mountRemotePortrait, rulesTitle, rulesHtml, attrNote, scoreTitle, scoreNote };

})();

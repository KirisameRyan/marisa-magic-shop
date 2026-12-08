// Names checked against THBWiki. Stats and talent descriptions are One in ACG design values.
// Stat order: 体质、智力、幸福、名气、相貌、运气。
const oneInAcgTouhouFeatured = [
  {
    id: 'cirno', name: '琪露诺', rarity: 'SSR', stats: [54, 34, 88, 49, 76, 63],
    talents: [['低温操控', '能让周围的水汽结冰。'], ['冰面活用', '会借冰面和冰块改变周围的活动空间。']]
  },
  {
    id: 'meiling', name: '红美铃', rarity: 'SSR', stats: [91, 59, 77, 51, 79, 55],
    talents: [['气的运用', '能调节自身的气，把它融入动作。'], ['武术基础', '擅长以步法和身法控制距离。']]
  },
  {
    id: 'patchouli', name: '帕秋莉·诺蕾姬', rarity: 'SSR', stats: [29, 97, 68, 63, 81, 47],
    talents: [['元素魔法', '能把不同属性的魔法组合使用。'], ['古籍研读', '擅长从旧书中整理有用的魔法知识。']]
  },
  {
    id: 'sakuya', name: '十六夜咲夜', rarity: 'SSR', stats: [73, 89, 71, 72, 88, 58],
    talents: [['时间操控', '能够改变自己与周围事物的时间进程。'], ['馆务调度', '能同时安排红魔馆的接待、清扫和日常事务。']]
  },
  {
    id: 'reimu', name: '博丽灵梦', rarity: 'UR', stats: [79, 75, 67, 95, 86, 91],
    talents: [['灵异直觉', '能凭直觉从异变中找到值得追查的线索。'], ['结界术', '擅长借助结界划定和保护一片空间。']]
  },
  {
    id: 'marisa', name: '雾雨魔理沙', rarity: 'UR', stats: [69, 93, 84, 83, 82, 74],
    talents: [['魔法研究', '喜欢亲手试验，把新发现整理成自己的魔法。'], ['扫帚飞行', '能骑扫帚在开阔地和林间快速移动。']]
  },
  {
    id: 'remilia', name: '蕾米莉亚·斯卡蕾特', rarity: 'UR', stats: [93, 82, 80, 91, 89, 85],
    talents: [['命运操纵', '传闻拥有影响命运的能力，具体作用很难验证。'], ['夜间行动', '身为吸血鬼，更适应入夜后的环境。']]
  },
  {
    id: 'flandre', name: '芙兰朵露·斯卡蕾特', rarity: 'UR', stats: [97, 67, 57, 58, 88, 46],
    talents: [['破坏能力', '能够抓住事物最脆弱的部位，使其从那里崩解。'], ['吸血鬼体质', '身体能力出众，生活习惯与人类不同。']]
  }
];

const oneInAcgTouhouFeaturedByName = new Map(oneInAcgTouhouFeatured.map(person => [person.name, person]));
const oneInAcgTouhouRoster = oneInAcgTouhouDirectory.map(([name, work, article, artFile, rarity, stats, talents]) => {
  const featured = oneInAcgTouhouFeaturedByName.get(name);
  const [wikiTitle, wikiSection] = (artFile ? `文件:${artFile}` : article || name).split('#');
  const wikiUrl = new URL('https://thwiki.cc/index.php');
  wikiUrl.searchParams.set('title', wikiTitle);
  if (wikiSection) wikiUrl.hash = wikiSection;
  return {
    id: featured?.id ?? `touhou:${name}`,
    name,
    work,
    rarity,
    portrait: oneInAcgTouhouPortraits[name],
    stats: featured?.stats ?? stats,
    talents: featured?.talents ?? talents.map(talent => [talent]),
    wikiUrl: wikiUrl.href,
    hasWikiArt: Boolean(artFile)
  };
});

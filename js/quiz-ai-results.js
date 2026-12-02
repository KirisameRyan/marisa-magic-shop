const quizAiPigImages = [
  "images/pigs/404猪.jpg",
  "images/pigs/black-pig.png",
  "images/pigs/black-white-pig.png",
  "images/pigs/crystal-pig.png",
  "images/pigs/demon-pig.png",
  "images/pigs/doll-pig.png",
  "images/pigs/explosive-pig.png",
  "images/pigs/heaven-pig.png",
  "images/pigs/human.png",
  "images/pigs/magic-pig.png",
  "images/pigs/mechanical-pig.png",
  "images/pigs/pig-ball.png",
  "images/pigs/pig-cat.png",
  "images/pigs/pig-human.png",
  "images/pigs/pig-stamp.png",
  "images/pigs/pig.png",
  "images/pigs/pork-skewer.png",
  "images/pigs/skeleton-pig.png",
  "images/pigs/snow-pig.png",
  "images/pigs/soul-pig.png",
  "images/pigs/wild-boar.png",
  "images/pigs/zhuge-liang.png",
  "images/pigs/zombie-pig.png",
  "images/pigs/佛猪.jpg",
  "images/pigs/大懒猪.jpg",
  "images/pigs/安卓猪.png",
  "images/pigs/抽搐猪.jpg",
  "images/pigs/滴泪猪.jpg",
  "images/pigs/烤猪.png",
  "images/pigs/爱丽丝·玛格特罗一头.jpg",
  "images/pigs/电锯猪，啵奇猪.png",
  "images/pigs/等我启动.jpg",
  "images/pigs/苯猪_1.png",
  "images/pigs/🐖！(OSU猪).jpg"
];

const quizAiEasterEggs = [
  {
    key: 'pig',
    name: '🐖🐖',
    label: '猪猪鉴定报告',
    finding: '系统打下两枚猪蹄印。证物库随机抽取了一张猪图，请当事猪自行认领。'
  },
  {
    key: 'cirno',
    name: '琪露诺 BAKA',
    label: '幻想乡最强认证',
    image: 'images/cirno/cirno04.webp',
    finding: '鉴定完毕。你的自信比答案先提交，系统授予你幻想乡最强的称号！'
  },
  {
    key: 'ceobe',
    name: '刻俄柏',
    label: '罗德岛食堂鉴定',
    image: 'images/quiz-ai/ceobe-th.jpg',
    finding: '答卷在食堂被截胡了。小刻从桌边探出脑袋：「你吃啥呢，给我掰点。」'
  },
  {
    key: 'aqua',
    name: '阿库娅',
    label: '水之女神认证',
    // https://www.bilibili.com/opus/522608785908153051
    image: 'images/quiz-ai/aqua-cry.jpg',
    finding: '女神认证通过。宴会技能已点满。至于为什么在哭，报告里没写。'
  }
];

function pickQuizAiResult(doubaoFinding) {
  const roll = Math.floor(Math.random() * 10);
  if (roll < 6) {
    return { key: 'doubao', name: '豆包！', image: 'images/quiz-ai/doubao.png', finding: doubaoFinding, isEasterEgg: false };
  }
  const egg = quizAiEasterEggs[roll - 6];
  return {
    ...egg,
    image: egg.image ?? quizAiPigImages[Math.floor(Math.random() * quizAiPigImages.length)],
    isEasterEgg: true
  };
}

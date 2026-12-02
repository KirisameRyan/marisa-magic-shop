const STREET_GUIDE=[
  ['#game-container header','看状态和天数','饥饿越高越危险，满 100 会饿晕。生命归零会结束本局。行动点每天恢复，探索和跨区移动都会消耗它。'],
  ['#event-actions button, #feedback-overlay:not(.hidden) #fb-title','探索当前街区','探索消耗 1 行动点。看清事件选项上的花费、成功率和装备要求，结算后点「继续」。Z 类遭遇必须先处理。行动点用完时，这里会变成「过夜」。'],
  ['.feed-heading','看街头记录','向上翻可回看对话和结果。回看时出现的「最新」能把你带回当前事件。文案逐行出现时，可用「立即显示」展开全文。'],
  ['#street-tools [onclick="openMarket()"]','打开市场','在这里买卖食物、药品和装备，也能花钱升级背包、手电筒和手套。'],
  ['#market-tabs','市场分类','吃喝、医疗、生活和杂货是常用品。地区货物用于倒卖和寄存。点「出售」卖物品，点「升级」强化已有装备。','shop-overlay',()=>openMarket('food')],
  ['#market-checkout','确认购买','点商品后才会出现结算。「−」「＋」调整数量，「最大」按现金和背包空位填入上限。按「购买」才扣钱，点「×」可以关掉市场。','shop-overlay',()=>{
    openMarket('food');
    $('shop-grid').querySelector('[data-item="baozi"]')?.click();
  }],
  ['#market-tabs [data-category="resale"]','出售与升级','选中物品后点「出售」才会换成现金。穿着的装备也能卖，卖后失去加成。升级要先拥有装备；例如背包初次升级 ¥10，多 1 格。','shop-overlay',()=>openMarket('resale')],
  ['#street-tools [onclick="openInventory()"]','打开背包','背包里可以清点物品、吃食物、用药和读书。手电筒放在背包里就能解锁暗处选项。'],
  ['#bagCount','看背包容量','基础背包有 10 格，同类物品每格最多叠 5 件。点击可用物品只消耗 1 件；旧货摊买到的书也在这里研读。','inv-overlay',openInventory],
  ['#street-tools [onclick="openProfile()"]','打开个人属性','这里能看智力、体魄、灵巧和幸运，以及等级、生命、行动点、装备和状态效果。'],
  ['#equipment-heading','换装与耐久','新装备进入衣柜。在「可更换装备」点「换上」。耐久归零会失去装备效果并降低幸运。「去市场出售装备」可以直接打开出售页。','profile-overlay',openProfile],
  ['#street-tools [onclick="openCityMap()"]','打开地图','下方「地图」和记录栏上的地名都能打开城市地图。先在图上选目的地，再点「前往」才会移动和扣行动点。'],
  ['.city-node[aria-current="location"]','认路和解锁地区','这里标着当前位置。初期可以去郊区、旧厂区和城乡结合部。流浪等级 2 解锁公园，4 解锁市中心。租住的郊区床位也会标在图上。','city-overlay',()=>openCityMap()],
  ['#street-work-button:not([hidden]), #street-tools:has(#street-work-button[hidden])','解锁生计','有了常驻工作，下方才会出现「生计」。回到工作地区，点「前往上工」再确认「开始上工」，每天能做一班。临时工作转常驻后会从探索池移出。'],
  ['#street-tools [onclick="openCityRest()"]','打开过夜','可以用完行动点再休息，也可以提前过夜。住宿选项随地区变化，确认前先比较价格、饥饿变化、生命恢复和风险。'],
  ['.city-rest-options .street-rest-option','选住处','露天总是可选，但容易饿或感冒。便利店、网吧、火车站各有条件。选定后查看结算，再点「进入下一天」，从这里出发。','city-overlay',openCityRest],
  ['#money-display','现金与自动存档','绿字表示获得现金或物品，红字表示失去。普通探索点「继续」后存档，途中刷新会回到探索前。回到开场可用「继续游戏」恢复本局。'],
  ['.street-guide-link','随时重看','街头记录右上角的「指南」可以再次播放。页顶和个人属性里都能切换浅色、深色。']
];

const STREET_GUIDE_SKIP='sv_inline_guide_seen_v1';
let streetGuidePage=0;
let streetGuideSteps=[];
let streetGuidePreview=null;
let streetGuideOpener=null;
let streetGuideMarket=null;
let streetGuideAutomatic=false;

function startTutorial(){
  finishStreetReveal();
  startGame();
  try{if(localStorage.getItem(STREET_GUIDE_SKIP)==='1') return;}catch{}
  openStreetGuide(true);
}

function openStreetGuide(automatic=false){
  if(!$('tut-overlay').classList.contains('hidden') || $('game-container').classList.contains('hidden')) return;
  streetGuideAutomatic=automatic;
  streetGuideOpener=document.activeElement;
  streetGuideMarket=marketCategory;
  streetGuideSteps=STREET_GUIDE.filter(([, , ,preview])=>!preview || streetFeedback.classList.contains('hidden'));
  $('game-container').inert=true;
  $('tut-overlay').classList.remove('hidden');
  showStreetGuidePage(0);
}

function closeStreetGuidePreview(){
  if(!streetGuidePreview) return;
  $(streetGuidePreview).inert=false;
  closeGear(streetGuidePreview);
  streetGuidePreview=null;
}

function showStreetGuidePage(index){
  const step=streetGuideSteps[index];
  if(!step) return;
  const [,title,description,preview,showPreview]=step;
  closeStreetGuidePreview();
  if(preview){
    showPreview();
    streetGuidePreview=preview;
    $(preview).inert=true;
  }
  streetGuidePage=index;
  $('tut-title').textContent=title;
  $('tut-desc').textContent=description;
  $('tut-progress').textContent=(index+1)+' / '+streetGuideSteps.length;
  $('tut-prev').disabled=index===0;
  $('tut-next').textContent=index===streetGuideSteps.length-1?'完成':'下一步';
  positionStreetGuide();
  $('tut-title').focus({preventScroll:true});
}

function positionStreetGuide(){
  if($('tut-overlay').classList.contains('hidden')) return;
  const step=streetGuideSteps[streetGuidePage];
  const target=Array.from(document.querySelectorAll(step[0])).find(node=>node.getClientRects().length);
  const spotlight=$('tut-spotlight');
  const popover=$('tut-popover');
  const width=document.documentElement.clientWidth;
  const height=document.documentElement.clientHeight;
  const bounds=target?.getBoundingClientRect();
  const shown=bounds && bounds.bottom>0 && bounds.top<height;
  const left=shown?Math.max(3,bounds.left-5):width/2;
  const right=shown?Math.min(width-3,bounds.right+5):left;
  const top=shown?Math.max(3,bounds.top-5):height/2;
  const bottom=shown?Math.min(height-3,bounds.bottom+5):top;
  Object.assign(spotlight.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px',borderWidth:shown?'':'0'});
  const card=popover.getBoundingClientRect();
  let cardLeft=Math.max(12,Math.min(width-card.width-12,(left+right-card.width)/2));
  let cardTop=bottom+10;
  if(cardTop+card.height>height-12) cardTop=top-card.height-10;
  if(cardTop<12){
    if(right+card.width+22<=width) cardLeft=right+10;
    else if(left-card.width>=22) cardLeft=left-card.width-10;
    cardTop=Math.max(12,Math.min(height-card.height-12,(top+bottom-card.height)/2));
  }
  Object.assign(popover.style,{left:cardLeft+'px',top:cardTop+'px'});
}

function nextStreetGuidePage(){
  if(streetGuidePage===streetGuideSteps.length-1) closeStreetGuide();
  else showStreetGuidePage(streetGuidePage+1);
}

function closeStreetGuide(){
  closeStreetGuidePreview();
  marketCategory=streetGuideMarket;
  $('tut-overlay').classList.add('hidden');
  $('game-container').inert=false;
  if(streetGuideAutomatic){
    try{localStorage.setItem(STREET_GUIDE_SKIP,'1');}catch{}
    $('event-actions').querySelector('button')?.focus();
  }else streetGuideOpener?.focus({preventScroll:true});
}

window.addEventListener('resize',positionStreetGuide);
window.addEventListener('scroll',positionStreetGuide,true);
$('tut-overlay').addEventListener('keydown',function(event){
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeStreetGuide();return;}
  if(event.key!=='Tab') return;
  const controls=Array.from(this.querySelectorAll('button:not(:disabled)'));
  const first=controls[0],last=controls.at(-1),focused=document.activeElement;
  if((event.shiftKey && (focused===first || !controls.includes(focused))) || (!event.shiftKey && focused===last)){
    event.preventDefault();
    (event.shiftKey?last:first)?.focus();
  }
});

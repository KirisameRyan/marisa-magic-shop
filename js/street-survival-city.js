const DAILY_ACTIONS = 6;
const CITY = {
  suburb: {name:'郊区', point:[125,328], icon:'house-chimney', level:0, note:'救助站和可以短租的床位。'},
  factory: {name:'旧厂区', point:[226,120], icon:'industry', level:0, note:'废旧厂房和二手工装货源。'},
  fringe: {name:'城乡结合部', point:[377,307], icon:'store', level:0, note:'早市、网吧和旧货摊聚在这片街区。'},
  park: {name:'公园', point:[528,125], icon:'tree', level:2, note:'沿河公园连着步道和桥下空地。'},
  center: {name:'市中心', point:[654,299], icon:'city', level:4, note:'商场和地铁站。基础物资贵约两成。'}
};
const CITY_ROADS = [
  ['suburb','factory',[[120,255],[147,183],[186,146]]],
  ['factory','fringe',[[285,150],[315,228],[347,252]]],
  ['factory','park',[[318,89],[421,100],[460,119]]],
  ['fringe','park',[[427,265],[451,209],[487,163]]],
  ['fringe','center',[[456,331],[548,336],[611,321]]],
  ['park','center',[[605,144],[630,202],[640,258]]]
];
const STREET_SLEEP = {
  suburb:'救助站门廊', factory:'工棚外', fringe:'公交站', center:'商场外的长椅', park:'公园长椅'
};
const WORKWEAR = {id:'workwear',t:'二手工装'};

function cityTradeMarkup(){
  const price=[7,5,6][(S.day-1)%3];
  const carried=S.items.filter(item=>item.id===WORKWEAR.id).length;
  const supply=Math.max(0,4-S.boughtWorkwear);
  const demand=Math.max(0,3-S.soldWorkwear);
  const control=(label,action,allowed)=>'<button type="button" class="btn-game btn-ghost" data-trade="'+action+'" '+(allowed?'':'disabled')+'>'+label+'</button>';
  return '<section class="city-trade">'+itemIcon(WORKWEAR.id)+'<h3>二手工装</h3><p>随身 '+carried+' 件 · 寄存 '+S.storedWorkwear+' 件</p>'+
    '<p>旧厂区卖出 ¥4 / 件 · 今日剩 '+supply+' 件</p>'+
    '<p>城乡结合部早市回收 ¥'+price+' / 件 · 今日还能收 '+demand+' 件</p>'+
    '<div class="city-rest-options">'+control('买 1 件 · ¥4','buy',S.area==='factory'&&supply>0&&S.money>=4&&bagSpaceFor(WORKWEAR.id)>0)+
    control('卖 1 件 · ¥'+price,'sell',S.area==='fringe'&&demand>0&&carried>0)+
    (S.area==='suburb'?control('存 1 件','store',cityRentActive()&&carried>0&&S.storedWorkwear<10)+
    control('取 1 件','retrieve',S.storedWorkwear>0&&bagSpaceFor(WORKWEAR.id)>0):'')+
    '</div><small>到对应街区才能交易。郊区床位可存 10 件，退租后仍可到前台取货。</small></section>';
}

$('shop-grid').addEventListener('click',function(event){
  const button=event.target.closest('[data-trade]');
  if(!button || button.disabled) return;
  const action=button.dataset.trade;
  const index=S.items.findIndex(item=>item.id===WORKWEAR.id);
  let receipt;
  if(action==='buy' && S.area==='factory' && S.boughtWorkwear<4 && S.money>=4 && bagSpaceFor(WORKWEAR.id)>0){
    S.money=roundStreetMoney(S.money-4);S.boughtWorkwear++;S.items.push(WORKWEAR);receipt='二手工装 ×1 已入包 · 已付 ¥4';
  }else if(action==='sell' && S.area==='fringe' && S.soldWorkwear<3 && index>=0){
    const price=[7,5,6][(S.day-1)%3];
    S.items.splice(index,1);S.soldWorkwear++;gainMoney(price);receipt='卖出二手工装 ×1 · 收入 ¥'+price;
  }else if(action==='store' && S.area==='suburb' && cityRentActive() && S.storedWorkwear<10 && index>=0){
    S.items.splice(index,1);S.storedWorkwear++;receipt='已存入 1 件二手工装';
  }else if(action==='retrieve' && S.area==='suburb' && S.storedWorkwear>0 && bagSpaceFor(WORKWEAR.id)>0){
    S.storedWorkwear--;S.items.push(WORKWEAR);receipt='已取回 1 件二手工装';
  }else return;
  hud();renderMarket();showMarketReceipt(receipt,action==='buy'?4:0);
  $('shop-grid').querySelector('[data-trade="'+action+'"]:not(:disabled)')?.focus();
});

function cityAreaName(){return CITY[S.area].name}
function cityRentActive(){return S.day<S.rentUntil}
function cityAreaUnlocked(area){return survivalLevel()>=CITY[area].level}

function cityRoute(destination) {
  if(!cityAreaUnlocked(destination)) return [];
  const queue=[[S.area]], visited=new Set([S.area]);
  for(const route of queue){
    const area=route.at(-1);
    if(area===destination) return route;
    for(const [from,to] of CITY_ROADS){
      const next=from===area?to:to===area?from:null;
      if(next && !visited.has(next) && cityAreaUnlocked(next)){
        visited.add(next);queue.push([...route,next]);
      }
    }
  }
  return [];
}

function cityTravelCost(route) {
  return route.length?Math.ceil((route.length-1)/(S.passiveItems.includes('bike')?2:1)):Infinity;
}

function citySupplyPrice(price){return S.area==='center'?Math.ceil(price*1.2):price}

function renderCity(){
  finishStreetReveal();
  $('event-card').innerHTML='<div class="feed-meta">'+streetTime()+'</div><h2 class="event-title">'+cityAreaName()+'</h2><p class="event-copy">'+CITY[S.area].note+'</p>';
  $('event-actions').innerHTML=S.ap>0
    ? '<button type="button" class="btn-game btn-gold" onclick="exploreCity()">探索 · 1 行动点</button>'
    : '<button type="button" class="btn-game btn-gold" onclick="openCityRest()">行动点已用完 · 过夜</button>';
  hud();
  scrollStreetFeed();
}

function exploreCity(){
  if(S.ap<1 || !S.alive || !streetFeedback.classList.contains('hidden')) return;
  S.ap--;
  for(const [slot] of EQUIPMENT_SLOTS){
    const item=equippedStreetClothing(slot);
    if(item && item.durability>0) item.durability--;
  }
  if(S.area==='factory' && S.story.done.H01 && !S.story.done.H02){
    queueStreetStory('H02');resumeCity();return;
  }
  startStreetEvent(rollStreetEvent());
}

function resumeCity(){
  if(S.hp<=0){die();return}
  if(S.hunger>=100){hungerFaint();return}
  if(S.story.queue.length || S.pendingNight) saveStreetRun();
  if(showNextStreetStory()) return;
  if(S.pendingNight){showSavedStreetNight();return;}
  renderCity();
}

function openCityMap(destination=S.area){
  if(!S.alive || !streetFeedback.classList.contains('hidden') || !Object.hasOwn(CITY,destination)) return;
  const area=CITY[destination];
  const unlocked=cityAreaUnlocked(destination);
  const route=cityRoute(destination);
  const cost=cityTravelCost(route);
  const [mapWidth,mapHeight]=CITY_MAP_SIZE;
  $('city-title').textContent='城市地图';
  $('city-panel').innerHTML='<div class="city-map"><canvas aria-hidden="true"></canvas>'+Object.entries(CITY).map(function([id,point]){
    const locked=!cityAreaUnlocked(id);
    const here=S.area===id;
    const home=id==='suburb' && cityRentActive();
    return '<button type="button" class="city-node'+(locked?' city-node-locked':'')+(here?' city-node-current':'')+
      '" style="left:'+point.point[0]/mapWidth*100+'%;top:'+point.point[1]/mapHeight*100+'%" onclick="openCityMap(\''+id+'\')" aria-pressed="'+(destination===id)+'"'+(here?' aria-current="location"':'')+'>'+
      '<span class="city-pin"><i class="fa-solid fa-'+point.icon+'" aria-hidden="true"></i>'+(locked?'<i class="fa-solid fa-lock city-pin-status" aria-hidden="true"></i>':home?'<i class="fa-solid fa-house city-pin-status" aria-hidden="true"></i>':'')+'</span>'+
      '<strong>'+point.name+'</strong>'+(here?'<small>当前位置</small>':locked?'<small>Lv. '+point.level+' 解锁</small>':home?'<small>住址</small>':'')+'</button>';
  }).join('')+'</div><div class="city-destination"><strong>'+area.name+'</strong><p>'+area.note+'</p>'+
    (!unlocked?'<p class="city-lock-note"><i class="fa-solid fa-lock" aria-hidden="true"></i> 流浪熟练度 Lv. '+area.level+' 解锁 · 当前 Lv. '+survivalLevel()+'</p>':'')+
    (unlocked&&cost?'<button type="button" class="btn-game btn-gold" '+(cost>S.ap?'disabled':'onclick="travelCity(\''+destination+'\')"')+'>'+
      (cost>S.ap?'行动点不足 · 需要 '+cost+' 点':'前往 · '+cost+' 行动点')+'</button>':unlocked?'<small>你已在这里</small>':'')+'</div>';
  drawCityMap($('city-panel').querySelector('canvas'),route);
  openGear('city-overlay');
  $('city-panel').querySelector('[aria-pressed="true"]').focus();
}

function travelCity(destination){
  if(!S.alive || !streetFeedback.classList.contains('hidden') || !Object.hasOwn(CITY,destination)) return;
  if(!cityAreaUnlocked(destination)) return;
  const cost=cityTravelCost(cityRoute(destination));
  if(!cost || cost>S.ap) return;
  S.ap-=cost;
  S.area=destination;
  closeGear('city-overlay');
  queueStreetArrival();
  resumeCity();
}

function streetRestOptions(){
  const options=[{id:'outdoor',name:'露天 · '+STREET_SLEEP[S.area],hunger:15,hp:0,price:0,
    note:'你在'+STREET_SLEEP[S.area]+'露天过了一夜。',
    coldRisk:S.cold?0:streetConditionRisk(Math.max(5,Math.min(55,30-streetAttribute('physique')-streetLuck())))}];
  if(['center','factory'].includes(S.area)){
    options.push({id:'store',name:'24 小时便利店',hunger:10,hp:0,price:0,note:'你在便利店的休息区坐到天亮。'});
  }
  if(['factory','fringe','center'].includes(S.area)){
    options.push({id:'netbar',name:'网吧包夜',hunger:5,hp:5,price:10,note:'你付了网费，在椅背上靠了一夜。'});
  }
  if(['suburb','center'].includes(S.area)){
    options.push({id:'station',name:'火车站凑活一夜',hunger:5,hp:0,price:0,
      note:'你在火车站凑活了一夜。',policeRisk:Math.max(5,Math.min(25,20-streetLuck()))});
  }
  if(S.area==='suburb'){
    options.push(cityRentActive()?
      {id:'bed',name:'回租住的床位',hunger:6,hp:8,price:0,note:'你回到租住的床位，关上门歇了一晚。'}:
      {id:'rent',name:'租三晚床位',hunger:6,hp:8,price:24,note:'你付了三晚的床位钱，在郊区住下。'});
  }
  if(S.area==='fringe' && S.items.some(item=>item.id==='hotel')){
    options.push({id:'hotel',name:'用酒店代金券',hunger:-4,hp:12,price:0,note:'你把代金券递给旅店前台，在有热水的房间歇了一晚。'});
  }
  if(S.tempBed?.day===S.day && !S.tempBed.used && S.tempBed.area===S.area){
    options.push({id:'tempBed',name:'使用预订的临时床位',hunger:6,hp:8,price:0,note:'你赶回了预订的床位，踏实睡了一夜。'});
  }
  return options;
}

function openCityRest(){
  if(!S.alive || !streetFeedback.classList.contains('hidden')) return;
  const options=streetRestOptions().map(option=>{
    const details=[option.price?'¥'+option.price:option.id==='hotel'?'代金券 ×1':option.id==='tempBed'?'已付 ¥6':'免费',
      '饥饿 '+(option.hunger<0?'−':'+')+Math.abs(option.hunger)];
    if(option.hp) details.push('生命 +'+option.hp);
    if(option.coldRisk) details.push(option.coldRisk+'% 感冒');
    if(option.policeRisk) details.push(option.policeRisk+'% 被查 · 次日行动点 −1');
    return '<button type="button" class="btn-game btn-ghost street-rest-option" onclick="restCity(\''+option.id+'\')" '+
      (S.money<option.price?'disabled':'')+'><strong>'+option.name+'</strong><small>'+details.join(' · ')+'</small></button>';
  }).join('');
  $('city-title').textContent='在'+cityAreaName()+'过夜';
  $('city-panel').innerHTML='<p class="gear-help">过夜结束今天。明天从这里出发，当日行动点上限为 '+streetActionLimit()+'。</p>'+
    (cityRentActive()?'<p class="gear-help">郊区床位还剩 '+(S.rentUntil-S.day)+' 晚，今天睡在别处也会计入租期。</p>':'')+
    (S.tempBed?.day===S.day && S.tempBed.area!==S.area?'<p class="gear-help">今晚的临时床位在'+CITY[S.tempBed.area].name+'，回到当地后才能使用。</p>':'')+
    '<div class="city-rest-options">'+options+'</div>';
  openGear('city-overlay');
}

function restCity(mode){
  if($('city-overlay').classList.contains('hidden') || !S.alive || !streetFeedback.classList.contains('hidden')) return;
  const option=streetRestOptions().find(place=>place.id===mode);
  if(!option || S.money<option.price) return;
  closeGear('city-overlay');
  S.money=roundStreetMoney(S.money-option.price);
  if(mode==='rent') S.rentUntil=S.day+3;
  if(mode==='hotel') S.items.splice(S.items.findIndex(item=>item.id==='hotel'),1);
  if(mode==='tempBed') S.tempBed.used=true;
  const notes=[option.note];
  if(option.coldRisk && Math.random()*100<option.coldRisk){
    S.cold=true;
    notes.push('你醒来时一直打喷嚏。感冒期间，每日行动点上限 −1。');
  }
  if(option.policeRisk && Math.random()*100<option.policeRisk){
    S.stationDelay=true;
    notes.push('夜里警察来查身份，你被叫去问了很久。次日行动点 −1。');
  }
  nightSummary(option,notes);
}

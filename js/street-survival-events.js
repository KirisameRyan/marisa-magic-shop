const CLOTHING = {
  casual:{slot:'top', name:'常服', max:10, icon:'shirt', note:'日常衣服，无额外加成。'},
  trousers:{slot:'legs', name:'普通长裤', max:20, icon:'scissors', note:'日常长裤，无额外加成。'},
  sneakers:{slot:'feet', name:'旧运动鞋', max:20, icon:'shoe-prints', note:'日常鞋子，无额外加成。'},
  volunteer:{slot:'top', name:'志愿者马甲', max:24, icon:'vest', note:'耐久大于 0 时，Z 类遭遇判定幸运 +10。'},
  suit:{slot:'top', name:'工作服', max:28, icon:'user-tie', note:'结实耐穿。'},
  jacket:{slot:'top', name:'冲锋衣', max:36, icon:'cloud-rain', note:'更耐磨损。'},
  coat:{slot:'top', name:'大衣', max:10, icon:'shirt', note:'背包上限 +2 格。', bagBonus:2},
  starterWorkTop:{slot:'top', name:'工装上衣', max:20, icon:'shirt', note:'工装套装。'},
  starterWorkPants:{slot:'legs', name:'工装长裤', max:20, icon:'scissors', note:'工装套装。'},
  starterWorkShoes:{slot:'feet', name:'工装鞋', max:20, icon:'shoe-prints', note:'工装套装。'},
  heirloomJade:{slot:'accessory', name:'传家玉佩', max:30, icon:'gem', note:'幸运 +5。', luckBonus:5},
  utilityGloves:{slot:'hands',name:'劳保手套',max:15,icon:'mitten',note:'可在市场加固。'},
  luckyKnot:{slot:'accessory',name:'红绳铜钱',max:24,icon:'coins',note:'完好时幸运 +3。',luckBonus:3,resale:8},
  luckyCharm:{slot:'accessory',name:'平安牌',max:20,icon:'shield-halved',note:'完好时，Z 类遭遇的每次受伤有 15% 概率免除。',damageGuard:15,resale:12},
  silverPin:{slot:'accessory',name:'银别针',max:30,icon:'gem',note:'没有属性加成，回收价为 ¥45。',resale:45},
  factoryBadge:{slot:'accessory',name:'旧厂工牌',max:30,icon:'id-badge',note:'磨旧的工牌，背面写着一串工号。',resale:6}
};

const EQUIPMENT_SLOTS = [
  ['top','衣服','shirt'], ['legs','裤子','scissors'], ['feet','鞋子','shoe-prints'],
  ['hands','手套','mitten'], ['head','帽子','hat-cowboy'], ['accessory','饰品','gem']
];

const EVENT_FOOD = {
  bread:{id:'bread',t:'面包',use:function(state){state.hunger-=8}},
  strips:{id:'strips',t:'辣条',use:function(state){state.hunger-=5}},
  knuckle:{id:'knuckle',t:'大肘子',use:function(state){state.hunger-=15}}
};
const STREET_APPLE={id:'apple',t:'苹果',resale:1,use(state){state.hunger-=4}};
const STREET_BOTTLE={id:'bottle',t:'塑料瓶',resale:0.1};
const WEDDING_INTELLIGENCE = 14;
const LOOT_HOLIDAYS = new Set(['1-1','2-14','5-1','10-1','12-25']);
let activeStreetEvent = null;

function resetStreetEvents(talentGear=[]){
  activeStreetEvent=null;
  S.clothes=[];
  S.equipment={};
  const starterGear={top:'casual',legs:'trousers',feet:'sneakers'};
  for(const id of talentGear) starterGear[CLOTHING[id].slot]=id;
  for(const id of Object.values(starterGear)) addStreetClothing(id,true);
  S.calendarStart=new Date();
}

function addStreetClothing(id,equip=false){
  if(!S.clothes.some(item=>item.id===id)){
    S.clothes.push({id,durability:CLOTHING[id].max});
  }
  if(equip) S.equipment[CLOTHING[id].slot]=id;
}

function equippedStreetClothing(slot){
  return S.clothes.find(item=>item.id===S.equipment[slot]);
}

function streetGearLevel(id){return S.gearUpgrades[id] || 0;}
function streetClothingMax(id){return CLOTHING[id].max+(CLOTHING[id].slot==='hands'?streetGearLevel(id)*3:0);}

function hasWornStreetEquipment(){
  return EQUIPMENT_SLOTS.some(([slot])=>equippedStreetClothing(slot)?.durability===0);
}

function survivalLevel(){return Math.min(10,Math.floor(S.survivalXp/3))}
function streetAttribute(id){
  return S[id]+EQUIPMENT_SLOTS.reduce((bonus,[slot])=>{
    const item=equippedStreetClothing(slot);
    return bonus+(item?.durability>0?(CLOTHING[item.id].stats?.[id] || 0):0);
  },0);
}
function streetIntelligence(){return streetAttribute('intelligence')+survivalLevel()}
function streetLuck(category){
  const top=equippedStreetClothing('top');
  const accessory=equippedStreetClothing('accessory');
  const accessoryBonus=accessory?.durability>0?(CLOTHING[accessory.id].luckBonus || 0):0;
  const volunteerBonus=category==='Z'&&top?.id==='volunteer'&&top.durability>0?10:0;
  return Math.max(0,streetAttribute('luck')-(hasWornStreetEquipment()?5:0)+accessoryBonus+volunteerBonus);
}

function streetAdjust(hunger=0,hp=0){
  S.hunger=Math.max(0,Math.min(100,S.hunger+hunger));
  S.hp=Math.max(0,Math.min(S.hpMax,S.hp+hp));
}

function streetEat(amount){
  const recovery=Math.max(0,amount-(S.dysentery?1:0));
  streetAdjust(-recovery);
  return recovery;
}

function lootHoliday(){
  const date=new Date(S.calendarStart);
  date.setDate(date.getDate()+S.day-1);
  return LOOT_HOLIDAYS.has((date.getMonth()+1)+'-'+date.getDate());
}

function stashEventItem(item,quantity=1){
  const taken=Math.min(quantity,bagSpaceFor(item.id));
  for(let i=0;i<taken;i++) S.items.push(item);
  const received=taken?'获得'+item.t+(quantity>1?' ×'+taken:'')+'。':'';
  return received+(taken<quantity?'背包放不下，留下'+(quantity-taken)+'件'+item.t+'。':'');
}

function garbageReward(){
  const rare=Math.max(1,Math.min(25,2+(streetLuck()-10)*.5+(lootHoliday()?8:0)));
  const roll=Math.random()*100;
  if(roll<rare) return stashEventItem(SHOP.find(item=>item.id==='medkit'));
  if(roll>=rare+52) return '这一回什么也没摸到。';
  const kind=Math.floor(Math.random()*5);
  if(kind===0){
    const coins=Math.floor(Math.random()*11);
    if(!coins) return '翻到一张空收据，底下没有零钱。';
    gainMoney(coins);
    return '捡到 '+coins+' 元。';
  }
  const item=[null,SHOP.find(product=>product.id==='water'),EVENT_FOOD.bread,EVENT_FOOD.strips,STREET_BOTTLE][kind];
  return stashEventItem(item);
}

function laundryChance(){return Math.max(15,Math.min(95,55+(streetLuck()-10)*3))}

const STREET_EVENTS = [
  {id:'X01', name:'热心粥铺', text:'街角有一家粥铺，我走了过去。\n老板看我穿得寒酸，以为我是乞丐，给了我一碗粥。',
    settle(){return '喝下一碗粥 · 饥饿 −'+streetEat(12)+'。'}},
  {id:'X02', name:'赠送棉被', text:'一个好心老大妈昨晚看见你穿得单薄，怕你受冷，又来找你。',
    settle(){
      if(S.blanketGifted){gainMoney(10);return '她认出你来，递给你 10 元。'}
      S.blanketGifted=true;
      if(!S.passiveItems.includes('blanket')) S.passiveItems.push('blanket');
      gainMoney(5);
      return '收到一床厚棉被和 5 元。厚棉被每晚恢复 2 点生命。';
    }},
  {id:'X03',name:'翻垃圾桶',decline:'不翻了',text:'你看到有老人在翻垃圾桶，就凑了过去。',onEnter(){
    return lootHoliday()?'今天是节日，翻到稀有物品的机会更高。':'';
  }, choices(state){
    return [{label:(state.attempts?'再掏一回':'掏一回')+' · '+(3-state.attempts)+' 次可用'+(state.attempts?'':' · 饥饿 +5'),run(){
      if(!state.attempts) streetAdjust(5);
      state.attempts++;
      eventOutcome('第 '+state.attempts+' 回：'+garbageReward());
      if(state.attempts===3) state.done=true;
    }}];
  }},
  {id:'X04',name:'婚宴蹭吃喝',decline:'起身走开',text:'有人新婚，正在大摆筵席。你凑了过去，找了个空地方坐下。\n桌上的肘子和鱼肉，看得你馋涎欲滴。',
    choices(state){
      const risk=(state.attempts+1)*20;
      return [
        {label:'埋头干饭 · '+risk+'% 被赶走',run(){
          state.attempts++;
          if(Math.random()*100<risk){
            state.done=true;
            eventOutcome('“哪来的流浪汉，快给他赶走！”你被保安撵出去了。');
          }else{
            eventOutcome('你赶紧吃下几口 · 饥饿 −'+streetEat(5)+'。');
          }
        }},
        {label:'说点好话',reason:state.attempts?'已经动筷':streetIntelligence()<WEDDING_INTELLIGENCE?'需要智力 '+WEDDING_INTELLIGENCE:'',
          run(){
            const recovery=streetEat(20);gainMoney(50);state.done=true;
            eventOutcome('你给新人念了一段祝词。他们留你饱餐一顿 · 饥饿 −'+recovery+'，现金 +50 元。'+stashEventItem(EVENT_FOOD.knuckle));
          }}
      ];
    }},
  {id:'X05',name:'快餐店吃剩饭',text:'街角有一家麦当当。金拱门和汉堡的香气把你引了进去。\n恰好有个女学生吃完起身，桌上还剩汉堡和鸡翅。你风卷残云地吃了下去。',
    settle(){return '吃下剩饭 · 饥饿 −'+streetEat(5+Math.floor(Math.random()*6))+'。'}},
  {id:'X06',name:'卫生间洗澡',text:'你恰好找到一间公共卫生间，趁着没人，洗了个澡。\n出来时觉得浑身清爽，连霉运都像被冲走了。',
    settle(){streetAdjust(10,5);S.luck++;return '洗过澡 · 饥饿 +10，生命 +5，基础幸运 +1。'}},
  {id:'X07',name:'志愿者马甲',text:'一群志愿者从前面走过。地上掉了一包衣服，你捡起来一看，是他们的马甲。',
    choices(state){
      return [
        {label:'还回去 · +15 元',run(){gainMoney(15);state.done=true;eventOutcome('你把衣服送了回去。他们道了谢，给你 15 元。')}},
        {label:'穿上志愿者马甲',reason:S.volunteerGifted?'本局已领取':'',run(){
          addStreetClothing('volunteer',true);S.volunteerGifted=true;state.done=true;
          eventOutcome('已获得并穿上志愿者马甲。耐久大于 0 时，Z 类遭遇判定幸运 +10。');
        }}
      ];
    }},
  {id:'X08',name:'酒店洗衣服',decline:'改天再洗',text:'你听说街边这家酒店有自助洗衣房，决定进去找找洗衣服的机会。',
    choices(state){
      const chance=laundryChance();
      return [{label:'洗衣服 · '+chance+'% 成功',run(){
        state.done=true;
        if(Math.random()*100<chance){
          for(const outfit of S.clothes) outfit.durability=streetClothingMax(outfit.id);
          eventOutcome('衣服都洗好了 · 所有装备耐久恢复满。');
        }else eventOutcome('有人发现你进了洗衣房，把你请了出去。衣服没洗成。');
      }}];
    }}
];

function eventOutcome(text){
  const line=document.createElement('p');
  line.textContent=text;
  $('explore-outcomes').append(line);
}

function renderStreetEventActions(){
  const state=activeStreetEvent;
  const choices=state.done?[]:state.event.choices(state);
  if(!state.done && state.event.decline){
    choices.push({label:state.event.decline,run(){
      state.done=true;
      eventOutcome(state.event.decline+'。');
    }});
  }
  state.choices=choices;
  const controls=$('explore-choices');
  controls.classList.toggle('special-shelf',!state.done && state.event.shelf===true);
  controls.innerHTML=(state.done?'':state.event.controls?.(state) || '')+choices.map(function(choice,index){
    return '<button type="button" class="btn-game btn-ghost" data-explore-choice="'+index+'" '+(choice.reason?'disabled':'')+'>'+
      esc(choice.label)+(choice.reason?' · '+esc(choice.reason):'')+
      (choice.details?'<small>'+esc(choice.details)+'</small>':'')+'</button>';
  }).join('')+(state.done?'<button type="button" class="btn-game btn-gold" data-explore-choice="finish">继续</button>':'');
  hud();
}

function startStreetEvent(event,fromExploration=true){
  const category=event.id[0];
  const label={Z:'遭遇',X:'幸运',W:'工作',T:'特殊',H:'主线',C:'支线'}[category];
  openStreetFeedback(category+' · '+label);
  streetFeedback.dataset.eventCategory=category.toLowerCase();
  activeStreetEvent={event,fromExploration,attempts:0,done:!!event.settle};
  $('fb-title').textContent=event.id+' '+event.name;
  $('fb-stats').style.display='none';
  $('fb-primary').classList.add('hidden');
  $('fb-restart').classList.add('hidden');
  const extra=event.settle?event.settle():event.onEnter?.();
  $('fb-message').innerHTML='<div class="street-lines">'+streetSentenceMarkup(event.text+(extra?'\n'+extra:''))+
    '</div><div class="explore-outcomes" id="explore-outcomes" aria-live="polite"></div><div class="feed-choices" id="explore-choices"></div>';
  renderStreetEventActions();
  revealStreetChoice();
}

$('fb-message').addEventListener('click',function(event){
  const button=event.target.closest('[data-explore-choice]');
  const state=activeStreetEvent;
  if(!button || !state || button.disabled || $('explore-choices').hidden) return;
  if(button.dataset.exploreChoice==='finish'){
    if(!state.done) return;
    if(state.fromExploration) S.survivalXp++;
    state.event.onFinish?.();
    activeStreetEvent=null;
    closeStreetFeedback();
    resumeCity();
    return;
  }
  const choice=state.choices[Number(button.dataset.exploreChoice)];
  if(!choice || choice.reason) return;
  choice.run();
  renderStreetEventActions();
});

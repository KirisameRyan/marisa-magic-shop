function districtRandomInt(min,max){
  return min+Math.floor(Math.random()*(max-min+1));
}

function districtChance(base,bonus){
  return Math.max(0,Math.min(100,base+bonus));
}

function districtClothingVariants(){
  return EQUIPMENT_SLOTS.filter(([slot])=>slot!=='accessory').flatMap(([slot,label,icon])=>STREET_ATTRIBUTES.flatMap(([attribute,attributeLabel])=>
    [1,2].map(amount=>({
      id:'found-'+slot+'-'+attribute+'-'+amount,slot,icon,max:15,
      name:'旧'+(slot==='top'?'上衣':label)+'（'+attributeLabel+' +'+amount+'）',
      note:'耐久大于 0 时，'+attributeLabel+' +'+amount+'。',stats:{[attribute]:amount}
    }))));
}

function foundDistrictClothing(glovesOnly=false){
  const available=districtClothingVariants().filter(def=>(!glovesOnly || def.slot==='hands') && !S.clothes.some(item=>item.id===def.id));
  if(!available.length){gainMoney(5);return '你手头已有这些款式，换得 5 元。'}
  const def=available[districtRandomInt(0,available.length-1)];
  if(def.slot==='hands' && ownedStreetGear('gloves')) return duplicateStreetGift('手套',5);
  CLOTHING[def.id]=def;
  addStreetClothing(def.id);
  return '获得'+def.name+'，可在个人属性里换上。';
}

function duplicateStreetGift(name,cash){
  gainMoney(cash);
  return '你已经有'+name+'了，这份礼物折成了 '+cash+' 元。';
}

const DISTRICT_DRINK={
  name:'饮料瓶',decline:'不喝剩下的饮料',text:'一群孩子吵吵闹闹地跑过来。\n其中一个把没喝完的饮料随手扔在地上。',
  choices(state){
    return [{label:'喝掉饮料 · 饥饿 −2',run(){
      const recovery=streetEat(2);state.done=true;
      eventOutcome('你喝完了剩下的饮料。饥饿 −'+recovery+'。'+stashEventItem(STREET_BOTTLE));
    }}];
  }
};

const DISTRICT_X_EVENTS={
  suburb:[
    {id:'XD101',name:'苹果树',decline:'不摘了',text:'路边有一棵苹果树，低处的几颗一伸手就够得到。\n越往后，剩下的苹果越难摘。',
      choices(state){
        const chance=districtChance([100,80,60,40,20][state.attempts],(streetAttribute('dexterity')-10)*2);
        return [{label:'摘苹果 · '+chance+'% 成功 · 剩 '+(5-state.attempts)+' 次',run(){
          state.attempts++;
          eventOutcome(Math.random()*100<chance?stashEventItem(STREET_APPLE):'这次够不着，手里什么也没有。');
          if(state.attempts===5){state.done=true;eventOutcome('够得着的枝条都试过了。')}
        }}];
      }},
    {id:'XD102',name:'废品回收站',text:'你来到一处已经倒闭的废品回收站。\n卷帘门底下，还散落着不少塑料瓶。',
      settle(){return stashEventItem(STREET_BOTTLE,districtRandomInt(5,8)+Math.max(0,Math.floor((streetLuck()-10)/5)));}}
  ],
  factory:[
    {id:'XD201',...DISTRICT_DRINK},
    {id:'XD202',name:'偷井盖',decline:'不插手',text:'你看见路边有人鬼鬼祟祟地偷井盖。\n他看见你，问你愿不愿搭把手，说事成后给你 50 元。',
      choices(state){
        const chance=districtChance(35,(streetLuck()-10)*2+(streetAttribute('physique')-10)*3);
        return [
          {label:'到派出所报警 · +20 元',run(){
            gainMoney(20);state.done=true;eventOutcome('你报了警，拿到 20 元奖金。');
          }},
          {label:'跟他一起 · '+chance+'% 成功',run(){
            state.done=true;
            if(Math.random()*100<chance){gainMoney(50);eventOutcome('他按说好的给了你 50 元。')}
            else{streetAdjust(5);eventOutcome('你们被警察发现，忙了半天什么也没拿到。饥饿 +5。')}
          }}
        ];
      }}
  ],
  fringe:[
    {id:'XD301',name:'路边衣物',text:'一户人家晾在外面的衣服被风吹了下来，正好落到你手里。',
      choices(state){
        return [
          {label:'还回去 · +10 元',run(){gainMoney(10);state.done=true;eventOutcome('你把衣服送了回去，住户给了你 10 元。');}},
          {label:'拿走衣物',run(){state.done=true;eventOutcome(foundDistrictClothing());}}
        ];
      }},
    {id:'XD302',name:'不要的外卖',decline:'不吃这份外卖',text:'你坐在小区门口，一个住户正冲骑手发火。\n“怎么这么晚才送来，你是爬过来的吗？饭都凉了我怎么吃！”\n住户把外卖扔到地上，两人大吵一架后各自离开。\n包装沾了灰，里面的饭菜还好好的。',
      choices(state){
        return [{label:'吃下外卖 · 饥饿 −'+(S.dysentery?11:12),run(){
          state.done=true;eventOutcome('你把饭菜吃完了。饥饿 −'+streetEat(12)+'。');
        }}];
      }}
  ],
  park:[
    {id:'XD401',...DISTRICT_DRINK},
    {id:'XD402',name:'歇息',text:'公园的草坪晒得暖烘烘的。\n你找了个位置躺下，晒了一会儿太阳。',
      available(){return S.lastParkRestDay!==S.day;},
      settle(){S.lastParkRestDay=S.day;S.ap+=2;return '歇过一阵，你有了继续走的力气。行动点 +2。';}},
    {id:'XD403',name:'风筝',decline:'婉拒帮忙',text:'一个小孩的风筝挂在了树上。\n他正哭着，看见你便问：“叔叔，你能帮我取下来吗？”',
      choices(state){
        const chance=districtChance(60,(streetAttribute('dexterity')-10)*3);
        return [{label:'帮忙取风筝 · '+chance+'% 成功',run(){
          state.done=true;
          const success=Math.random()*100<chance;
          gainMoney(success?10:5);
          eventOutcome(success?'你把风筝取了下来，孩子的家长给了你 10 元。':'风筝挂得太牢。家长还是塞给你 5 元，谢你肯帮忙。');
        }}];
      }}
  ],
  center:[
    {id:'XD501',name:'小吃街',decline:'不找了',text:'小吃街挤满了人。\n摊上炸着臭豆腐和烤肠，摊后还有一条照不到灯的窄巷。',
      choices(state){
        function search(outcome){
          state.attempts++;
          eventOutcome(outcome);
          if(state.attempts===3) state.done=true;
        }
        const choices=[{label:'沿摊位找找 · 剩 '+(3-state.attempts)+' 次',run(){
          const roll=Math.random();
          if(roll<0.5){
            const food=['臭豆腐','手抓饼','烤面筋','烤肠'][districtRandomInt(0,3)];
            const amount=districtRandomInt(3,5);
            search('你吃到了'+food+'。饥饿 −'+streetEat(amount)+'。');
          }else if(roll<0.7){
            const money=districtRandomInt(1,5);
            gainMoney(money);search('你捡到 '+money+' 元。');
          }else if(roll<0.9) search(stashEventItem(STREET_BOTTLE,districtRandomInt(1,3)));
          else search('你挤着走了一圈，什么也没找到。');
        }}];
        if(ownedStreetGear('flashlight') && !state.checkedAlley){
          choices.push({label:'打开手电筒，去摊后照照 · 用 1 次搜寻',run(){
            state.checkedAlley=true;
            const money=districtRandomInt(2,6)+streetGearLevel('flashlight');
            gainMoney(money);search('灯光照出排水沟边的几枚零钱。你捡到 '+money+' 元。');
          }});
        }
        return choices;
      }},
    {id:'XD502',name:'好心的前辈',text:'地下通道里坐着几位和你一样在街头过夜的人，一眼就看出你刚来。\n“小兄弟，刚这样不久吧？看你挺不容易啊。”\n“这样，我们帮你个忙吧。”',
      settle(){
        const gifts=[
          ()=>ownedStreetGear('gloves')?duplicateStreetGift('手套',5):foundDistrictClothing(true),
          ()=>ownedStreetGear('flashlight')?duplicateStreetGift('手电筒',5):stashEventItem(SHOP.find(item=>item.id==='flashlight')),
          ()=>{
            if(ownedStreetGear('backpack')) return duplicateStreetGift('背包',6);
            S.passiveItems.push('trailPack');return '他们送你一个背包。背包上限 +2 格。';
          }
        ];
        return gifts[districtRandomInt(0,gifts.length-1)]();
      }}
  ]
};

function rollStreetEvent(){
  const followup=pendingStreetParcelEvent();
  if(followup) return followup;
  const encounterChance=Math.max(10,Math.min(65,districtChance(40,(10-streetLuck())*2)));
  const roll=Math.random()*100;
  if(roll<encounterChance){
    const district=DISTRICT_Z_EVENTS[S.area];
    const pool=district && Math.random()<0.5?district:STREET_ENCOUNTERS;
    return pool[districtRandomInt(0,pool.length-1)];
  }
  const job=STREET_JOBS[S.area];
  if(job && !S.jobs[job.id]?.regular && roll<encounterChance+25) return streetJobEvent(job);
  const workChance=job && !S.jobs[job.id]?.regular?25:0;
  if(roll<Math.min(90,encounterChance+workChance+15)){
    const district=DISTRICT_T_EVENTS[S.area];
    const pool=district && Math.random()<0.5?district:STREET_SPECIALS.filter(event=>!event.available || event.available());
    return pool[districtRandomInt(0,pool.length-1)];
  }
  const district=DISTRICT_X_EVENTS[S.area].filter(event=>!event.available || event.available());
  const pool=district.length && Math.random()<0.5?district:STREET_EVENTS;
  return pool[districtRandomInt(0,pool.length-1)];
}

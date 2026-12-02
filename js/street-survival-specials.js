const STREET_BOOKS=[
  ['fitnessBook','健身秘籍',12,22,'体魄 +2',state=>{state.physique+=2}],
  ['examBook','五年高考三年模拟',12,24,'智力 +2',state=>{state.intelligence+=2}],
  ['handcraftBook','手工练习册',11,20,'灵巧 +2',state=>{state.dexterity+=2}],
  ['luckBook','风物小册',11,20,'幸运 +2',state=>{state.luck+=2}],
  ['medicalBook','医学常识',18,30,'降低感冒、感染和痢疾风险，最多研读两次',state=>{state.conditionProtection=(state.conditionProtection||0)+15},'conditionProtection',30],
  ['chessBook','街头棋谱',14,26,'街边棋摊胜率 +8 个百分点，最多研读三次',state=>{state.chessStudy=(state.chessStudy||0)+8},'chessStudy',24],
  ['survivalBook','流浪宝典',22,36,'流浪等级 +1',state=>{state.survivalXp+=3},'survivalXp',30]
].map(([id,t,min,max,note,use,counter,limit])=>({
  id,t,min,max,note,use,resale:Math.floor(min/2),canUse:counter?state=>(state[counter]||0)<limit:undefined
}));

const STREET_ANTIQUES=[
  ['luckyKnot',14,24],['luckyCharm',22,36],['silverPin',36,55],['factoryBadge',10,18]
];

function makeStreetShelf(){
  const sample=(items,count)=>{
    const pool=[...items];
    return Array.from({length:count},()=>pool.splice(districtRandomInt(0,pool.length-1),1)[0]);
  };
  return [
    ...sample(STREET_BOOKS,4).map(book=>({id:book.id,name:book.t,details:book.note,book,price:districtRandomInt(book.min,book.max)})),
    ...sample(STREET_ANTIQUES,2).map(([id,min,max])=>({id,name:CLOTHING[id].name,details:CLOTHING[id].note,price:districtRandomInt(min,max)}))
  ];
}

const STREET_SPECIALS=[
  {id:'T01',name:'地上的钱包',text:'你走在路上，忽然看见地上有一个圆鼓鼓的钱包。',
    choices(state){
      return [
        {label:'直接拿走 · 60% 得 ¥40',run(){
          state.done=true;
          if(Math.random()<0.6){gainMoney(40);eventOutcome('钱包里有 40 元。');return;}
          streetAdjust(0,-5);eventOutcome('有人追了上来，你挨了打。生命 −5。'+loseEncounterMoney(10));
        }},
        {label:'等待失主 · 60% 得 ¥20 和面包',run(){
          state.done=true;
          if(Math.random()<0.6){gainMoney(20);eventOutcome('失主回来认领，给了你 20 元。'+stashEventItem(EVENT_FOOD.bread));return;}
          streetAdjust(5);eventOutcome('等了半天，也没人回来。饥饿 +5。');
        }}
      ];
    }},
  {id:'T02',name:'饭店老板倒剩菜',text:'饭店老板提着一桶剩菜从后门出来。\n隔着几步，你还能闻到饭菜的香味。',
    choices(state){
      return [
        {label:'等他走再捡 · 80% 找到能吃的饭菜',run(){
          state.done=true;
          if(Math.random()<0.8){eventOutcome('你挑了些能吃的饭菜。饥饿 −'+streetEat(8)+'。');return;}
          streetAdjust(0,-5);
          if(!S.dysentery && streetConditionTriggers(100)){
            S.dysentery=true;eventOutcome('剩菜坏了。生命 −5，患上痢疾。');
          }else eventOutcome('剩菜坏了，你肚子疼了一阵。生命 −5。');
        }},
        {label:'直接开口问 · 60% 得到剩饭',run(){
          state.done=true;
          if(Math.random()<0.6){eventOutcome('老板给你盛了一碗饭菜。饥饿 −'+streetEat(12)+'。');return;}
          streetAdjust(5);eventOutcome('老板摆摆手，把你轰开了。饥饿 +5。');
        }}
      ];
    }},
  {id:'T03',name:'扶摔倒的老太太',decline:'无视',text:'一位老太太在你前面摔倒了，买来的菜散了一地。',
    choices(state){
      return [{label:'扶她起来 · 50% 得 ¥20',run(){
        state.done=true;
        if(Math.random()<0.5){gainMoney(20);eventOutcome('她缓过来以后，执意塞给你 20 元。');return;}
        eventOutcome('她说是你撞倒了她，抓着你不放。'+loseEncounterMoney(20));
      }}];
    }},
  {id:'T04',name:'旧货摊',shelf:true,decline:'收起钱包',text:'街边摆了一块旧布，上面是几本旧书和一排饰品。\n摊主把歪倒的价签扶起来，让你慢慢挑。',
    choices(state){
      state.stock ||= makeStreetShelf();
      return state.stock.map(offer=>{
        const reason=offer.sold?'已售出':S.money<offer.price?'现金不足':
          offer.book?(bagSpaceFor(offer.id)<1?'背包已满':''):S.clothes.some(item=>item.id===offer.id)?'已拥有':'';
        return {label:offer.name+' · ¥'+offer.price,details:offer.details,reason,run(){
          S.money=roundStreetMoney(S.money-offer.price);
          offer.sold=true;
          if(offer.book) eventOutcome(stashEventItem(offer.book)+'在背包里点击研读。');
          else {addStreetClothing(offer.id);eventOutcome('买下'+offer.name+'。可在个人属性里穿戴。');}
        }};
      });
    }},
  {id:'T05',name:'寄放一袋东西',decline:'婉拒寄放',text:'有人拎着一袋行李追上来，说临时有事，想请你帮忙保管。\n他说明天回来取，到时给你 15 元。袋子要占两格背包。',
    available(){return !S.streetParcel;},
    choices(state){
      const reason=bagSlotLimit()-bagStacks().length<2?'需要 2 个空背包格':'';
      return [{label:'答应代为保管',reason,run(){
        S.streetParcel={dueDay:S.day+1,extended:false};
        state.done=true;eventOutcome('你接过行李，预留了 2 格背包空间。明天探索时可以赴约。');
      }}];
    }},
  {id:'T06',name:'闭门前的床位',decline:'今晚另找地方',text:'有人临时退掉今晚的床位。\n值班的人问你愿不愿意付 6 元留到今晚，只能在这个街区用。',
    available(){return S.tempBed?.day!==S.day;},
    choices(state){
      return [{label:'订下今晚的床位 · ¥6',reason:S.money<6?'现金不足':'',run(){
        S.money=roundStreetMoney(S.money-6);
        S.tempBed={day:S.day,area:S.area,used:false};
        state.done=true;eventOutcome('订好了。今晚回到'+CITY[S.area].name+'，就能在「过夜」里使用这张床位。');
      }}];
    }}
];

function pendingStreetParcelEvent(){
  const parcel=S.streetParcel;
  if(!parcel || S.day<parcel.dueDay) return;
  if(Math.random()<(parcel.extended?0.75:0.6)){
    return {id:'T05',name:'来取行李',text:'你刚走出没几步，昨天寄放行李的人便认出了你。',
      settle(){S.streetParcel=null;gainMoney(15);return '他取回了行李，付给你 15 元。背包腾出 2 格。';}};
  }
  return {id:'T05',name:'行李还没人来取',text:'约好的时间到了，对方没出现。\n附近有个值班室，愿意替你收下这袋行李。',
    choices(state){
      const choices=[{label:'把行李交给值班室',run(){
        S.streetParcel=null;state.done=true;eventOutcome('值班员接过袋子。你腾出了 2 格背包。');
      }}];
      if(!parcel.extended) choices.push({label:'再等一天',run(){
        parcel.extended=true;parcel.dueDay=S.day+1;
        state.done=true;eventOutcome('你决定再等一天，行李继续占用 2 格背包。');
      }});
      return choices;
    }};
}

const STREET_CHESS={
  id:'TD101',name:'街边棋摊',decline:'不赌了',text:'路边有人摆了一盘象棋，旁边搁着装零钱的铁盒。\n摊主说：“下一盘？你押多少，就下多少。”',
  controls(state){
    const stake=Math.min(S.money,state.stake ?? 5);
    return '<label class="street-chess-stake">下注金额（元） <input id="street-chess-stake" type="number" min="0.01" step="0.01" max="'+S.money+'" value="'+stake+'"></label>';
  },
  choices(state){
    const luck=streetLuck();
    const winChance=Math.round(Math.max(5,Math.min(95,50+streetIntelligence()*2+luck+(S.chessStudy||0))));
    const policeChance=state.attempts===0?0:state.attempts>=5?100:Math.max(0,Math.min(99,state.attempts*20-luck));
    return [{label:'下一盘 · '+winChance+'% 胜率 · '+policeChance+'% 被发现',reason:S.money<=0?'现金不足':'',run(){
      const stake=$('street-chess-stake').valueAsNumber;
      if(!Number.isFinite(stake) || stake<0.01 || stake>S.money || roundStreetMoney(stake)!==stake){
        eventOutcome('请输入不超过当前现金的下注金额，最多保留两位小数。');return;
      }
      state.stake=stake;
      state.attempts++;
      if(policeChance && Math.random()*100<policeChance){
        state.done=true;eventOutcome('有人来查棋摊，棋局散了。'+loseEncounterMoney(stake));return;
      }
      if(Math.random()*100<winChance){gainMoney(stake);eventOutcome('你赢了这盘。现金 +'+stake+' 元。');}
      else eventOutcome('你输掉一盘。'+loseEncounterMoney(stake));
    }}];
  }
};

const SORTED_PARTS={id:'sortedParts',t:'一包电子零件',resale:12};
const STREET_STOCK={
  good:{id:'goodMarketStock',t:'完整的摊贩货',resale:16},
  damaged:{id:'damagedMarketStock',t:'受潮的摊贩货',resale:3},
  snack:{id:'packedSnack',t:'独立包装点心',resale:4,use(state){state.hunger-=7}}
};

const DISTRICT_T_EVENTS={
  suburb:[{id:'TD102',name:'散落的纸箱',decline:'不帮忙整理',text:'卸货时几箱东西散了一地。\n司机说，你肯帮忙整理的话，他可以给点辛苦钱。',
    choices(state){
      const gloves=equippedStreetClothing('hands');
      const chance=districtChance(50,streetAttribute('dexterity')*3);
      const choice=(label,guarded)=>({label,reason:S.ap<1?'需要 1 行动点':guarded && !(gloves?.durability>0)?'需要穿戴完好的手套':'',run(){
        S.ap--;state.done=true;
        const pay=guarded?8:Math.random()*100<chance?12:3;
        if(guarded) gloves.durability--;
        gainMoney(pay);eventOutcome('整理完了。行动点 −1，现金 +'+pay+' 元。'+(guarded?'手套耐久 −1。':''));
      }});
      return [choice('试着整理 · '+chance+'% 得 ¥12',false),choice('戴手套稳妥整理 · 得 ¥8',true)];
    }}],
  factory:[STREET_CHESS,{id:'TD103',name:'厂门口的纸箱',decline:'不挑纸箱',text:'旧厂门卫正要清掉三只无人认领的纸箱。\n他认出你以前在附近上过班，说你可以免费挑一只。',
    choices(state){
      if(!state.boxes){
        const boxes=['零件','废瓶','空箱'];
        state.boxes=Array.from({length:3},()=>boxes.splice(districtRandomInt(0,boxes.length-1),1)[0]);
      }
      const choices=state.boxes.map((box,index)=>({label:'挑第 '+(index+1)+' 只箱子'+(state.readLabels?' · '+box:''),run(){
        state.done=true;
        eventOutcome(box==='零件'?stashEventItem(SORTED_PARTS):box==='废瓶'?stashEventItem(STREET_BOTTLE,5):'纸箱空空的。');
      }}));
      if(!state.readLabels && S.clothes.some(item=>item.id==='factoryBadge')) choices.unshift({label:'出示旧厂工牌',run(){
        state.readLabels=true;eventOutcome('门卫把外侧的签翻给你看，让你自己挑。');
      }});
      return choices;
    }}],
  fringe:[STREET_CHESS,{id:'TD104',name:'雨前收摊',decline:'不买这批货',text:'天色沉下来，摊主急着收摊。\n他指着一批盖着塑料布的货，说八块钱可以全拿走。',
    choices(state){
      state.goodStock ??= Math.random()<0.5;
      const choices=[{label:'买下这批货 · ¥8',reason:S.money<8?'现金不足':
        [STREET_STOCK.good,STREET_STOCK.damaged].every(item=>bagSpaceFor(item.id)>0)?'':'需要背包空间',run(){
          state.done=true;S.money=roundStreetMoney(S.money-8);
          eventOutcome(stashEventItem(state.goodStock?STREET_STOCK.good:STREET_STOCK.damaged));
        }}];
      if(!state.inspected) choices.unshift({label:'先验货 · 行动点 −1',reason:S.ap<1?'行动点不足':'',run(){
        S.ap--;state.inspected=true;
        const chance=districtChance(55,streetIntelligence()*3);
        eventOutcome(Math.random()*100<chance?(state.goodStock?'你摸过包装，这批货干燥完整。':'你闻到了霉味，这批货受潮了。'):'塑料布下看不真切，你判断不出成色。');
      }});
      return choices;
    }}],
  park:[{id:'TD105',name:'谁的保温杯',decline:'把杯子留给他们',text:'你在长椅边捡到一只保温杯。\n两个人走过来，都说杯子是自己的。',
    choices(state){
      const chance=districtChance(50,streetIntelligence()*3);
      function returnCup(){
        state.done=true;eventOutcome('你找到了杯子的主人。对方请你吃了份点心。饥饿 −'+streetEat(6)+'。');
      }
      return [
        {label:'辨认杯底名字 · '+chance+'% 认对',run(){
          if(Math.random()*100<chance){returnCup();return;}
          state.done=true;eventOutcome('名字已经磨花了，两个人各说各的，你没帮上忙。');
        }},
        {label:'找管理员核实 · 行动点 −1',reason:S.ap<1?'行动点不足':'',run(){S.ap--;returnCup();}}
      ];
    }}],
  center:[{id:'TD106',name:'打烊前的盲袋',decline:'不买盲袋',text:'一家店快打烊了，把当天的剩货装进牛皮纸袋。\n店员说六块钱一袋，有热的，也有独立包装的。',
    choices(state){
      const reason=S.money<6?'现金不足':'';
      const meal=()=>{
        const reduction=streetEat(districtRandomInt(8,12));
        eventOutcome('袋子里是留给你的饭菜。饥饿 −'+reduction+'。');
      };
      function purchase(onlyMeal){
        S.money=roundStreetMoney(S.money-6);state.done=true;
        if(onlyMeal || Math.random()<0.55) meal();
        else eventOutcome(stashEventItem(STREET_STOCK.snack,districtRandomInt(2,3)));
      }
      return [
        {label:'买一袋试试 · ¥6',reason:reason || (bagSpaceFor(STREET_STOCK.snack.id)>0?'':'需要背包空间'),run(){purchase(false);}},
        {label:'请店员只留当天的饭 · ¥6',reason,run(){purchase(true);}}
      ];
    }}]
};

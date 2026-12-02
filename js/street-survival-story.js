function queueStreetStory(id){
  if(!S.story.done[id] && !S.story.queue.includes(id)) S.story.queue.push(id);
}

function queueStreetNight(choice){
  S.story.lastRest=choice;
  if(choice!=='netbar') return;
  S.story.netbarNights++;
  if(S.story.netbarNights===1) queueStreetStory('C101');
  if(S.story.netbarNights===2) queueStreetStory('C102');
}

function queueStreetMorning(){
  if(S.day===2) queueStreetStory('H01');
  if(S.story.done.H02 && Object.values(S.jobs).some(job=>job.regular)) queueStreetStory('H03');
}

function queueStreetArrival(){
  if(S.area==='factory' && S.clothes.some(item=>item.id==='factoryBadge')) queueStreetStory('C201');
}

function showNextStreetStory(){
  const id=S.story.queue[0];
  if(!id) return false;
  startStreetEvent({
    id,...STREET_STORY[id](),
    onFinish(){S.story.done[id]=true;S.story.queue.shift();}
  },id==='H02');
  return true;
}

function unlockStreetStoryJob(id){
  S.jobs[id] ||= {completed:0,regular:true};
}

const STREET_STORY={
  H01(){
    const locations={outdoor:'醒的时候，天已经亮了。',store:'便利店的门响了一声。我睁开眼。',netbar:'屏幕还亮着，包夜已经结束了。',station:'广播响起来时，我才发现自己睡着了。'};
    return {name:'第一夜',text:(locations[S.story.lastRest] || '醒来的时候，我一时没想起自己睡在哪。')+
      '\n我下意识摸了摸身边。摸了个空，才想起来手机已经丢了。\n要是在厂里，这个点该有人敲门，问我买不买早饭。\n今天就算我不去，也没人会来敲门了。\n家里还以为我在上班。上回打电话，问的是这个月工资什么时候发。\n我说，快了。',
      settle(){}};
  },
  H02(){
    return {name:'厂门外',text:'厂门口的招工牌撤了，墙上还留着两截胶带。\n我本来想从门口走过去，有人在背后喊了声：「李明？」\n是老陈。以前流水线坏了，他总被班长叫过去看。\n「你也回来拿东西？」\n「没。路过。」\n「我在这附近还有几个认识的人。你要找活，我帮你问问。」\n他顿了一下。「你家里知道吗？」\n我说：「先别跟他们说。」',
      settle(){return '以前的联系人也许还在。找间网吧，可以试试那个旧 QQ 账号。';}};
  },
  H03(){
    return {name:'捎来的口信',text:'老陈捎了个口信过来。\n「你家里打到厂里来了。知道你不在那儿做了，到处问你在哪。」\n我问他怎么说的。\n「我说碰见过你，别的不知道。」\n在厂里的时候，家里来电话，通常先问我这个月能拿多少。我要是说累，他们就说，谁上班不累。\n现在我好不容易有个地方可以回去上工。\n我不想让他们知道我在哪。',
      choices(state){
        const answer=(label,value,line)=>({label,run(){
          S.story.familyAnswer=value;state.done=true;
          eventOutcome(line);eventOutcome('当前主线更新至此。你可以继续探索和上工。');
        }});
        return [
          answer('你就说我没事，别告诉他们我在哪','reassure','老陈点点头：「行，我就说你平安。」'),
          answer('以后他们再问，你就说没见过我','avoid','老陈沉默了一会儿：「知道了，我不再替他们传话。」')
        ];
      }};
  },
  C101(){
    return {name:'网吧里的旧账号',text:'包夜还剩几个钟头。我趴在桌上，闭了两次眼，还是睡不着。\n邻座的电脑响了一声。以前下了夜班，宿舍里总有人挂着 QQ。\n我试了两个密码，第三个登上去了。头像还是进厂那年拍的，一件蓝工服，洗得有点发白。\n好友列表往下翻，有个叫阿杰的，以前住我下铺。后来去了城乡结合部，常在空间里发工地招人的消息。\n我打了句「最近忙啥」，盯着看了半天，又删了。最后发出去的是：「你那边还缺人吗？我什么活都能先做着。」\n直到包夜快结束，那个头像都没亮起来。',
      settle(){return '下次在网吧过夜时，可以再看看有没有回复。';}};
  },
  C102(){
    return {name:'阿杰回信',text:'我一登录，阿杰的头像就在闪。消息是下午三点多发的。\n「你还在这边？我问了，工地缺个搬砖的。钱当天结。」\n下面又跟了一条：「你到了报我名字就行。哪天来不了，提前捎个话。」\n我把工地的位置抄在纸上，沿着折痕叠了两道，塞进裤兜。\n上回进网吧时，我还不知道第二天去哪儿。现在至少知道，走过去有人会等我。',
      settle(){unlockStreetStoryJob('WC102');return '城乡结合部的「工地搬砖」已加入常驻生计。';}};
  },
  C201(){
    return {name:'工牌',text:'旧厂门卫看见我手里的工牌，翻过来念了念工号。\n「老周的。以前修设备那个。他下午在仓库那边，你可以去找找。」\n沿着门卫指的方向，我找到老周。他正对着一堆设备清单发愁。\n我摸了摸口袋里的工牌，还没开口。',
      choices(state){
        return [
          {label:'把工牌还给老周',run(){
            S.clothes=S.clothes.filter(item=>item.id!=='factoryBadge');
            if(S.equipment.accessory==='factoryBadge') delete S.equipment.accessory;
            unlockStreetStoryJob('WC201');
            state.done=true;eventOutcome('老周接过工牌，问你愿不愿意来帮他清点设备。旧厂区的「设备清点」已加入常驻生计。');
          }},
          {label:'留下工牌',run(){state.done=true;eventOutcome('你跟老周打了个招呼。工牌还在口袋里，以后仍可出示它查看箱签。');}}
        ];
      }};
  }
};

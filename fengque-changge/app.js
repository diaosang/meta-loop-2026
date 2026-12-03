'use strict';
(() => {
 const KEY='liang-palace-v1', $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let stored=null,loadIssue='';try{const raw=localStorage.getItem(KEY);if(raw){const parsed=JSON.parse(raw),migrated=new LiangGame(parsed).s;if(LiangGame.validate(migrated))stored=migrated;else loadIssue='存档无法读取，已备份并新建游戏。';if(!stored)localStorage.setItem(KEY+'-unreadable',raw);}}catch{loadIssue='无法自动保存，请导出存档。';}
 let game=new LiangGame(stored),s=game.s,ui={tab:s.phase==='court'?'策':'内',selected:null,feed:'world',modal:null,lastFeedback:'',mobileFeed:false,dragged:false,pan:{x:0,y:0,z:.83},mapReady:false,profileTab:'介绍'},toastTimer,modalTrail=[];
 const num=n=>Math.round(n).toLocaleString('zh-CN'),fmt=n=>(n>=0?'+':'')+num(n),btn=(label,action,args=[],cls='',disabled=false)=>`<button class="${cls}" data-do="${action}" data-args="${esc(JSON.stringify(args))}" ${disabled?'disabled':''}>${label}</button>`;
 const tag=t=>`<span class="tag">${esc(t)}</span>`,empty=t=>`<p class="empty-state">${esc(t)}</p>`;
 const player=()=>({...game.npc(s.player.id),...s.player,color:'#a18c57'});
 const stat=(label,v,unit='')=>`<div class="stat-box"><small>${label}</small><b>${num(v)}</b><em>${unit}</em></div>`;
 function save(){try{localStorage.setItem(KEY,JSON.stringify(s));$('save-status')&&($('save-status').textContent='已自动存档');}catch{$('save-status')&&($('save-status').textContent='存储已满，请导出存档');}}
 function toast(t){clearTimeout(toastTimer);$('toast').innerHTML=noteText(t);$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),5200);}
 function act(method,args=[],after){let res;try{res=game[method](...args);}catch(err){console.error(err);toast('操作失败，请导出存档并反馈。');return;}
  if(res.ok){if(s.phase==='private'&&method!=='nextTurn'&&['interact','gift','practice','outing','childCare','dismissConsort','agency'].includes(method))lifeAfterAction(method,args);if(res.dialogue)ui.modal={type:'conversation',id:res.dialogue.id};ui.lastFeedback=res.dialogue?'':res.message;ui.feed='all';if(after)after();save();render();if(ui.modal)renderModal();document.querySelector('.feed')?.scrollTo(0,0);if(!res.dialogue)toast('已记录：'+res.message.slice(0,150)+(res.message.length>150?'…':''));}
  else toast(res.message);
 }
 function open(type,id=null,extra={}){if(ui.modal)modalTrail.push({...ui.modal});ui.lastFeedback='';ui.modal={type,id,...extra};renderModal();}
 function close(){modalTrail=[];ui.modal=null;$('modal-root').innerHTML='';}
 function header(){const b=game.budget();return `<header class="topbar"><div class="brand"><div class="seal">梁</div><div><h1>凤阙长歌</h1><small>大梁朝局 · 人物与世代</small></div></div><div class="date-block"><b>${game.date()}</b><small>${['孟春 · 万物待苏','仲春 · 柳色初新','季春 · 草木渐盛','孟夏 · 风暖昼长','仲夏 · 梅雨将至','季夏 · 蝉鸣入殿','孟秋 · 新凉初起','仲秋 · 月上宫墙','季秋 · 雁过北关','孟冬 · 寒意渐深','仲冬 · 檐雪未消','季冬 · 岁末将近'][s.turn%12]}</small><span class="phase-tally">${s.phase==='court'?'上朝':'下朝'} · 尚余 ${s.phase==='court'?s.courtAP:s.privateAP} 次</span></div><div class="resources"><div class="resource"><small>◇ 国库</small><b>${num(s.money)}</b><em>两</em>${s.flags.arrears?`<small class="treasury-alert">欠饷 ${num(s.flags.arrears)}两 · 可能兵变</small>`:''}</div><div class="resource"><small>穗 存粮</small><b>${num(s.grain)}</b><em>石</em></div><div class="resource"><small>木材　铁矿　战马</small><b style="font-size:18px">${num(s.wood)} · ${num(s.iron)} · ${num(s.horses)}</b></div><div class="resource"><small>◈ 稳定</small><b>${s.stability}</b><em>/ 100</em></div></div><div class="top-actions">${btn('帮助','modal',['help'], 'icon-btn')}${btn('人间簿','modal',['life'], 'icon-btn')}${btn('记事','toggleFeed',[], 'icon-btn')}${btn('存档','modal',['settings'], 'icon-btn')}</div></header>`;}
 function minister(id){const p=game.npc(id);if(!p)return '';const quotes={
   xu:['陛下，臣有事请奏。河工账册已重新核过，请您定夺。','陛下，臣有事请奏。北境粮道不能再拖，请拨银修堤。'],
   jiang:['陛下，臣有事请奏。经筵章程已拟好，请您过目。','陛下，臣有事请奏。朝中近来议论不少，请您示下。'],
   ye:['陛下，臣有事请奏。户部本月收支已列在折中。','陛下，臣有事请奏。京仓粮账有一笔对不上，请准臣细查。'],
   xie:['陛下，臣有事请奏。东厂刚收到一条线报，请您定夺。','陛下，臣有事请奏。京中近日有人私下串联，名单在此。'],
   lu:['陛下，臣有事请奏。边军欠饷已久，请先议军饷。','陛下，臣有事请奏。北关送来急报，边将请朝廷示下。'],
   shen:['陛下，臣有事请奏。城南断桥的工料价目已核实。','陛下，臣有事请奏。今春河工需要增拨木料，请您裁决。'],
   pei:['陛下，臣有事请奏。都察院有一案已查到新证，请您过目。','陛下，臣有事请奏。朝中有几件任免不合规，请准臣直陈。']
  },lines=quotes[id]||['陛下，臣有事请奏。请您示下。'],report=game.caseReports().find(r=>r.reporter===id),quote=report?'陛下，臣有事请奏。上回交办的案子，臣已查明，请您过目。':lines[Math.floor(s.turn/3)%lines.length];return `<div class="minister"><button class="minister-top" data-do="profile" data-args="${esc(JSON.stringify([id]))}"><div class="mini-portrait">${Art.portrait(p)}</div><div><h3>${esc(p.name)}</h3>${tag(p.office)}</div></button><p class="quote">“${esc(quote)}”</p></div>`;}
  function left(){let ap=s.phase==='court'?s.courtAP:s.privateAP;const selectionWaiting=s.people.filter(p=>p.location==='掖庭'&&!p.consort&&!p.dead).length,selectionOffer=s.selection,selectionAgenda=selectionOffer?[`选秀${selectionOffer.closed?'已结束':'进行中'}`,selectionOffer.closed?`掖庭候选 ${selectionWaiting}/15`:`可选 ${selectionOffer.maxChoices||0} 人 · 已取 ${selectionOffer.chosen.length}/${selectionOffer.maxChoices||0}`]:null;const agenda=[s.exam&&!s.exam.closed?['exam','年度科举',`已取 ${s.exam.chosen.length}/3 人`]:null,selectionOffer&&( !selectionOffer.closed||selectionWaiting>0)?["selection",selectionAgenda[0],selectionAgenda[1]]:null,s.builds.length?['construction','正在建设',`${s.builds.length}项在建`]:null,s.war?['military','边境交战','每月消耗钱粮与兵力']:null,(s.invasions||[]).length?['military','外敌压境',`${s.invasions.length}座城在守战`]:null,s.phase==='court'&&game.readyIncidents().length?['incidentInbox','本月急报',`${game.readyIncidents().length}件待批`]:null].filter(Boolean);
  if(game.caseReports().length)agenda.unshift(['caseReports','刑部调查结果',`${game.caseReports().length}案查完 · 查看免费`]);
  if(s.phase==='court'){const roster=['xu','jiang','ye','xie','lu','shen','pei'],ids=[...new Set([...game.caseReports().map(r=>r.reporter).filter(id=>id&&!game.npc(id)?.dead),roster[(s.turn*2)%7],roster[(s.turn*2+1)%7]])].slice(0,2);return `<aside class="leftbar"><div class="section-title"><h2>上朝</h2></div><span class="phase-badge">卯时 · 朝会</span><div class="side-label">今日大臣</div>${ids.map(minister).join('')}<div class="side-label">上朝行动</div><div class="ap"><b>${ap}</b> / 5 次</div><div class="ap-dots">${'◆'.repeat(ap)}${'◇'.repeat(5-ap)}</div><p class="side-note">查看不消耗行动力，办事消耗1次。<br>下朝另有6次行动。</p>${tutorialMini()}<div class="side-label">待办</div>${agenda.slice(0,3).map((a,i)=>`<div class="agenda"><span class="num">0${i+1}</span><div>${btn(esc(a[1]),'modal',[a[0]],'link-btn')}<small style="display:block">${a[2]}</small></div></div>`).join('')||empty('暂无急事。')}</aside>`;}
  return `<aside class="leftbar"><div class="section-title"><h2>下朝</h2></div><div class="player-card"><div class="mini-portrait">${Art.portrait(player())}</div><div><h3>${esc(s.player.name)}</h3><p>${s.player.age} 岁 · 在位${Math.floor(s.turn/12)+1}年</p></div></div><div class="player-stats"><div><small>文学</small>${s.player.literature}</div><div><small>武艺</small>${s.player.military}</div><div><small>才艺</small>${s.player.art}</div></div><div class="side-label">人物关系</div><div class="relationship-cats">${['暧昧','好友','普通','疏远','厌恶'].map(cat=>btn(`${cat} <small>${game.alive().filter(p=>game.relationGroup(p)===cat).length}</small>`,'relations',[cat])).join('')}</div><div class="side-label">下朝活动</div><div class="ap"><b>${ap}</b> / 6 次</div><div class="ap-dots">${'◆'.repeat(ap)}${'◇'.repeat(6-ap)}</div><p class="side-note">人物每月会自行交往。<br>动态见右侧「记事」。</p>${tutorialMini()}<div class="side-label">待办与邀约</div>${btn('事件与邀约 →','modal',['chronicle'],'link-btn')}${s.pregnancy?`<div class="agenda"><span class="num">喜</span><div><b>太医定期问诊</b><small>还有 ${s.pregnancy.due-s.turn}个月</small></div></div>`:''}${agenda.slice(0,2).map(a=>`<div class="agenda"><span class="num">·</span><div>${btn(a[1],'modal',[a[0]],'link-btn')}<small style="display:block">${a[2]}</small></div></div>`).join('')}</aside>`;
 }
 function noteText(value){const names=[...new Set(s.people.map(p=>p.name).filter(Boolean))].sort((a,b)=>b.length-a.length),text=String(value??'');let result='',plain='',i=0;while(i<text.length){const name=names.find(n=>text.startsWith(n,i));if(name){result+=esc(plain)+`<span class="note-name">${esc(name)}</span>`;plain='';i+=name.length;}else plain+=text[i++];}return result+esc(plain);}
  function feed(){const filter=s.logs.filter(l=>ui.feed==='all'||ui.feed==='action'&&['action','system'].includes(l.type)||ui.feed==='world'&&['world','story'].includes(l.type)||ui.feed==='foreign'&&l.type==='foreign');const types={system:'消息',action:'操作',world:'人物',court:'朝务',story:'后续',warning:'急报',economy:'收支',diplomacy:'外交',foreign:'他国'};return `<aside class="rightbar ${ui.mobileFeed?'mobile-open':''}"><div class="section-title"><h2>记事</h2><small>宫里宫外</small></div><div class="feed-tabs">${[['all','全部'],['action','操作'],['world','人物'],['foreign','他国']].map(([k,t])=>btn(t,'feed',[k],ui.feed===k?'active':'')).join('')}</div><div class="feed">${filter.slice(0,65).map(l=>`<article class="feed-item ${l.type}"><div class="feed-time"><time>${l.date}</time><span class="feed-type">${types[l.type]||'消息'}</span></div>${l.who?`<button data-do="profile" data-args="${esc(JSON.stringify([l.who]))}"><p>${noteText(l.text)}</p></button>`:`<p>${noteText(l.text)}</p>`}</article>`).join('')}</div><div class="right-bottom"><span class="dot"></span>点击人物记事，可查看档案。</div></aside>`;}
 function mapMarkup(){return `<section class="map-area"><div class="map-viewport" id="map-viewport"><div class="world" id="world" style="width:${WORLD_MAP.width}px;height:${WORLD_MAP.height}px">${mapSVG()}</div></div><div class="map-top"><div class="map-title"><h2>天下地图</h2><p>拖动查看 · 滚轮缩放</p></div><span class="map-tag">大梁 ${s.regions.filter(r=>r.owner==='liang').length} 城 · ${s.countries.length} 国 · 外国 ${s.regions.filter(r=>s.countries.some(c=>c.id===r.owner)).length} 城</span></div><div class="country-jumps">${btn('诸国动态','modal',['foreignNews'])}</div><div class="map-key"><span><i></i>大梁</span><span><i></i>未开发</span><span><i></i>外国</span></div><div class="map-open">点击城池查看详情</div><div class="map-tools">${btn('−','zoom',[-.12])}${btn('天下','overview',[])}${btn('归京','recenter',[])}${btn('＋','zoom',[.12])}</div></section>`;}
 const cx=x=>x*215+240,cy=y=>y*170+420;
 function mapSVG(){let tiles='';const occupied=new Map(s.regions.map(r=>[r.x+','+r.y,r]));for(let y=0;y<WORLD_MAP.rows;y++)for(let x=0;x<WORLD_MAP.cols;x++){
  const r=occupied.get(x+','+y),co=r?s.countries.find(c=>c.id===r.owner):null,sel=ui.selected?.kind==='region'&&ui.selected.id===r?.id||ui.selected?.kind==='country'&&co?.id===ui.selected.id||ui.selected?.kind==='wild'&&ui.selected.x===x&&ui.selected.y===y;
  const terrain=(((x*374761393+y*668265263)^(x*y*1274126177))>>>0)%7,type=r?r.capital?'palace':r.royal?'city':r.tag==='矿藏'?'mine':r.tag==='海港'?'port':r.buildings.market>1?'city':r.buildings.pasture>1?'farm':'city':terrain<2?'forest':terrain<4?'mountain':'farm';
  const fill=co?`fill:${co.color};fill-opacity:.66;stroke:${co.color}`:r?.owner==='rebel'?'fill:#c2a084':!r?'fill:#cad2b8;stroke:#b5bda1;stroke-dasharray:3 4;fill-opacity:.2':'fill:#a9bf91;fill-opacity:.72;stroke:#809b6d';
  tiles+=`<g class="province ${r?'inhabited':'wilderness'} ${co?'foreign-city':''} ${r?.capital?'capital-city':''} ${sel?'selected':''}" data-zone="${r?'region':'wild'}" data-id="${r?.id||''}" data-x="${x}" data-y="${y}" tabindex="${r?'0':'-1'}" role="button" aria-label="${r?esc((co?co.name+' · ':'')+r.name):'未开发 '+x+','+y}" transform="translate(${cx(x)} ${cy(y)})"><title>${r?esc((co?co.name+' · ':'大梁 · ')+r.name):'未开发地区'}</title><path class="tile" d="M-99-76H99l7 7V69l-7 7H-99l-7-7V-69Z" style="${fill}"/><g class="map-building">${!r&&type==='farm'?'<path d="m-50-30 80 25-45 35-70-25Z" fill="#b9c59e" opacity=".5"/>':Art.building(type,0,r?.capital?-10:-7,r?.capital?.64:.53)}</g>${r?`<text text-anchor="middle" y="48" class="place-name">${esc(r.name)}</text><text text-anchor="middle" y="65" class="place-tag">${r.owner==='rebel'?'叛乱':r.capital?'大梁 · 皇城':co?co.name+' · '+r.tag:r.tag}</text>`:`<text text-anchor="middle" y="55" class="place-tag">${['荒林','丘陵','沃野','山地','古道','旷野','牧草'][terrain]}</text>`}</g>`;
 }
 const banner=(id,name,x,y,color,count)=>`<g class="province country-marker" data-zone="${id==='liang'?'home':'country'}" data-id="${id}" tabindex="0" role="button" aria-label="${name}" transform="translate(${cx(x)} ${cy(y)})"><g class="national-banner"><rect x="-76" y="-28" width="152" height="56" rx="5" fill="${color}" stroke="#f4edda" stroke-width="2"/><text y="-3" text-anchor="middle" fill="#fffae9" style="font:22px Microsoft YaHei;letter-spacing:4px">${name}</text><text y="17" text-anchor="middle" fill="#f1ecd8" style="font:11px Microsoft YaHei">${count} 座城池</text></g></g>`;
 const countries=s.countries.map(co=>banner(co.id,co.name,co.x,co.y,co.color,s.regions.filter(r=>r.owner===co.id).length)).join('')+banner('liang','大梁',20,12.6,'#54764c',s.regions.filter(r=>r.owner==='liang').length);
 const roads=s.countries.map(co=>`<path d="M${cx(20)} ${cy(15)}Q${cx((20+co.x)/2)} ${cy(15)} ${cx(co.x)} ${cy(co.y+3)}" class="map-road" opacity=".45"/>`).join('');
 return `<svg viewBox="0 0 ${WORLD_MAP.width} ${WORLD_MAP.height}" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grain" width="32" height="32" patternUnits="userSpaceOnUse"><path d="m1 2 1 1m18 12 1 1m-8 9 1 1" stroke="#9aa984" opacity=".2"/></pattern><linearGradient id="land" x2="1" y2="1"><stop stop-color="#dce2c9"/><stop offset="1" stop-color="#c6d1b8"/></linearGradient></defs><path d="M0 0h${WORLD_MAP.width}v${WORLD_MAP.height}H0z" fill="url(#land)"/><path d="M0 0h${WORLD_MAP.width}v${WORLD_MAP.height}H0z" fill="url(#grain)"/><path d="M7920 0q-220 1100-70 2000t-50 1800 80 2300h1100V0Z" fill="#b1cbd0" opacity=".8"/><path d="M5100 0q-900 800-350 1450t-250 1300 380 1450-570 1900" class="map-river" style="stroke-width:44px"/><path d="M1500 1800q1500 600 2100 1100t2900 300 1600 700" class="map-river" style="stroke-width:32px"/>${roads}${tiles}${countries}</svg>`;
 }
 function privateScene(){const featured=game.npc(s.turn%2?'xie':'ye-jin');return `<section class="map-area">${Art.palaceScene()}<div class="private-caption"><h2 style="margin-top:11px">宫中 · 今日</h2><p>点人物可查看档案与近况</p></div><button class="scene-figure" data-do="profile" data-args="${esc(JSON.stringify([featured.id]))}">${Art.portrait(featured)}${tag(featured.name+' · 探访')}</button><div class="area-buttons">${btn('召见人物','modal',['relations'],'primary')}</div></section>`;}
 function storyCard(story){const row=game.storyText(story),def=STORY_DEFS.find(d=>d.id===story.def),subtitle=story.stage===0&&def?.subtitle?def.subtitle:row[0];return `<div class="main-event"><span class="event-meta">${esc(story.type)} · 第 ${story.stage+1} / ${game.storyLength(story)} 章</span><h3>${esc(story.title)}</h3><p>${esc(subtitle)}</p><div class="choices">${btn('批阅','story',[story.id],'primary')}${btn('前情','storyHistory',[story.id])}</div></div>`;}
 function incidentCard(incident){const labels={money:'银',grain:'粮',wood:'木',iron:'铁',horses:'马',population:'人口',populationRate:'人口',loyalty:'民心',prosperity:'繁荣',stability:'稳定',morale:'士气',intel:'情报',relation:'关系',friend:(game.npc(incident.targetNpc)?.name||'当事人')+'好感',evidence:'证据'},remaining=Math.max(0,incident.expires-s.turn);return `<div class="incident-card"><div class="event-meta">急报 · ${esc(incident.category)} · 剩${remaining}个月</div><h3>${esc(incident.title)}</h3><p>${esc(incident.text)}</p><div class="incident-choices">${incident.choices.map((c,i)=>{const effects=Object.entries(c.effects||{}).filter(([k])=>labels[k]&&(k!=='evidence'||s.cases.some(c=>!c.closed))).map(([k,v])=>labels[k]+fmt(v)+(k==='populationRate'?'%':'')).join(' · ');return btn(`<b>${esc(c.label)}</b><small>${esc(effects)}<br>上朝行动-1</small>`,'run',['incidentResolve',[incident.id,i]],'incident-choice');}).join('')}</div></div>`;}
 function tutorialMini(){
  if(s.flags.tutorialDone)return '';
  const step=s.phase==='court'
    ?(s.courtAP===5?'先看地图，再点「钱粮」核对国库与存粮。':'可以继续处理朝务，也可以下朝安排宫中日常。')
    :(s.privateAP===6?'可修习、召见人物、照顾子女或出宫。':'安排完成后点「就寝」，结算并进入下月。');
  return `<div class="tutorial-mini"><b>初入大梁</b><p>${step}</p>${btn('查看流程 →','modal',['tutorial'],'link-btn')}</div>`;
}
function tutorialBody(){
  const steps=[
    ['看地图','点击大梁城池，查看人口、民心、守军、知府和地方资源。',s.turn>0||!!ui.selected],
    ['处理朝务','在「国事」「家事」中处理奏报、突发事件和人物故事。',s.turn>0||s.courtAP<5],
    ['查看钱粮','核对国库、存粮、税收与军饷，再决定是否建设或练兵。',s.turn>0||ui.tab==='户'],
    ['安排人手','官员、案件、建设和他国动态都能从「更多事务」进入。',s.turn>0||['吏','刑','工'].includes(ui.tab)],
    ['下朝见人','另有6次安排，可修习、召见、选秀、照顾子女或出宫。',s.turn>0||s.phase==='private'],
    ['就寝过月','地方、工程、人物关系与故事会继续变化，再进入下月。',s.turn>0]
  ];
  const current=steps.findIndex(x=>!x[2]);
  return `<div class="tutorial-callout"><b>${current<0?'基本流程已了解':'下一步：'+steps[current][0]}</b><p>${current<0?'想看某个人的经历，可从顶部「人间簿」进入；世界动态在「记事」里。':steps[current][1]}</p></div><div class="tutorial-steps">${steps.map((x,i)=>`<div class="tutorial-step ${x[2]?'done':i===current?'current':''}"><span>${x[2]?'✓':i+1}</span><div><b>${x[0]}</b><p>${x[1]}</p></div></div>`).join('')}</div><div class="inline-actions">${!s.flags.tutorialDone?btn('跳过引导','tutorialDismiss',[],''):''}${btn('玩法说明','modal',['help'],'link-btn')}</div>`;
}
function deskTitle(title,sub,extra=''){return `<div class="desk-title"><div><h2>${title}</h2><p>${sub}</p></div>${extra}</div>`;}
 function desk(){if(s.lost)return `<section class="desk">${deskTitle('朝局失控','本局已结束，故事和家史已保留。')}<div class="end-splash">${btn('存档与重新开始','modal',['settings'],'primary btn')}${s.children.some(id=>game.npc(id)?.age>=18)?btn('选择成年皇嗣','modal',['children'],'btn'):''}</div></section>`;
  return `<section class="desk">${s.phase==='court'?courtDesk():privateDesk()}</section>`;}
  function incidentInbox(){const incidents=game.readyIncidents();return `<div class="incident-inbox"><div class="section-title"><h3>本月奏报</h3><small>每月必有一件新大事</small></div>${incidents.map(i=>`<div class="small-event ${i.followup?'followup':''}"><div><h3>${esc(i.title)}</h3><p>${esc(i.category)} · ${i.followup?'旧事续报':'当月急报'} · 剩 ${Math.max(0,i.expires-s.turn)} 个月</p></div>${btn('查看','modal',['incident',i.id],'link-btn')}</div>`).join('')||empty('暂无待批急报。')}</div>`;}
  function foreignNewsBody(){return `<div class="notice">各国每月都会处理自己的粮税、军务和边市。关系涨跌并非只由你决定；十回合一到，至少有一国会把战火烧到大梁边城。</div><div class="panel-grid">${s.countries.map(c=>{const cities=s.regions.filter(r=>r.owner===c.id),notes=(c.chronicle||[]).slice(0,5);return `<div class="panel-card"><h3>${esc(c.name)} <small>· ${cities.length}城</small></h3><p>关系 ${c.relation} · 繁荣 ${c.prosperity} · 军力 ${c.power}<br>国库 ${num(c.treasury||0)} · 粮仓 ${num(c.stock||0)}</p><div class="clan-history">${notes.map(n=>`<p><span class="gold">${esc(`昭宁${Math.floor(n.turn/12)+1}年${n.turn%12+1}月`)}　</span>${esc(n.text)}</p>`).join('')||'<p>暂无新报。</p>'}</div></div>`;}).join('')}</div>`;}
  function courtDesk(){
  if(ui.selected){const q=ui.selected;if(q.kind==='region'){const r=game.region(q.id),o=game.output(r),gov=game.npc(r.governor);return deskTitle(esc(r.name)+'府',`${r.tag} · ${r.owner==='rebel'?'叛乱中 · 无税粮收入':'本国城池'}`,btn('返回政务','clearSelection',[],'link-btn'))+`<div class="stats-row">${stat('人口',r.population,'人')}${stat('守军',r.garrison,'人')}${stat('民心',r.loyalty,'/100')}${stat('月产粮',o.grain,'石')}${stat('月税收',o.money,'两')}${stat('木材',o.wood)+stat('铁矿',o.iron)+stat('战马',o.horses)}</div><p class="muted-note">知府：${gov?btn(esc(gov.name),'profile',[gov.id],'link-btn'):'空缺'}　·　繁荣 ${r.prosperity}　·　农业 ${r.buildings.farm}级 / 商业 ${r.buildings.market}级 / 工矿 ${r.buildings.mine}级</p><div class="inline-actions">${r.owner==='rebel'?btn('派兵平叛 · 银240 粮350','run',['suppress',[r.id]],'primary'):btn('赈济 · 银180 粮220','run',['aid',[r.id]],'primary')}${btn('建设','modal',['construction',r.id])}${btn('调任知府','picker',['governor',r.id])}</div>`;}
   if(q.kind==='country'){const c=s.countries.find(c=>c.id===q.id),city=game.region(q.city),count=s.regions.filter(r=>r.owner===c.id).length;return deskTitle(esc(c.name)+(city?' · '+esc(city.name):''),city?`归属${esc(c.name)} · ${city.royal?'王都':esc(city.tag)} · ${esc(c.desc)}`:esc(c.desc),btn('返回政务','clearSelection',[],'link-btn'))+`<div class="stats-row">${stat('关系',c.relation,'/100')}${stat('繁荣',c.prosperity,'/100')}${stat('军力',c.power,'/100')}${stat('城池',count,'座')}${city?stat('本城人口',city.population,'人')+stat('本城守军',city.garrison,'人'):''}</div><p class="muted-note">${c.war?'两国正在交战':c.alliance?'双方已经结盟':c.trade?'双方正在贸易':c.relation>=15?'两国关系好感':c.relation<0?'两国关系紧张':'两国关系普通'}。${c.trade?'每月获得税银和资源。':'关系达15可贸易。'}</p><div class="inline-actions"><span class="diplomacy-label">派使者：</span>${btn('交好','run',['diplomacy',[c.id,'gift']],'primary')}${btn('贸易','run',['diplomacy',[c.id,'trade']])}${btn('结盟','run',['diplomacy',[c.id,'alliance']])}${btn(c.war?'议和':'宣战','countryWar',[c.id],'danger')}</div><p class="muted-note diplomacy-costs">交好：银180 · 贸易：银260、关系≥15 · 结盟：银400、关系≥50 · ${c.war?'议和银500':'宣战前可查看军情'}</p>`;}
   return deskTitle('荒地','与本国城池相邻才能开拓。',btn('返回政务','clearSelection',[],'link-btn'))+`<p class="muted-note">开拓后增加8000人口；建好农田、商区等建筑才有产出。</p><div class="stats-row">${stat('银两',500,'两')}${stat('粮食',400,'石')}${stat('木材',80)}</div>${btn('开拓','run',['exploreTile',[q.x,q.y]],'primary btn')}`;
  }
   if(ui.tab==='策'||ui.tab==='奏'){
   const nation=ui.tab==='策';
   const stories=game.readyStories(ui.tab),story=stories[0];
   const incident=nation?game.readyIncidents()[0]:null;
   const pendingIncidents=nation?game.readyIncidents().length:0;
   const backlog=stories.length+pendingIncidents;
   const title=nation?'本月要事':'大臣家事';
   const sub=nation?'先处理一件最紧要的事，其余可以稍后。':'大臣与家族的故事会继续推进，不必一次看完。';
   const focused=incident?incidentCard(incident):story?storyCard(story):`<div class="main-event"><h3>${nation?'眼下没有急报':'暂时没有新的家事'}</h3><p>${nation?'钱粮、州府和边境仍会照常变化。':'人物会继续生活，新的来信与故事会在后续月份出现。'}</p></div>`;
   return deskTitle(title,sub,tag(nation?'朝堂':'家事'))+
     `<div class="focus-task">${focused}</div>
      <div class="lite-footer">
        <span>${backlog? `另有 ${Math.max(0,backlog-(incident?1:story?1:0))} 件待看`:'暂无其他待办'}</span>
        <div class="inline-actions">
          ${nation&&pendingIncidents>1?btn('全部急报','modal',['incidentInbox']):''}
          ${stories.length>1?btn('其他故事','modal',['chronicle']):''}
          ${btn('更多事务','modal',['quickMenu'],'link-btn')}
        </div>
      </div>`;
  }
  if(ui.tab==='吏')return deskTitle('官员','点击姓名看档案，点击调任换官。',btn('全部官职 →','modal',['offices'],'link-btn'))+officeTable();
  if(ui.tab==='户'){const b=game.budget();return deskTitle('钱粮收支','查看收支，调整税率。',btn('收支明细 →','modal',['finance'],'link-btn'))+arrearsPanel()+`<div class="stats-row">${stat('月收入',b.income,'两')}${stat('月支出',b.upkeep,'两')}${stat('月结余',b.net,'两')}${stat('月余粮',b.grainNet,'石')}${stat('税率',s.tax,'%')}</div><div class="inline-actions">${btn('低税 8%','run',['tax',[8]])}${btn('常税 12%','run',['tax',[12]],'primary')}${btn('高税 18%','run',['tax',[18]])}</div><p class="muted-note" style="margin-top:12px">加税增收、降低民心。农田产粮，商区收税，军队消耗钱粮。</p>`;}
  if(ui.tab==='兵')return deskTitle('军队','征兵、练兵、造武器。',btn('军情详情 →','modal',['military'],'link-btn'))+militaryPanel();
  if(ui.tab==='刑')return deskTitle('案件','先调查，再决定是否问罪。',btn('全部案件 →','modal',['cases'],'link-btn'))+caseList(2);
  return deskTitle('建设','每月开工1项，完工后生效。',btn('选择州府 →','modal',['construction'],'link-btn'))+`<div class="panel-grid">${Object.entries(BUILDINGS).slice(0,3).map(([k,v])=>`<div class="panel-card"><h3><span class="gold">${v.icon}</span> ${v.name}</h3><p>${v.desc}</p><div class="inline-actions">${btn('选择州府','modal',['construction','r0',k])}</div></div>`).join('')}</div>`;
 }
 function privateDesk(){
  if(ui.tab==='内')return deskTitle('今日安排','不必把次数用完；挑一件想做的事就可以过月。',tag('宫中日常'))+`<div class="practice-strip"><span>修习</span>${[['literature','读书'],['military','习武'],['art','练艺']].map(([k,t])=>btn(t,'run',['practice',[k]],'practice-btn')).join('')}</div><div class="daily-shortcuts"><article><b>见一位故人</b><p>聊近况、问候或听听心事。</p>${btn('召见人物','modal',['relations'],'primary')}</article><article><b>看看家中</b><p>照顾皇嗣，或查看亲近之人的近况。</p>${btn('查看家人','modal',['children'])}</article><article><b>逛一逛京城</b><p>探店、买物、偶遇熟人。</p>${btn('出宫','modal',['outing'])}</article></div>`;
  if(ui.tab==='宝')return deskTitle('宝物','送对喜好，好感加得更多。',btn('打开宝库 →','modal',['treasures'],'link-btn'))+treasureList(3);
  if(ui.tab==='东厂')return deskTitle('东厂','查人、寻人、寻宝。',btn('东厂事务 →','modal',['agency'],'link-btn'))+`<div class="stats-row">${stat('情报',s.intel,'/100')}<div class="stat-box"><small>东厂提督</small>${btn(esc(game.npc(s.offices['东厂提督'])?.name||'空缺'),'profile',[s.offices['东厂提督']],'link-btn')}</div></div><div class="inline-actions">${btn('调查某人','picker',['investigate'], 'primary')}${btn('找人才 · 银180','run',['agency',['talent']])}${btn('找妃嫔 · 银160','run',['agency',['consort']])}${btn('找宝物 · 银160','run',['agency',['treasure']])}${btn('训练东厂 · 银140','run',['agency',['train']])}</div>`;
  if(ui.tab==='后宫')return deskTitle('后宫','召见妃嫔，培养感情。',btn('查看后宫 →','modal',['harem'],'link-btn'))+`<div class="people-grid">${s.people.filter(p=>p.consort&&!p.dead).slice(0,2).map(personRow).join('')||empty('暂无妃嫔。')}</div><div class="inline-actions">${btn('选秀','modal',['selection'])}${btn('召见人物','modal',['relations'])}</div>`;
  if(ui.tab==='重华')return deskTitle('子女','照顾与培养皇嗣。',btn('查看子女 →','modal',['children'],'link-btn'))+(s.children.length?`<div class="people-grid">${s.children.slice(0,2).map(id=>personRow(game.npc(id))).join('')}</div>`:empty('暂无子女。侍寝可能有孕，孕期9个月。'));
  return deskTitle('出宫','逛店、买宝物、偶遇熟人。',btn('全部去处 →','modal',['outing'],'link-btn'))+`<div class="panel-grid">${[['teahouse','听雨茶楼','银40 · 听消息'],['market','东市宝铺','银120 · 买宝物'],['theatre','春和戏楼','银60 · 看戏、偶遇']].map(([k,t,d])=>`<div class="panel-card"><h3>${t}</h3><p>${d}</p><div class="inline-actions">${btn('前往 · 1行动','run',['outing',[k]],'primary')}</div></div>`).join('')}</div>`;
 }
 function officeTable(defs=OFFICE_DEFS){return `<table class="list-table"><thead><tr><th>官职 / 职责</th><th>现任</th><th>政 / 文 / 武</th><th>任免</th></tr></thead><tbody>${defs.map(([o,d])=>{const p=game.npc(s.offices[o]);return `<tr><td>${o}<small style="display:block;font-size:9px;margin-top:4px">${d}</small></td><td>${p?btn(esc(p.name),'profile',[p.id],'link-btn'):'空缺'}</td><td>${p?(p.admin||0)+' / '+(p.literature||0)+' / '+(p.military||0):'—'}</td><td>${btn('调任','picker',['office',o])}</td></tr>`;}).join('')}</tbody></table>`;}
  function militaryPanel(){const fronts=(s.invasions||[]).map(w=>{const c=s.countries.find(c=>c.id===w.country),r=game.region(w.region);return `<div class="panel-card danger-card"><h3>${esc(c?.name||'敌军')}进攻${esc(r?.name||'边城')}</h3><p>还需守 ${w.remaining} 个月 · 已守 ${w.held} 次 · 失利 ${w.lost} 次<br>敌方军力 ${c?.power||0} · 守军 ${r?.garrison||0}</p><div class="inline-actions">${btn(w.preparedTurn===s.turn?'本月已增援':'增援 · 银120 粮160','run',['prepareDefense',[w.id]],'primary',w.preparedTurn===s.turn)}${btn('派使者议和','countryWar',[w.country],'danger')}</div></div>`;}).join('');return `<div class="stats-row">${stat('士兵',s.soldiers,'人')}${stat('训练',s.training,'/100')}${stat('武器',s.weapons,'套')}${stat('士气',s.morale,'/100')}${stat('战力',game.combat())}</div><div class="inline-actions">${btn(s.trained?'本月已训练':'练兵 · 银140 粮180','run',['train',[]],'primary',s.trained)}${btn('征兵300 · 银240 粮300','run',['recruit',[]])}${btn('造武器300 · 银120 铁40 木30','run',['forge',[]])}</div>${fronts?`<div class="front-list"><h3>边关急报</h3>${fronts}</div>`:''}`;}
 function caseList(limit=99){return `<div class="panel-grid" style="grid-template-columns:repeat(2,1fr)">${s.cases.filter(c=>!c.closed).slice(0,limit).map(c=>{const report=c.reports?.at(-1);return `<div class="panel-card"><h3>${esc(c.title)}</h3><p>${c.source}呈报 · 涉案人 ${esc(game.npc(c.suspect)?.name)} · 证据 ${c.evidence}/3</p>${c.investigation?'<p class="gold">调查中，下月由刑部尚书汇报。</p>':''}${report?`<p>${esc(report.text)}</p>`:''}<div class="inline-actions">${btn(c.investigation?'调查中':c.evidence>=3?'证据已齐':'调查 · 银100','run',['caseAction',[c.id,'investigate']],'',!!c.investigation||c.evidence>=3)}${btn('包庇','run',['caseAction',[c.id,'protect']])}${btn('问罪','confirmCase',[c.id],c.evidence<2?'danger':'primary')}</div></div>`;}).join('')||empty('暂无待办案件。')}</div>`;}
 function personRow(p){return `<div class="person-row"><div class="mini-portrait">${Art.portrait(p)}</div><div class="person-info"><h3>${esc(p.name)} <small style="font-size:10px">${p.age}岁${p.dead?' · 已故':''}</small></h3><p>${esc(p.office||'无官职')} · ${esc(p.clan)}氏<br>好感 ${p.friend||0}　爱情 ${p.love||0}${p.dead?'':'　'+game.relationGroup(p)}</p></div>${btn('档案 →','profile',[p.id])}</div>`;}
 function treasureList(limit=99){return `<div class="panel-grid">${s.treasures.slice(0,limit).map(t=>`<div class="panel-card"><h3>${esc(t.name)}</h3><p>适合：${esc(t.hobby)}爱好者<br>喜好相符：好感+14，否则+7</p><div class="inline-actions">${btn('选择赠送人','picker',['gift',t.id],'primary')}</div></div>`).join('')||empty('暂无宝物。可出宫买，或派东厂找。')}</div>`;}
 function navbar(){
  const items=s.phase==='court'
    ?[['策','要事','本月奏报与故事'],['户','钱粮','国库、存粮与税收'],['兵','军务','军队与边境']]
    :[['内','日常','修习与会面'],['后宫','后宫','选秀与相处'],['重华','家人','照顾子女']];
  const remaining=s.phase==='court'?s.courtAP:s.privateAP;
  const can=s.phase==='court'?5:6;
  const phaseLabel=s.phase==='court'?'下朝':'就寝';
  const phaseHint=s.phase==='court'?'安排宫中日常':'结算并进入下月';
  return `<nav class="navbar simple-navbar">
    ${items.map(([k,t,d])=>btn(`<b>${t}</b><small>${d}</small>`,'tab',[k],`nav-item ${ui.tab===k&&!ui.selected?'active':''}`)).join('')}
    ${btn('更多','modal',['quickMenu'],'more-menu-btn')}
    <span class="nav-remaining">尚余 ${remaining} / ${can}</span>
    ${btn(`${phaseLabel}<small>${phaseHint}</small>`,'endPhase',[],'end-turn')}
  </nav>`;
}
function render(){const root=$('app');const scroll=root.querySelector('.feed')?.scrollTop||0;root.innerHTML=header()+`<div class="layout"><main class="main">${s.phase==='court'?mapMarkup():privateScene()}${desk()}${navbar()}</main>${feed()}</div><footer class="statusbar"><span>梁宫 · 凤阙长歌 <b>轻简体验 0.6.0</b>　｜　每月选择重点即可</span><span id="save-status">已自动存档</span><span>${btn('玩法说明','modal',['help'],'link-btn')}</span></footer>`;if(s.phase==='court'){setupMap();if(!ui.mapReady){recenter();ui.mapReady=true;}else transformMap();}const f=root.querySelector('.feed');if(f)f.scrollTop=scroll;}
 function recenter(){const v=$('map-viewport');if(!v)return;const capital=s.regions.find(r=>r.capital)||{x:20,y:15};ui.pan.z=.83;ui.pan.x=v.clientWidth/2-cx(capital.x)*ui.pan.z;ui.pan.y=v.clientHeight/2-cy(capital.y)*ui.pan.z;transformMap();}
 function overview(){const v=$('map-viewport');if(!v)return;ui.pan.z=Math.min(v.clientWidth/WORLD_MAP.width,v.clientHeight/WORLD_MAP.height)*.94;ui.pan.x=(v.clientWidth-WORLD_MAP.width*ui.pan.z)/2;ui.pan.y=(v.clientHeight-WORLD_MAP.height*ui.pan.z)/2;transformMap();}
 function focusCountry(id){const co=s.countries.find(c=>c.id===id),d=FOREIGN_REALMS[id],v=$('map-viewport');if(!co||!d||!v)return;const rows=Math.ceil(d.count/d.cols);ui.pan.z=Math.min(.75,v.clientWidth/((d.cols+2)*215),v.clientHeight/((rows+3)*170));ui.pan.x=v.clientWidth/2-cx(d.x+(d.cols-1)/2)*ui.pan.z;ui.pan.y=v.clientHeight/2-cy(d.y+(rows-1)/2)*ui.pan.z;ui.selected={kind:'country',id};render();}
 function transformMap(){const el=$('world'),v=$('map-viewport');if(!el||!v)return;const w=WORLD_MAP.width*ui.pan.z,h=WORLD_MAP.height*ui.pan.z;ui.pan.x=w<=v.clientWidth?(v.clientWidth-w)/2:Math.max(v.clientWidth-w-70,Math.min(70,ui.pan.x));ui.pan.y=h<=v.clientHeight?(v.clientHeight-h)/2:Math.max(v.clientHeight-h-70,Math.min(70,ui.pan.y));el.style.transform=`translate(${ui.pan.x}px,${ui.pan.y}px) scale(${ui.pan.z})`;v.closest('.map-area').classList.toggle('is-overview',ui.pan.z<.3);el.querySelectorAll('.national-banner').forEach(g=>g.setAttribute('transform',`scale(${Math.min(8,Math.max(1,.65/ui.pan.z))})`));}
 function setupMap(){const v=$('map-viewport');if(!v)return;let down=null;v.addEventListener('pointerdown',e=>{if(e.button!==0)return;down={x:e.clientX,y:e.clientY,px:ui.pan.x,py:ui.pan.y,moved:false};v.setPointerCapture(e.pointerId);});v.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(Math.abs(dx)+Math.abs(dy)>5)down.moved=true;if(down.moved){v.classList.add('dragging');ui.pan.x=down.px+dx;ui.pan.y=down.py+dy;transformMap();}});v.addEventListener('pointerup',e=>{if(!down)return;const moved=down.moved;down=null;v.classList.remove('dragging');if(moved)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-zone]');if(target)selectZone(target);else{ui.selected=null;render();}});v.addEventListener('pointercancel',()=>{down=null;v.classList.remove('dragging');});v.addEventListener('wheel',e=>{e.preventDefault();const rect=v.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,old=ui.pan.z,newZ=Math.max(.07,Math.min(1.6,old*(e.deltaY>0?.88:1.13)));ui.pan.x=x-(x-ui.pan.x)*newZ/old;ui.pan.y=y-(y-ui.pan.y)*newZ/old;ui.pan.z=newZ;transformMap();},{passive:false});}
 function selectZone(el){if(el.dataset.zone==='home'){recenter();return;}ui.selected={kind:el.dataset.zone,id:el.dataset.id,x:Number(el.dataset.x),y:Number(el.dataset.y)};if(ui.selected.kind==='region'){const r=game.region(ui.selected.id);if(r&&s.countries.some(c=>c.id===r.owner))ui.selected={kind:'country',id:r.owner,city:r.id};}render();}

 function modalShell(title,sub,body,foot='查看不消耗行动力。上朝、下朝行动分开计算。',cls=''){return `<div class="overlay"><section class="modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header class="modal-head"><div>${sub&&!/^[A-Z ]+$/.test(sub)?`<p class="eyebrow">${sub}</p>`:''}<h2>${title}</h2></div><div style="display:flex;gap:18px;align-items:center">${modalTrail.length?btn('‹ 返回','back',[],'link-btn'):''}${btn('×','close',[],'close')}</div></header><div class="modal-body">${ui.lastFeedback?`<div class="modal-action-feedback">${noteText(ui.lastFeedback)}</div>`:''}${body}</div><footer class="modal-foot">${foot}</footer></section></div>`;}
 function conversationBody(id){
   const p=game.npc(id),d=p?.dialogueSession;if(!p||!d)return empty('这段交谈已经结束。');
   const head='<div class="conversation-context"><b>'+esc(d.title||'闲谈')+'</b><small>'+esc(d.setting||p.location||'宫中')+' · '+esc(game.date())+'</small></div>';
   const paragraphs=(d.paragraphs||[]).map(row=>row.kind==='stage'?'<p class="conversation-stage">'+esc(row.text)+'</p>':'<div class="conversation-line npc"><small>'+esc(p.name)+'</small><p>'+esc(row.text)+'</p></div>').join('');
   return head+'<div class="conversation-scene">'+paragraphs+'</div><p class="muted-note">这次闲谈已记入人物近况。普通闲谈不会自动增加好感，也不会替女帝说出未选择的话。</p>'+btn('结束交谈','close',[],'primary btn');
  }
  function profileBody(id){const p=game.npc(id);if(!p)return empty('没有找到此人。');const tabs=['介绍','家族树','亲友关系','近期做了什么'];let content='';const active=ui.modal.tab||'介绍';
  if(active==='介绍'){content=`<p class="intro-copy" style="font-size:13px">${esc(p.bio||`${p.clan}氏族人，${p.office||'暂居故里'}。`)}</p><div class="stats-row">${stat('政务',p.admin||0)}${stat('文学',p.literature||0)}${stat('武艺',p.military||0)}${stat('才艺',p.art||0)}</div><p class="muted-note">家世：${esc(s.clans.find(c=>c.id===p.clan)?.name||'未知')}　·　喜好：${esc(p.hobby||'未知')}<br>婚姻：${p.spouse?esc(game.npc(p.spouse)?.name||'不详')+(game.npc(p.spouse)?.dead?'（已故）':''):p.consort?'宫中伴侣':'未婚'}　·　性格：${esc(p.personality||'未知')}</p>${s.phase==='private'&&!p.dead&&id!==s.player.id?`<div class="inline-actions">${[['chat','闲谈'],['care','关心'],['activity','同游'],['flirt','暧昧'],['scold','责备'],['sleep','侍寝']].filter(([k])=>p.age>=18||['chat','care','activity'].includes(k)).map(([k,t])=>btn(t,'run',['interact',[id,k]],k==='chat'?'primary':'')).join('')}${btn('赏赐','picker',['gift-person',id])}</div>`:''}`;}
  else if(active==='家族树')content=familyBody(p);
  else if(active==='亲友关系'){const connections=game.alive().filter(q=>q.id!==p.id).map(q=>({q,b:game.bond(p.id,q.id)})).filter(({q,b})=>b.friend!==0||b.love!==0||q.clan===p.clan||q.spouse===p.id);content=connections.sort((a,b)=>Math.abs(b.b.friend)-Math.abs(a.b.friend)).map(({q,b})=>`<div class="relation-line">${btn(esc(q.name),'profile',[q.id],'link-btn')}<span>${q.spouse===p.id?'夫妻':q.parents?.some(x=>p.parents?.includes(x))&&q.clan===p.clan?'兄弟姐妹':b.label!=='相识'?esc(b.label):q.clan===p.clan?'同族':b.friend<-10?'不睦':b.friend>15?'亲友':'相识'}</span><small>交情 ${b.friend} · 爱情 ${b.love}</small></div>`).join('')||empty('暂无往来记录。');}
  else content=`<ul class="recent-list">${(p.recent||[]).map(r=>`<li><small>昭宁${Math.floor(r.turn/12)+1}年${r.turn%12+1}月</small>${esc(r.text)}</li>`).join('')||'<li>暂无近况。</li>'}</ul>`;
  return `<div class="profile-head"><div class="profile-portrait">${Art.portrait(p)}</div><div><h3>${esc(p.name)} ${p.courtesy?`<small style="font-size:12px">字${esc(p.courtesy)}</small>`:''}</h3><p>${p.age}岁 · ${esc(p.office||'无官职')} ${p.dead?'· 已故':''}<br>${esc(p.personality||'未知')} · ${esc(p.clan)}氏</p><div class="profile-meters"><span>好感<b>${p.friend||0}</b></span><span>爱情<b>${p.love||0}</b></span><span>忠诚<b>${p.loyalty||0}</b></span></div></div></div><div class="page-tabs">${tabs.map(t=>btn(t,'profileTab',[t],active===t?'active':'')).join('')}</div>${content}`;
 }
 function familyBody(p){const c=s.clans.find(c=>c.id===p.clan);const parents=(p.parents||[]).map(id=>game.npc(id)).filter(Boolean),grandparents=[...new Set(parents.flatMap(q=>q.parents||[]))].map(id=>game.npc(id)).filter(Boolean),siblings=s.people.filter(q=>q.id!==p.id&&q.parents?.length&&q.parents.some(id=>p.parents?.includes(id))),children=s.people.filter(q=>q.parents?.includes(p.id));
  const nodes=(arr)=>arr.map(q=>btn(`${esc(q.name)}<small>${q.dead?'已故':q.age+'岁'} · ${esc(q.office||'族人')}</small>`,'profile',[q.id],'family-node')).join('')||'<span class="muted-note">暂无记录</span>';
  return `<div class="family-generation"><p class="family-heading">祖辈</p><div class="family-nodes">${nodes(grandparents)}</div><p class="family-heading">父母</p><div class="family-nodes">${nodes(parents)}</div><p class="family-heading">本人 · 配偶 · 同胞</p><div class="family-nodes">${nodes([p,...(p.spouse&&game.npc(p.spouse)?[game.npc(p.spouse)]:[]),...siblings])}</div><p class="family-heading">子女</p><div class="family-nodes">${nodes(children)}</div></div>${c?`<div class="profile-section"><h3>${c.name} · 家族史</h3><div class="clan-history">${c.history.map((t,i)=>`<p><span class="gold">${['先世','前朝','当下'][i]}　</span>${esc(t)}</p>`).join('')}</div><div class="family-ties">${esc(c.ties)}<br>重视：${c.interest}　·　世家势力 ${c.power}　·　支持朝廷 ${c.attitude}</div></div>`:''}`;
 }
 function storyBody(story){if(!story)return empty('未找到故事。');const row=game.storyText(story),def=STORY_DEFS.find(d=>d.id===story.def);if(story.status==='complete')return storyHistoryBody(story);return `${tag(story.type)} ${story.country?tag(s.countries.find(c=>c.id===story.country)?.name||'邦交'):''} ${tag('第 '+(story.stage+1)+' / '+game.storyLength(story)+' 章')}<div class="story-scene">${esc(row[0])}</div><div class="stance-row">${game.storyStances(story).map(({p,side})=>`<span class="stance">${esc(p.name)} · 支持方案${side+1}</span>`).join('')}</div>${story.due>s.turn?`<div class="notice">后续还需 ${story.due-s.turn}个月。</div>`:[0,1].map(i=>`<button class="story-choice" data-do="run" data-args="${esc(JSON.stringify(['decide',[story.id,i]]))}"><b>方案${i+1} · ${esc(row[i+1])}</b><small>${effectPreview(row[i+3],story)}${story.country?' · '+(i===0?'相关国家关系 +10':'相关国家关系 -8'):''}<br>支持：好感+3、忠诚+1；反对：好感-3、忠诚-1。上朝行动-1。</small></button>`).join('')}${story.history.length?storyHistoryBody(story):''}`;}
 function effectPreview(e,story){const actor=game.npc(story?.actors?.[0]),other=game.npc(story?.actors?.[1]),name=actor?.name||'相关人物',bondName=actor&&other?`${actor.name}与${other.name}交情`:'双方交情',labels={morale:'士气',money:'银',grain:'粮',wood:'木',iron:'铁',horses:'马',stability:'稳定',friend:name+'好感',love:name+'爱情',loyalty:name+'忠诚',bond:bondName,evidence:'案件证据',art:'艺',literature:'文',military:'武',clanDelta:(e.clan||actor?.clan||'相关')+'氏支持'};return Object.entries(e).filter(([k])=>labels[k]).map(([k,v])=>labels[k]+' '+fmt(v)).join(' · ')||'等待后续';}
 function storyHistoryBody(st){return `<div class="profile-section"><h3>${esc(st.title)} · 前情</h3>${st.history.map((h,i)=>`<div class="story-record"><h3>第${i+1}章 · ${esc(h.choice)}</h3><p>昭宁${Math.floor(h.turn/12)+1}年${h.turn%12+1}月 · ${esc(h.result)}</p></div>`).join('')||empty('尚未处理。')}</div>`;}
 function constructionBody(){let r=game.region(ui.modal.id||'r0');if(!r||r.owner!=='liang')r=s.regions.find(r=>r.owner==='liang');if(!r)return empty('暂无可建设的州府。');return `<div class="page-tabs">${s.regions.filter(r=>r.owner==='liang').map(q=>btn(q.name,'constructionRegion',[q.id],q.id===r.id?'active':'')).join('')}</div><p class="muted-note">${r.name} · 本月${s.built?'已开工':'可开工'}。几级就建几个月，最高5级。</p><div class="panel-grid" style="margin-top:16px">${Object.entries(BUILDINGS).filter(([k])=>k!=='palace'||r.capital).map(([k,d])=>{const level=r.buildings[k],b=s.builds.find(b=>b.region===r.id&&b.key===k),factor=1+level*.7;return `<div class="panel-card build-card"><h3>${d.icon} ${d.name}</h3><div class="level">${'◆'.repeat(level)}${'◇'.repeat(5-level)} ${level}/5级</div><p>${d.desc}</p>${b?`<div class="progress"><i style="width:${(1-b.remaining/b.total)*100}%"></i></div><p>在建 ${b.level}级 · 余 ${b.remaining}个月</p>`:level>=5?'<p>已满级</p>':`<p>银 ${Math.ceil(d.money*factor)} · 木 ${Math.ceil(d.wood*factor)} · 铁 ${Math.ceil(d.iron*factor)}<br>工期 ${level+1}个月</p>`}<div class="inline-actions">${btn(b?'在建':level>=5?'已满级':'升级','run',['build',[r.id,k]],'primary',!!b||level>=5||s.built)}</div></div>`;}).join('')}</div>${s.builds.length?`<div class="profile-section"><h3>在建工程</h3>${s.builds.map(b=>`<p class="muted-note" style="margin-top:10px">${game.region(b.region).name} · ${BUILDINGS[b.key].name} ${b.level}级 · 剩余 ${b.remaining}/${b.total}个月</p>`).join('')}</div>`:''}`;}
 function arrearsPanel(){return s.flags.arrears?`<div class="notice treasury-alert"><b>军饷还欠 ${num(s.flags.arrears)}两</b><p>欠饷${s.flags.deficitMonths||1}个月，兵变风险约 ${Math.round(game.mutinyRisk())}%。余银会自动补饷，也可手动补发。</p>${btn('补发欠饷 · 银'+num(Math.min(s.money,s.flags.arrears)),'run',['repayArrears',[]],'primary',s.money<=0||s.phase!=='court')}</div>`:'';}
 function financeBody(){const b=game.budget();return arrearsPanel()+`<div class="stats-row">${stat('月收入',b.income,'两')}${stat('月支出',b.upkeep,'两')}${stat('月结余',b.net,'两')}${stat('总人口',b.population)}</div><p class="muted-note">军饷 ${b.army} · 官俸 ${b.civil} · 宫廷 ${b.palace} · 工程维护 ${b.projects}<br>产粮 ${b.grain} · 耗粮 ${b.food} · 月余粮 ${fmt(b.grainNet)}<br>月产木材 ${b.wood} · 铁矿 ${b.iron} · 战马 ${b.horses} · 贸易收入 ${b.trade}</p><div class="inline-actions">${[8,12,18].map(rate=>btn((rate===8?'低税':rate===12?'常税':'高税')+' '+rate+'%','run',['tax',[rate]],s.tax===rate?'primary':'')).join('')}</div><table class="list-table" style="margin-top:20px"><thead><tr><th>州府</th><th>人口</th><th>民心</th><th>粮产</th><th>税银</th><th>木材 · 铁矿 · 战马</th></tr></thead><tbody>${s.regions.filter(r=>r.owner==='liang').map(r=>{const o=game.output(r);return `<tr><td>${esc(r.name)}</td><td>${num(r.population)}</td><td>${r.loyalty}</td><td>${o.grain}</td><td>${o.money}</td><td>木材 ${o.wood} · 铁矿 ${o.iron} · 战马 ${o.horses}</td></tr>`;}).join('')}</tbody></table><div class="notice">现有资源：银 ${num(s.money)} / 粮 ${num(s.grain)} / 木材 ${s.wood} / 铁矿 ${s.iron} / 战马 ${s.horses}。缺粮减人口，欠饷减士气；民心低于18可能叛乱。</div>`;}
 function candidatesBody(type){const isExam=type==='exam',offer=isExam?s.exam:s.selection;if(!offer)return empty(isExam?'暂无考生。':'暂无人选，可派东厂寻人。');const waiting=s.people.filter(p=>p.location==='掖庭'&&!p.consort&&!p.dead).length,occupied=s.people.filter(p=>p.consort&&!p.dead).length,ids=offer.ids.filter(id=>!offer.chosen.includes(id)&&(!isExam?game.npc(id)?.location==='掖庭':true));const max=Number.isInteger(offer.maxChoices)?offer.maxChoices:Math.max(0,game.capacity()-occupied);const selectionNotice=`4年选秀一次。本届可选 ${max} 人，已选 ${offer.chosen.length} 人；后宫 ${occupied}/${game.capacity()}，掖庭候选 ${waiting}/15。每人银100、上朝行动1次。${offer.closed?'本届已结束。未选者留掖庭，可送回家。':'可选人入宫、送回家，或结束选秀。'}`;return `<div class="notice">${isExam?`每年科举一次，最多选3人。已选 ${offer.chosen.length}/3 人。<br>${game.examCost()===0?'首次录取免银两，之后每人60两。':'每人需60两。'}每次上朝行动-1。`:selectionNotice}</div>${!isExam?`<div class="inline-actions selection-controls">${btn('结束选秀（免费）','run',['selectionClose',[]],'primary',offer.closed||s.phase!=='court')}${offer.closed?tag('已结束 · 候选留掖庭'):''}</div>`:''}<div class="people-grid">${ids.map(id=>{const p=game.npc(id),n=p.selectionNote||{};return `<div class="panel-card ${isExam?'exam-card':'selection-card'}"><div style="display:flex;gap:12px;align-items:center"><div class="mini-portrait">${Art.portrait(p)}</div><div><h3>${esc(p.name)} · ${p.age}岁</h3><p>${esc(p.clan)}氏 · ${esc(p.personality)}<br>政 ${p.admin} / 文 ${p.literature} / 武 ${p.military} / 艺 ${p.art}</p></div></div>${!isExam?`<p>家世：${esc(n.rank||p.clan+'氏族人')}<br>外貌：${esc(n.appearance||'容貌清秀，举止端正')}<br>才艺：${esc(n.talent||p.hobby||'尚待了解')}<br>性情：${esc(n.virtue||p.personality||'尚待了解')}</p>`:''}<p>爱好 ${esc(p.hobby)} · 爱情 ${p.love}</p><div class="inline-actions">${btn('档案','profile',[id])}${btn(isExam?(game.examCost()===0?'录取 · 首次免费':'录取 · 银60'):'选入宫 · 银100','run',[isExam?'examChoose':'selectionChoose',[id]],'primary',offer.closed||s.phase!=='court')}${!isExam?btn('送回家 · 1行动','run',['selectionDismiss',[id]],'',s.phase!=='court'):''}</div></div>`;}).join('')||empty(isExam?'本届已选完。':waiting?'本届已选完，其他候选仍在掖庭。':'本届已选完。')}</div>`;}
 function pickerBody(){const mode=ui.modal.mode,target=ui.modal.target;if(mode==='gift-person')return `<p class="muted-note">将宝物赏给${esc(game.npc(target)?.name)}，每次下朝行动-1。</p><div class="panel-grid" style="margin-top:15px">${s.treasures.map(t=>`<div class="panel-card"><h3>${esc(t.name)}</h3><p>喜好：${esc(t.hobby)}</p><div class="inline-actions">${btn('赏赐','run',['gift',[target,t.id]],'primary')}</div></div>`).join('')||empty('宝库为空。')}</div>`;
   let pool=game.alive().filter(p=>p.age>=18&&p.id!==s.player.id);if(['office','governor','agency-appoint'].includes(mode))pool=pool.filter(p=>!p.consort);if(mode==='office'){const appointed=new Set(Object.values(s.offices));pool=pool.filter(p=>appointed.has(p.id)||p.office==='新科进士');}if(mode==='gift')pool=game.alive();const group=ui.modal.group||'全部';if(group!=='全部')pool=pool.filter(p=>game.relationGroup(p)===group);
   const actionLabel={office:'任职',governor:'任知府',gift:'赏赐',investigate:'调查','agency-appoint':'任厂督'}[mode]||'选择';const officeName=id=>Object.entries(s.offices).find(([,who])=>who===id)?.[0];return `<div class="page-tabs">${['全部','暧昧','好友','普通','疏远','厌恶'].map(t=>btn(t,'pickerFilter',[t],t===group?'active':'')).join('')}</div><p class="muted-note">${{office:'朝中现任官员与新科进士均可调任。银30、上朝行动1次。',governor:'银40、上朝行动1次。政务影响产出，新旧任好感会变。',gift:'下朝行动1次，送出宝物。点击头像看档案。',investigate:'银110、下朝行动1次。只查线索，不定罪。','agency-appoint':'银90、下朝行动1次。旧任可能不满。'}[mode]||''}</p><div class="people-grid" style="margin-top:16px">${pool.map(p=>`<div class="person-row"><button class="mini-portrait" aria-label="查看${esc(p.name)}档案" data-do="profile" data-args="${esc(JSON.stringify([p.id]))}">${Art.portrait(p)}</button><div class="person-info"><h3>${esc(p.name)}</h3><p>${esc(officeName(p.id)||p.office)}<br>政 ${p.admin||0} · 文 ${p.literature||0} · 武 ${p.military||0}<br>好感 ${p.friend||0} · 忠诚 ${p.loyalty||0}</p></div>${btn(actionLabel,'pickPerson',[p.id],'primary')}</div>`).join('')}</div>`;}
 function relationsBody(){const group=ui.modal.group||'全部',pool=game.alive().filter(p=>group==='全部'||game.relationGroup(p)===group);return `<div class="page-tabs">${['全部','暧昧','好友','普通','疏远','厌恶'].map(t=>btn(t,'relationFilter',[t],t===group?'active':'')).join('')}</div><p class="muted-note" style="margin-bottom:14px">好感是交情，爱情是爱意。初始爱情为0，人物也会自行交往。</p><div class="people-grid">${pool.map(personRow).join('')||empty('此类暂无人物。')}</div>`;}
 function chronicleBody(){return `<div class="page-tabs">${btn('世家全览','modal',['clans'])}${btn('本朝家史','modal',['history'])}</div>${s.stories.map(st=>`<div class="story-record"><h3>${esc(st.title)} ${tag(st.type)} ${tag(st.status==='complete'?'已结':st.due>s.turn?'等待后续':'待处理')}</h3><p>相关人物：${st.actors.map(id=>esc(game.npc(id)?.name||'故人')).join('、')}<br>已完成 ${st.history.length}章${st.status==='active'&&st.due>s.turn?'，下阶段还需 '+(st.due-s.turn)+'个月':''}</p><div class="inline-actions">${btn('查看事件','story',[st.id])}${btn('前情','storyHistory',[st.id])}</div></div>`).join('')}`;}
 function haremBody(){const people=s.people.filter(p=>p.consort&&!p.dead),waiting=s.people.filter(p=>p.location==='掖庭'&&!p.consort&&!p.dead),rooms=['坤宁宫',...Array.from({length:(game.capacity()-1)/2},(_,i)=>'偏殿'+(i+1))];return `<p class="muted-note">皇后独住，其余每殿2人。后宫每升1级，多住2人。当前容量 ${people.length}/${game.capacity()}；掖庭候选 ${waiting.length}/15。</p><div class="panel-grid" style="margin-top:16px">${rooms.map(room=>`<div class="panel-card"><h3>${room}</h3><p>${room==='坤宁宫'?'皇后独居 · 1人':'偏殿 · 最多2人'}</p>${people.filter(p=>p.room===room).map(p=>`<div style="margin-top:12px">${btn(esc(p.name)+' →','profile',[p.id],'link-btn')}<p>好感 ${p.friend} · 爱情 ${p.love}</p></div>`).join('')||'<p>尚无入住</p>'}</div>`).join('')}</div><div class="profile-section"><h3>掖庭 · 候选住处</h3><p class="muted-note">未册封者住在掖庭，最多15人。上朝时可送回家。</p><div class="people-grid">${waiting.map(p=>`<div class="person-row"><button class="mini-portrait" aria-label="查看${esc(p.name)}档案" data-do="profile" data-args="${esc(JSON.stringify([p.id]))}">${Art.portrait(p)}</button><div class="person-info"><h3>${esc(p.name)} · ${p.age}岁</h3><p>${esc(p.selectionNote?.rank||p.clan+'氏')}<br>好感 ${p.friend} · 爱情 ${p.love}</p></div>${s.phase==='court'?btn('送回家 · 1行动','run',['selectionDismiss',[p.id]],''):'<span class="muted-note">请上朝后处理</span>'}</div>`).join('')||empty('暂无候选。')}</div><div class="inline-actions">${btn('选秀','modal',['selection'])}${btn('修建后宫','modal',['construction','r0'])}${btn('全部关系','modal',['relations'])}</div><div class="notice">侍寝：成年、非近亲、未婚即可直接选择；每次消耗1次下朝行动，男女均可有子。孕期9个月。</div>`;}
 function childrenBody(){return `${s.children.length?s.children.map(id=>{const p=game.npc(id);return `<div class="panel-card" style="margin-bottom:12px"><h3>${esc(p.name)} · ${p.age}岁</h3><p>父母：${p.parents.map(id=>esc(game.npc(id)?.name)).join('、')}<br>文 ${p.literature} / 武 ${p.military} / 艺 ${p.art} · 健康 ${p.health} · 亲近 ${p.friend}</p><div class="inline-actions">${btn('档案','profile',[id])}${[['care','照顾'],['literature','教文'],['military','教武'],['art','教艺']].map(([k,t])=>btn(t,'run',['childCare',[id,k]])).join('')}${p.age>=18?btn('传位','succession',[id],'primary'):''}</div></div>`;}).join(''):empty('暂无子女。')}${s.pregnancy?`<div class="notice">已有身孕，预计 ${s.pregnancy.due-s.turn}个月后出生。</div>`:''}<p class="muted-note">55岁可传位给成年子女，继续当前王朝。</p>`;}
 function quickMenuBody(){
  const rows=s.phase==='court'
    ?[
      ['tab','奏','大臣家事','人物私事、家族事件与关系故事'],
      ['tab','吏','官员','任免调职、百官与科举'],
      ['tab','刑','案件','调查、证据与处置'],
      ['tab','工','建设','修建州府设施、改善产出'],
      ['modal','foreignNews','诸国动态','外交关系、军力与边境消息'],
      ['modal','finance','收支明细','查看每月收入、支出与欠饷'],
      ['modal','life','人物簿','查看人物性格、家世与家谱'],
      ['modal','chronicle','故事记录','查看全部故事与后续']
    ]
    :[
      ['tab','宝','宝物','购买物件，按喜好赠礼'],
      ['tab','东厂','东厂事务','查人、寻人、寻宝与消息'],
      ['modal','outing','出宫','店铺、街市与偶遇'],
      ['modal','selection','选秀','查看候选人、册封或结束选秀'],
      ['modal','relations','人物关系','按关系查看可互动人物'],
      ['modal','life','人物簿','查看人物性格、家世与家谱'],
      ['modal','chronicle','故事记录','查看来信、邀约与事件后续']
    ];
  return `<p class="quick-menu-intro">${s.phase==='court'?'常用事务留在主界面；需要深入管理时再打开这里。':'日常只需安排一两件事，其余人物生活和关系会随月份继续变化。'}</p><div class="quick-menu-grid">${rows.map(([kind,key,title,desc])=>`<article class="quick-menu-card">${kind==='tab'?btn(title,'quickTab',[key],'shortcut-button'):btn(title,'modal',[key],'shortcut-button')}<p>${desc}</p></article>`).join('')}</div>`;
}
function renderModal(){const m=ui.modal;if(!m)return;let title='',sub='',body='',foot;switch(m.type){
  case'intro':title='昭宁元年 · 登基';sub='大梁的故事，从这一日开始';body=`<div class="intro-art">${Art.palaceScene()}</div><p class="intro-copy">你是先帝第九女昭宁，年十九。先帝崩逝后，你被推上帝位。大梁朝局未稳：姜禹瀛以太傅身份辅政，许知衡主持内阁，叶承筠与叶家盘根多年，谢无咎替你留意宫门内外的消息。<br><br>朝堂上的每道旨意，都会牵动钱粮、地方与人心；宫墙里的每次相识，也可能成为一段往后的故事。人物有自己的立场和生活，不会只停在原地等你召见。</p><div class="intro-steps"><div class="intro-step"><b>上朝 · 理政</b><p>上朝处理国事、奏报与朝臣家事，挑一两件重点即可。</p></div><div class="intro-step"><b>下朝 · 见人</b><p>下朝可修习、见人、照顾家人或出宫，不必做完所有事。</p></div><div class="intro-step"><b>就寝 · 过月</b><p>推进钱粮、工程、人物往来与故事后续。</p></div></div>${btn('开始执政','close',[],'primary btn')}`;break;
case'quickMenu':title=s.phase==='court'?'朝堂事务':'宫中事务';sub='按用途整理的快捷入口';body=quickMenuBody();foot='原有系统仍然保留；这里仅合并入口，不会跳过对应玩法。';break;
  case'conversation':title='闲谈';sub='一次自然的相处';body=conversationBody(m.id);foot='闲谈消耗一次下朝行动；不会自动增加好感。';break;case'profile':title='档案';sub='A LIFE BEYOND THE THRONE';body=profileBody(m.id);foot='好感、爱情、忠诚分别计算。';break;
  case'relations':title='人物关系';sub='RELATIONSHIPS';body=relationsBody();break;
  case'picker':title='选择人物';sub='CHOOSE A PERSON';body=pickerBody();break;
  case'story':{const st=s.stories.find(st=>st.id===m.id);title=esc(st?.title||'奏章');sub='AN ONGOING STORY';body=storyBody(st);break;}
  case'storyHistory':{const st=s.stories.find(st=>st.id===m.id);title='前情';sub='STORY CHRONICLE';body=st?storyHistoryBody(st):empty('暂无故事。');break;}
  case'chronicle':title='事件记录';sub='ONGOING STORIES';body=chronicleBody();break;
  case'incidentInbox':title='本月奏报';sub='每月都会有一件新大事';body=incidentInbox();break;
  case'foreignNews':title='他国记事';sub='各国也在过自己的日子';body=foreignNewsBody();break;
  case'incident':{const inc=s.pending.find(i=>i.id===m.id&&!i.resolved);title='急报';sub=inc?`${inc.category} · 2个月内处理`:'急报已处理';body=inc?incidentCard(inc):empty('这份急报已经处理。');break;}
  case'tutorial':title='新手引导';sub='上朝 → 下朝 → 就寝';body=tutorialBody();foot='急报逾期：民心-3、繁荣-2、稳定-1。';break;
  case'construction':title='工部 · 建设';sub='BUILD A KINGDOM';body=constructionBody();break;
  case'finance':title='户部 · 收支';sub='THE COST OF A KINGDOM';body=financeBody();break;
  case'offices':title='吏部 · 官员';sub='OFFICES AND APPOINTMENTS';body=officeTable()+`<div class="inline-actions">${btn('年度科举','modal',['exam'])}${btn('人物与家族','modal',['relations'])}</div>`;break;
  case'military':title='兵部 · 军队';sub='ARMY AND FRONTIER';body=militaryPanel()+`<div class="notice">训练、士气、武器、战马影响战力。战争持续3个月，每月另耗银220、粮350，并有伤亡。盟国可支援。</div><div class="panel-grid">${s.countries.map(c=>`<div class="panel-card"><h3>${c.name}</h3><p>军力 ${c.power} / 繁荣 ${c.prosperity}<br>关系 ${c.relation} · ${c.war?'交战':c.alliance?'盟国':c.trade?'通商':'普通'}</p><div class="inline-actions">${btn('外交','selectCountry',[c.id])}${btn(c.war?'议和':'宣战详情','countryWar',[c.id],'danger')}</div></div>`).join('')}</div>`;break;
  case'caseReports':title='刑部调查结果';sub='本月调查结果';body=game.caseReports().map(r=>`<div class="profile-section"><h3>${esc(r.title)}</h3><p class="story-scene">${esc(r.text)}</p></div>`).join('')||empty('本回暂无调查结果。');body+=btn('处理案件','modal',['cases'],'primary btn');foot='查看不消耗行动力。结果已记入案件与记事。';break;
  case'cases':title='刑部 · 案卷';sub='EVIDENCE BEFORE JUDGMENT';body=caseList()+`<p class="muted-note" style="margin-top:15px">调查结果下月由刑部尚书汇报。证据≥2可定罪；不足时问罪，会降稳定与好感。</p>`;break;
  case'exam':title='礼部 · 科举';sub='ANNUAL IMPERIAL EXAM';body=candidatesBody('exam');break;
  case'selection':title='礼部 · 选秀';sub='A NAME IS NOT A HEART';body=candidatesBody('selection');break;
  case'treasures':title='宝库';sub='GIFTS AND AFFECTION';body=treasureList();break;
  case'agency':title='东厂';sub='WHAT THE COURT DOES NOT SAY';body=`<div class="stats-row">${stat('情报',s.intel,'/100')}</div><p class="muted-note">东厂提督 ${esc(game.npc(s.offices['东厂提督'])?.name||'空缺')} · 西厂掌印 ${esc(game.npc(s.offices['西厂掌印'])?.name||'空缺')}<br>调查结果见右侧记事。</p><div class="inline-actions">${btn('查人 · 银110','picker',['investigate'],'primary')}${btn('更换厂督','picker',['agency-appoint'])}${btn('整训 · 银140','run',['agency',['train']])}${btn('找人才 · 银180','run',['agency',['talent']])}${btn('找妃嫔 · 银160','run',['agency',['consort']])}${btn('找宝物 · 银160','run',['agency',['treasure']])}</div>`;break;
  case'life':{title='人间簿 · 人物自主生活';sub='每个人都有自己的抱负、喜好与关系';const list=s.people.filter(p=>!p.dead).sort((a,b)=>(a.age||0)-(b.age||0));body='<div class="profile-section"><p class="muted-note">每次就寝结算后，在世 NPC 都会根据性格、身份、喜好、压力和关系自主选择一项行动。原有朝堂、地图、钱粮、建设、外交、选秀、后宫、案件与故事系统照常运行。</p></div>'+list.map(p=>{const l=game.ensureLifeProfile(p),d=l.decision;return '<div class="profile-section"><div class="person-row"><b>'+esc(p.name)+'</b>　'+tag(p.office||p.clan)+'　'+p.age+'岁</div><p class="muted-note">性格：'+esc(p.personality||'尚未显露')+' · 抱负：'+esc(l.goal)+' · 喜好：'+esc(p.hobby||'闲适')+' · 情绪 '+l.mood+' · 压力 '+l.stress+'</p><p class="story-scene">'+(d?('本月选择：'+esc(d.label)+'。原因：'+esc((d.reasons||[]).join('、'))):'尚未进行第一次自主行动。')+'</p><p class="muted-note">'+esc(l.memories?.[0]?.text||p.recent?.[0]?.text||'还没有留下近期记录。')+'</p>'+btn('查看人物档案','profile',[p.id])+'</div>';}).join('');foot='人物自主生活作为原游戏的新增系统，不替换任何原有玩法。';break;}
  case'harem':title='后宫';sub='BEHIND THE PALACE WALLS';body=haremBody();break;
  case'children':title='子女';sub='THE NEXT GENERATION';body=childrenBody();break;
  case'outing':title='出宫';sub='A WORLD OUTSIDE';body=`<div class="panel-grid">${[['teahouse','听雨茶楼',40,'听消息，可能遇到熟人。'],['market','东市宝铺',120,'购买宝物，可赠送人物。'],['theatre','春和戏楼',60,'看戏，可能遇到熟人。'],['temple','城隍庙',70,'祈福，提升稳定。'],['dock','漕河渡口',50,'看商船，可能遇到熟人。'],['clinic','仁心医馆',90,'寻医，可能遇到熟人。']].map(([k,t,c,d])=>`<div class="panel-card"><h3>${t}</h3><p>${d}<br>银 ${c} · 下朝行动1次</p><div class="inline-actions">${btn('前往','run',['outing',[k]],'primary')}</div></div>`).join('')}</div>`;break;
  case'clans':title='六大世家';sub='BLOODLINES AND INTERESTS';body=s.clans.map(c=>`<div class="profile-section"><h3>${c.name} · 势力${c.power} · 支持${c.attitude}</h3><div class="clan-history">${c.history.map((t,i)=>`<p><span class="gold">${['先世','前朝','当下'][i]}　</span>${esc(t)}</p>`).join('')}</div><div class="family-ties">${esc(c.ties)}<br>重视：${c.interest}</div><div class="inline-actions">${s.people.filter(p=>p.clan===c.id&&!p.dead).slice(0,8).map(p=>btn(esc(p.name),'profile',[p.id])).join('')}</div></div>`).join('');break;
  case'history':title='本朝家史';sub='WHAT WILL BE REMEMBERED';body=s.history.map(h=>`<div class="story-record"><h3>${esc(h.title)}</h3><p>昭宁${Math.floor(h.turn/12)+1}年${h.turn%12+1}月 · ${esc(h.text)}</p></div>`).join('')||empty('暂无记录。');break;
  case'warConfirm':{const c=s.countries.find(c=>c.id===m.id);title='确认宣战';sub='COUNT THE COST';body=`<div class="story-scene">向${c.name}宣战，战事持续3个月。</div><div class="stats-row">${stat('我方战力',game.combat())}${stat('敌方战力',c.power*30)}</div><div class="notice">开战：银600、粮900、稳定-5，停止贸易。每月另耗银220、粮350，并有伤亡。胜可夺城，败会降稳定与士气。</div>${btn('确认出兵','warExecute',[c.id],'primary btn')}`;break;}
  case'caseConfirm':{const c=s.cases.find(c=>c.id===m.id),suspect=game.npc(c?.suspect),clanMembers=suspect?game.adults().filter(q=>q.clan===suspect.clan&&q.id!==suspect.id).slice(0,8):[],fair=c?.evidence>=2,clanDelta=fair?-3:-7,clanText=clanMembers.length?clanMembers.map(q=>`${q.name}好感 ${fmt(clanDelta)}`).join('、'):'无同族成员受影响';title='确认问罪';sub='A VERDICT HAS CONSEQUENCES';body=`<div class="story-scene">${esc(c?.title)} · 证据 ${c?.evidence}/3</div><div class="notice">${fair?`证据充足：国库 ${fmt(360)}、稳定 ${fmt(4)}。`:`证据不足：国库 ${fmt(100)}、稳定 ${fmt(-9)}。`}<br>${suspect?`${suspect.name}好感 ${fmt(fair?-14:-24)}、忠诚 ${fmt(fair?-5:-15)}。`:''}<br>${clanText}。</div><div class="inline-actions">${c?.investigation?'<p class="gold">调查未完。现在问罪按现有证据处理。</p>':''}${btn(c?.investigation?'调查中':'继续调查','caseInvestigate',[m.id],'',!!c?.investigation||c?.evidence>=3)}${btn('确认问罪','caseExecute',[m.id],'danger')}</div>`;break;}
  case'settings':title='存档与设置';sub='KEEP YOUR STORY';body=`<p class="intro-copy" style="font-size:13px">进度自动保存在本浏览器。导出可备份，也可换浏览器继续玩。</p><div class="settings-grid" style="margin-top:23px">${btn('导出存档','export',[],'primary')}${btn('导入存档','import',[])}${btn('本朝家史','modal',['history'])}${btn('重新开局','resetConfirm',[],'danger')}</div><input type="file" id="import-file" class="export-input" accept="application/json,.json"><div class="notice">清理浏览器数据会丢失进度，请定期导出。</div>`;break;
  case'resetConfirm':title='重新开局';sub='A NEW BEGINNING';body=`<p class="intro-copy">将替换当前进度。建议先导出存档。</p><div class="inline-actions">${btn('先导出存档','export',[],'primary')}${btn('确认重开','reset',[],'danger')}</div>`;break;
  case'succession':title='传位';sub='THE DYNASTY CONTINUES';body=`<p class="intro-copy">传位给${esc(game.npc(m.id)?.name)}，以新帝继续游玩。国家与事件保留。</p><div class="inline-actions">${btn('确认传位','run',['succession',[m.id]],'primary')}</div>`;break;
  default:title='玩法';sub='';body=`<div class="help-list">${btn('新手引导','modal',['tutorial'],'primary btn')}<p><b>每月怎么走</b><br>上朝处理国事，下朝安排日常。每阶段挑一两件重点即可，不必把次数用完；点「就寝」才会结算并进入下月。</p><p><b>地图与地方</b><br>拖动地图、滚轮缩放。点击大梁城池可看人口、民心、守军、知府和产出；点击外国区域可查看国家关系并派使者。</p><p><b>钱粮与军务</b><br>税收、粮食、木材、铁矿、战马和军饷彼此影响。建设要先付资源，工程完成后才会产生收益；训练、征兵和守边也要花费。</p><p><b>朝堂与案件</b><br>国事、家事处理当月奏报与人物事件；官员、案件、建设和他国记事收在「更多事务」。决定会改变资源、稳定、民心或人物关系。</p><p><b>人物与故事</b><br>从顶部「人间簿」查看人物性格、家世、家谱和近况。闲谈、关心、赏赐、邀约等互动会留下记忆；NPC也会自主交往，故事会跨月推进。</p><p><b>内廷与传承</b><br>选秀、后宫、子女、修习、宝物和出宫仍可游玩。好感、爱情、忠诚分别计算；成年、亲缘和本人意愿等条件会影响关系互动。</p><p><b>存档</b><br>进度保存在当前浏览器。定期导出 JSON 存档，换设备或浏览器时可导入继续。</p></div>`;
 }
 $('modal-root').innerHTML=modalShell(title,sub,body,foot,m.type==='intro'?'onboarding':'');const first=$('modal-root').querySelector('.close');if(first)first.focus({preventScroll:true});
 const file=$('import-file');if(file)file.addEventListener('change',async()=>{const f=file.files[0];if(!f)return;try{if(f.size>8000000)throw Error('文件太大');const parsed=JSON.parse(await f.text()),migrated=new LiangGame(parsed).s;if(!LiangGame.validate(migrated))throw Error('存档格式不完整');game=new LiangGame(migrated);s=game.s;ui.tab=s.phase==='court'?'策':'内';ui.selected=null;ui.mapReady=false;close();save();render();toast('存档已导入。');}catch(e){toast('导入失败：'+e.message+'。原进度保留。');}});
 }
 function exportSave(){const blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`梁宫-昭宁${Math.floor(s.turn/12)+1}年${s.turn%12+1}月.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('存档已导出。');}
 
 /* LIFE_SIM_2D_V1 — lightweight 2D palace life layer */
 const LIFE_ROOMS=[
  {id:'study',name:'藏书阁',mark:'文',desc:'读书、批阅与静坐',tone:'book'},
  {id:'garden',name:'御花园',mark:'花',desc:'散步、会友与闲谈',tone:'garden'},
  {id:'inner',name:'后苑偏殿',mark:'居',desc:'起居、家书与琴声',tone:'inner'},
  {id:'court',name:'前朝廊下',mark:'朝',desc:'朝臣往来与议事',tone:'court'},
  {id:'office',name:'值房',mark:'务',desc:'当值、查案与理账',tone:'office'},
  {id:'training',name:'校场',mark:'武',desc:'练兵、骑射与巡查',tone:'training'}
 ];
 const LIFE_TIMES=['辰时','巳时','午时','未时','申时','酉时','戌时'];
 const LIFE_SCHEDULE={
  xu:['study','court','study','garden','study','study'],jiang:['court','study','court','garden','court','study'],
  xie:['office','office','garden','office','office','office'],ye:['office','court','office','inner','office','inner'],
  'ye-zhen':['study','office','garden','study','garden','inner'],'ye-jin':['inner','garden','garden','study','garden','inner'],
  lu:['training','court','training','garden','training','training'],pei:['court','study','court','garden','court','study'],
  shen:['office','court','office','garden','office','office']
 };
 const LIFE_GOALS={
  xu:'把政务办妥，不因私交改了原则',jiang:'稳住朝局，也守住自己认定的秩序',
  xie:'把未查明的线索查清，不让传闻变成证据',ye:'护住叶家的产业，也替自己留一条退路',
  'ye-zhen':'把家中账目理清，学会自己作主','ye-jin':'在家族安排之外，慢慢过自己的日子',
  lu:'照看边军和旧部，不让军中再拖欠',pei:'让规矩真正落到每个人身上',shen:'把该修的桥修好，每一笔工料都要对得上'
 };
 const LIFE_ACTIVITY={
  xu:['在案前核对河工旧册','把几处不同的账目重新誊了一遍','将待批文书按轻重排好','翻看祖父留下的旧稿'],
  jiang:['校订经筵讲义','听门生汇报近日差事','把旧日章程重新读了一遍','在廊下歇脚，仍想着朝中的事'],
  xie:['翻看今日递来的线报','检查值房门窗与出入名册','给白猫添了清水，顺手收起一页卷宗','独自整理案头的旧档'],
  ye:['核对户部本月收支','同属官商量一笔工料','看完账册后给家里写了几行字','把一笔旧债重新算了一遍'],
  'ye-zhen':['核对铺面送来的账册','在棋盘前摆了一局残局','把两处重复记账的地方圈了出来','到庭院走了一圈，顺便想事情'],
  'ye-jin':['练了半段琴，最后几句仍不太顺','把母亲寄来的家书读了两遍','在院里看新开的花','把琴谱收好，独自在廊下坐了片刻'],
  lu:['到校场看新兵练弓','检查军械与马匹','替一名旧部问了药钱','练完骑射才想起还没用午膳'],
  pei:['把一份旧案抄录重新核过','在案头写弹章，写到一半又删去两句','同御史台属官核对证词','去藏书阁查一条旧例'],
  shen:['查看工部送来的桥梁图样','和工匠核对木料尺寸','把一份报价退回去重算','给江南家中回信']
 };
 const LIFE_DIALOGUES={
  xu:[
   {id:'xu_ledger',when:()=>s.grain<1500,text:'北仓的账我又核了一遍。缺口不是最大的麻烦，麻烦的是每一处都有人说自己只经手了半日。'},
   {id:'xu_stability',when:()=>s.stability<45,text:'近来朝中求稳的声音多了。臣不反对稳，只是若把所有旧弊都留着，明年还会有人拿同一本账来求稳。'},
   {id:'xu_book',text:'祖父留下的那册旧稿，臣近日又翻了几页。以前只觉得他批注严厉，如今才看出，他也有几处拿不准的地方。'},
   {id:'xu_cool',when:()=>game.npc('xu')?.friend<30,text:'陛下今日若是为公事召臣，臣便先说公事。私下的闲话，臣一时还不知从何说起。'},
   {id:'xu_daily',text:'今日并没有什么新鲜事。倒是书房窗边漏了些雨，臣让人修过，书页总算没再受潮。'}
  ],
  jiang:[
   {id:'jiang_grain',when:()=>s.grain<1300,text:'国库与仓廪都不宽裕，陛下近来要多留心。臣不是劝您一味收紧，只是有些开支，不能等到断了才想起裁减。'},
   {id:'jiang_stability',when:()=>s.stability<50,text:'这几日求见的人比往常多。有人为地方，有人为家族，也有人只是怕自己被落下。臣已叫门房照次序登记，不必件件都立刻答复。'},
   {id:'jiang_memory',text:'臣昨日整理旧讲义，翻到您年幼时写的一页字。那时横画总收不住，如今倒比臣写得稳了。'},
   {id:'jiang_rule',text:'今日有位门生来问，若陛下不采纳他的建议，该如何自处。臣只告诉他，进言是臣子的本分，听不听是陛下的权柄。'}
  ],
  xie:[
   {id:'xie_case',when:()=>s.pending.filter(x=>x&&!x.resolved).length>2,text:'近日递来的消息不少，能核实的却没几条。奴才已经让人分了册，免得一句传闻转过几道手，就成了御前的定论。'},
   {id:'xie_cat',text:'那只白猫今日又把鱼叼走了。奴才问过值房几个人，人人都说没喂，猫倒是一天比一天圆。'},
   {id:'xie_watch',text:'宫门外有个人连着三日来问同一件事。奴才没拦他，只叫人记下每回同行的是谁。急着赶人的话，反而容易漏掉东西。'},
   {id:'xie_private',text:'奴才今日想告半日假，去城西取几册订好的旧书。不是案卷，是些闲书。陛下不必笑，奴才也有不查人的时候。'}
  ],
  ye:[
   {id:'ye_money',when:()=>s.money<900,text:'户部近来算账算得仔细，连臣家里都有人问起国库的余银。臣已让人把公私账分开，省得日后说不清。'},
   {id:'ye_family',text:'家里小女儿近来认字，寄来一张纸，整张只写了一个“叶”字，最后一笔还拖到了纸外。夫人说不能夸得太早，臣倒觉得她写得挺有意思。'},
   {id:'ye_debt',text:'叶家的旧账并不都在臣手里。陛下若要查，臣可以把自己经手的部分先交出来，旁的也得给臣些时日去问。'},
   {id:'ye_market',text:'东市有家铺子换了账法，把赊账与现银分开记。看着麻烦，月底倒少了许多争执。臣打算让户部也试一试。'}
  ],
  'ye-zhen':[
   {id:'yezhen_brother',text:'叶锦前些日子寄回来的信比从前短了。我本来想问他是不是遇到什么事，写到一半又觉得，问得太紧，他未必愿意答。'},
   {id:'yezhen_business',text:'家中两间铺子的账已经对上了。不是少银子，是掌柜把旧账誊了两遍。母亲还说我查得太细，可账这种东西，差一文也是差。'},
   {id:'yezhen_chess',text:'昨日那盘棋我想了许久，最后还是没走出好手。倒不是输不起，只是明明看见了漏洞，却没能及时补上。'},
   {id:'yezhen_father',text:'父亲总觉得我该多替家里想一步。我知道他的难处，只是有些事若总由我替别人决定，迟早会有人觉得我管得太多。'}
  ],
  'ye-jin':[
   {id:'yejin_letter',text:'母亲的信我已经回了。只写了宫里近来的天气和新开的花，没有把那些不太好说的话也写进去。'},
   {id:'yejin_garden',text:'御花园那株海棠开得比我想的早。我前几日还以为花苞要再等些日子，今早路过，已经落了几瓣在石阶上。'},
   {id:'yejin_music',text:'我最近练琴总在最后一段出错。哥哥小时候总笑我记不住谱子，可他自己下棋时，也常把同一处走错。'},
   {id:'yejin_open',when:()=>game.npc('ye-jin')?.friend>28,text:'我今日原本想说一件很小的事，怕您觉得无聊，想了想还是说吧。昨晚那只白猫又跑到窗下了，谢大人说它认得路，我倒觉得它只是认得鱼。'},
   {id:'yejin_low',when:()=>game.npc('ye-jin')?.friend<12,text:'宫里待得惯不惯，这句话家里问过许多回。其实都还好，只是有些事情，我还得慢慢学着自己拿主意。'}
  ],
  lu:[
   {id:'lu_army',when:()=>s.morale<40,text:'边营里有人把旧靴底补了三回，还舍不得换新的。军饷若再拖下去，嘴上不说，心里总会有数。'},
   {id:'lu_old',text:'前些日子买药的那位老兵能自己走到营门口了。年轻人还笑他慢，他倒说走得慢也好，总算还能看着操练。'},
   {id:'lu_bow',text:'校场新送来的弓比旧的轻，拉起来却更费劲。几个年轻人不服气，非要比试，最后一个个都说是弓的问题。'}
  ],
  pei:[
   {id:'pei_case',when:()=>s.cases.some(c=>!c.closed),text:'那桩旧案今日又有了些眉目。臣不急着定谁的罪，先把漏掉的证词补上。规矩若只在顺手时才用，就没有用处。'},
   {id:'pei_family',text:'臣把同族叔父写进了弹劾折子。家中来信问臣是否后悔，臣没有回。若有证据，便不能因为同姓而改字。'},
   {id:'pei_rule',text:'今日在廊下听见两位小吏争一条旧例，谁也不肯让。臣本想过去，后来想了想，让他们先把各自依据写出来也好。'}
  ],
  shen:[
   {id:'shen_bridge',text:'城南那座桥的木料已经量过。工匠说旧料还能用一半，臣让他们把尺寸写在纸上，不能只凭一句“看着还行”。'},
   {id:'shen_debt',when:()=>s.money<1000,text:'江南家里又问起旧债何时能还。臣没有催户部，只把账单重新誊了一份，免得哪日要用时找不着。'},
   {id:'shen_trade',text:'东市有家铺子卖的木尺不准，工部的人已经退了货。臣倒觉得这是好事，早发现总比上了梁才发现强。'}
  ]
 };

 Object.assign(LIFE_DIALOGUES,window.FENGQUE_DIALOGUE_V2||{});
 function lifeHash(value){let n=2166136261;for(const ch of String(value)){n^=ch.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
 function lifeInitialPlace(p){
  if(LIFE_SCHEDULE[p.id])return LIFE_SCHEDULE[p.id][0];
  if(p.consort)return 'inner';
  if(p.office&&p.office!=='候补官员')return 'court';
  if(p.hobby==='骑射')return 'training';
  if(['琴艺','花草','小动物'].includes(p.hobby))return 'garden';
  return 'study';
 }
 function lifeGoal(p){return LIFE_GOALS[p.id]||(p.consort?'把自己的日子过好，慢慢熟悉宫里的规矩':p.office?'把眼前差事办稳，也顾好家中事务':'照看家人，留些时日给自己喜欢的事');}
 function lifeEnsure(){
  if(!s.living||typeof s.living!=='object')s.living={version:1,turn:s.turn,slot:0,people:{},events:[],lastPairTurn:-1};
  const l=s.living;l.people=l.people||{};l.events=l.events||[];
  if(l.turn!==s.turn){l.turn=s.turn;l.slot=0;l.lastPairTurn=-1;}
  for(const p of s.people){
   if(!p||p.dead||p.id===s.player.id)continue;
   let m=l.people[p.id];
   if(!m)m=l.people[p.id]={place:lifeInitialPlace(p),activity:'在自己的住处处理日常琐事',mood:'平静',goal:lifeGoal(p),memories:[],usedDialogue:[],lastContact:-1};
   m.memories=m.memories||[];m.usedDialogue=m.usedDialogue||[];m.goal=m.goal||lifeGoal(p);
   if(!m.activity||m.activity==='在自己的住处处理日常琐事')m.activity=lifeActivity(p,0);
   if(!LIFE_ROOMS.some(r=>r.id===m.place))m.place=lifeInitialPlace(p);
  }
  if(l.dialogueSetVersion!==2){for(const m of Object.values(l.people)){m.usedDialogue=[];m.dialogueCycle=0;}l.dialogueSetVersion=2;}
  return l;
 }
 function lifeRoom(id){return LIFE_ROOMS.find(r=>r.id===id)||LIFE_ROOMS[0];}
 function lifeActivity(p,slot){
  const rows=LIFE_ACTIVITY[p.id];
  if(rows&&rows.length)return rows[lifeHash(p.id+':'+s.turn+':'+slot)%rows.length];
  if(p.hobby==='琴艺')return '练了一段新曲，停下来时还在默记指法';
  if(p.hobby==='骑射')return '练过弓后检查护腕，把不稳的动作重新做了一遍';
  if(p.hobby==='弈棋')return '在棋盘前摆了一局残局，试了几种走法';
  if(p.hobby==='商道')return '把一笔进出账重新核算，顺手记下新的价钱';
  if(p.hobby==='花草')return '照看廊下的花木，剪去几片枯叶';
  if(p.office&&p.office!=='候补官员')return '处理手边差事，等候下一份文书';
  return '把自己的事情料理妥当，留了些时辰休息';
 }
 function lifeMemorize(p,text,kind='行迹'){
  const m=lifeEnsure().people[p.id];if(!m)return;
  m.memories.unshift({turn:s.turn,slot:s.living.slot,text,kind});m.memories=m.memories.slice(0,20);
 }
 function lifeRecord(text,actors=[]){
  const l=lifeEnsure();l.events.unshift({turn:s.turn,slot:l.slot,text,actors:actors.slice()});l.events=l.events.slice(0,24);
  for(const id of actors){const p=game.npc(id);if(p){game.record(p,text);lifeMemorize(p,text,'人物往来');}}
  game.log('宫苑行止：'+text,'world',actors[0]||null);
 }
 function lifeAdvance(method,args){
  const l=lifeEnsure();if(l.slot>=6)return;
  l.slot=Math.min(6,l.slot+1);
  const slot=Math.min(5,l.slot),people=s.people.filter(p=>p&&!p.dead&&p.id!==s.player.id);
  for(const p of people){
   const m=l.people[p.id],plan=LIFE_SCHEDULE[p.id];
   if(plan)m.place=plan[slot];
   else if(p.consort)m.place=['inner','garden','inner','study','garden','inner'][slot];
   else if(p.office&&p.office!=='候补官员')m.place=['court','study','court','office','court','study'][slot];
   else m.place=['garden','study','garden','inner','study','inner'][slot];
   m.activity=lifeActivity(p,slot);
   if((p.loyalty||0)<25)m.mood='戒备';else if((p.friend||0)<8)m.mood='生疏';else m.mood=['平静','手头有事','略有倦意','心绪平和'][lifeHash(p.id+':'+s.turn+':'+slot)%4];
  }
  const siblingA=game.npc('ye-jin'),siblingB=game.npc('ye-zhen'),aState=siblingA&&l.people[siblingA.id],bState=siblingB&&l.people[siblingB.id];
  if(slot===2&&aState&&bState&&aState.place===bState.place&&l.lastPairTurn!==s.turn){
   l.lastPairTurn=s.turn;lifeRecord('叶桢在庭院碰见叶锦，先问起前几日送回家的信。叶锦没有立刻答，只把琴谱合上；两人并肩走了一段，谁也没急着把话说完。',['ye-jin','ye-zhen']);return;
  }
  const actor=people.length?people[lifeHash(s.seed+':'+s.turn+':'+slot+':'+method)%people.length]:null;
  if(actor)lifeRecord(actor.name+lifeEnsure().people[actor.id].activity+'。',[actor.id]);
 }
 function lifeMakeConversation(id){
  const p=game.npc(id);if(!p||!p.dialogueSession)return;
  const l=lifeEnsure(),m=l.people[id],place=lifeRoom(m.place),rows=LIFE_DIALOGUES[id]||[];
  const eligible=rows.filter(row=>{try{return !row.when||row.when({s,game});}catch{return false;}});
  let available=eligible.filter(row=>!m.usedDialogue.includes(row.id));
  if(!available.length){
   m.dialogueCycle=(m.dialogueCycle||0)+1;
   m.usedDialogue=(m.usedDialogue||[]).slice(-4);
   available=eligible.filter(row=>!m.usedDialogue.includes(row.id));
  }
  if(!available.length)available=rows.filter(row=>!m.usedDialogue.includes(row.id));
  const row=available.length?available[lifeHash(s.seed+':'+id+':'+s.turn+':'+l.slot+':'+(m.dialogueCycle||0)+':'+m.usedDialogue.length)%available.length]:null;
  if(row){m.usedDialogue.push(row.id);m.usedDialogue=m.usedDialogue.slice(-100);}
  const original=p.dialogueSession,line=row?.text||original.opener||p.name+'今日手头有些事，等忙完了再慢慢说。';
  original.title=row?.topic||original.topic||'近日的小事';original.setting=place.name;
  const paragraphs=[{kind:'stage',text:LIFE_TIMES[Math.min(6,l.slot)]+' · '+m.activity}];
  if(row?.scene)paragraphs.push({kind:'stage',text:row.scene});
  paragraphs.push({kind:'npc',text:line});
  if(row?.tail)paragraphs.push({kind:'stage',text:row.tail});
  original.paragraphs=paragraphs;original.opener=line;original.topic=original.title;
  m.lastContact=s.turn*7+l.slot;m.lastDialogue=row?.id||'fallback';
  m.memories.unshift({turn:s.turn,slot:l.slot,text:'与女帝谈起'+original.title+'：'+line,kind:'交谈'});
  m.memories=m.memories.slice(0,20);game.record(p,'今日与女帝谈及「'+original.title+'」。');
 }
 function lifePeopleIn(roomId){return s.people.filter(p=>p&&!p.dead&&p.id!==s.player.id&&lifeEnsure().people[p.id]?.place===roomId);}
 function lifePersonCard(p){
  const m=lifeEnsure().people[p.id],selected=ui.lifeSelected===p.id;
  return '<button class="life-person '+(selected?'selected':'')+'" data-do="lifeSelect" data-args="'+esc(JSON.stringify([p.id]))+'"><span class="life-avatar">'+Art.portrait(p)+'</span><span class="life-person-copy"><b>'+esc(p.name)+'</b><small>'+esc(m.activity)+'</small></span></button>';
 }
 function privateScene(){
  const l=lifeEnsure(),time=LIFE_TIMES[Math.min(6,l.slot)],remaining=s.privateAP;
  const rooms=LIFE_ROOMS.map(room=>{
   const people=lifePeopleIn(room.id),shown=people.slice(0,4);
   return '<section class="life-room '+room.tone+'"><button class="life-room-head" data-do="lifeRoom" data-args="'+esc(JSON.stringify([room.id]))+'"><span class="life-room-mark">'+room.mark+'</span><span><b>'+room.name+'</b><small>'+room.desc+'</small></span><span class="life-room-count">'+people.length+'人</span></button><div class="life-room-people">'+(shown.map(lifePersonCard).join('')||'<span class="life-room-empty">此处暂静</span>')+(people.length>4?'<span class="life-room-more">另有 '+(people.length-4)+' 人</span>':'')+'</div></section>';
  }).join('');
  return '<section class="map-area life-map"><div class="life-map-head"><div><span class="eyebrow">PALACE LIFE · 2D SIMULATION</span><h2>宫苑行止</h2><p>人物各有去处。点击头像，看看他此刻在做什么。</p></div><div class="life-time-box"><b>'+time+'</b><small>昭宁'+(Math.floor(s.turn/12)+1)+'年 · '+(s.turn%12+1)+'月　安排 '+(6-remaining)+'/6</small></div></div><div class="life-room-grid">'+rooms+'</div><div class="life-map-foot"><span>人物会随时辰更换地点 · 行迹会写入记事</span>'+btn('清除选择','lifeClear',[],'link-btn')+'</div></section>';
 }
 const oldPrivateDesk=privateDesk;
 privateDesk=function(){
  if(ui.tab!=='内')return oldPrivateDesk();
  const l=lifeEnsure();
  if(ui.lifeRoomFilter){
   const room=lifeRoom(ui.lifeRoomFilter),people=lifePeopleIn(room.id);
   return deskTitle(room.name,room.desc+' · '+people.length+'人',btn('返回宫苑','lifeClear',[],'link-btn'))+'<div class="life-room-list">'+(people.map(lifePersonCard).join('')||empty('这里暂时没有人。'))+'</div>';
  }
  const p=ui.lifeSelected?game.npc(ui.lifeSelected):null;
  if(p&&!p.dead){
   const m=l.people[p.id],room=lifeRoom(m.place);
   return deskTitle(esc(p.name)+' · '+room.name,esc(p.office||'宫中人物')+'　·　'+esc(p.personality||'性情未详'),btn('返回人物总览','lifeClear',[],'link-btn'))+
    '<div class="life-selected-card"><div class="life-selected-portrait">'+Art.portrait(p)+'</div><div class="life-selected-main"><div class="life-current"><b>'+esc(m.activity)+'</b><span>'+esc(m.mood)+'</span></div><p>'+esc(m.goal)+'</p><div class="life-meters"><span>好感 <b>'+num(p.friend||0)+'</b></span><span>忠诚 <b>'+num(p.loyalty||0)+'</b></span><span>情意 <b>'+num(p.love||0)+'</b></span></div></div><div class="life-selected-actions">'+btn('聊聊近况','lifeTalk',[],'primary',s.privateAP<=0)+btn('关心','lifeCare',[],'',s.privateAP<=0)+btn('一同消遣','lifeActivity',[],'',s.privateAP<=0)+btn('完整档案','profile',[p.id])+'</div></div>';
  }
  const events=l.events.slice(0,2);
  return deskTitle(ui.lifeRoomFilter?lifeRoom(ui.lifeRoomFilter).name+' · 人物':'今日宫中','不需要把每次安排用完。人物会继续自己的日程。',tag('下朝生活'))+
   '<div class="life-home-desk"><div><h3>刚刚发生</h3>'+(events.map(e=>'<p class="life-event-line">'+esc(e.text)+'</p>').join('')||'<p class="muted-note">宫中暂时安静，各人都在忙自己的事。</p>')+'</div><div><h3>女帝的安排</h3><div class="practice-strip"><span>修习</span>'+[['literature','读书'],['military','习武'],['art','练艺']].map(([k,t])=>btn(t,'run',['practice',[k]],'practice-btn',s.privateAP<=0)).join('')+'</div><div class="inline-actions">'+btn('召见人物','modal',['relations'],'primary')+btn('后宫','modal',['harem'])+btn('家人','modal',['children'])+'</div></div></div>';
 };
 function lifeAfterAction(method,args){
  if(method==='interact'&&args?.[1]==='chat')lifeMakeConversation(args[0]);
  lifeAdvance(method,args||[]);
 }
 function navbar(){
  const items=s.phase==='court'?[['策','要事','本月奏报与故事'],['户','钱粮','国库、存粮与税收'],['兵','军务','军队与边境']]:[['内','宫苑','人物日程与相处'],['后宫','后宫','选秀与关系'],['重华','家人','照顾子女']];
  const remaining=s.phase==='court'?s.courtAP:s.privateAP,can=s.phase==='court'?5:6;
  return '<nav class="navbar simple-navbar">'+items.map(([k,t,d])=>btn('<b>'+t+'</b><small>'+d+'</small>','tab',[k],'nav-item '+(ui.tab===k&&!ui.selected?'active':''))).join('')+btn('更多','modal',['quickMenu'],'more-menu-btn')+'<span class="nav-remaining">尚余 '+remaining+' / '+can+'</span>'+btn((s.phase==='court'?'下朝':'就寝')+'<small>'+(s.phase==='court'?'安排宫中日常':'结算并进入下月')+'</small>','endPhase',[],'end-turn')+'</nav>';
 }
 function conversationBody(id){
  const p=game.npc(id),d=p?.dialogueSession;if(!p||!d)return empty('这段交谈已经结束。');
  const head='<div class="conversation-context"><b>'+esc(d.title||d.topic||'近日的小事')+'</b><small>'+esc(d.setting||p.location||'宫中')+' · '+esc(game.date())+'</small></div>';
  const rows=d.paragraphs?.length?d.paragraphs:(d.opener?[{kind:'npc',text:d.opener}]:[]);
  const paragraphs=rows.map(row=>row.kind==='stage'?'<p class="conversation-stage">'+esc(row.text)+'</p>':'<div class="conversation-line npc"><small>'+esc(p.name)+'</small><p>'+esc(row.text)+'</p></div>').join('');
  return head+'<div class="conversation-scene">'+(paragraphs||empty('他今日没有什么想说的。'))+'</div><p class="muted-note">这段交谈已记入人物近况。闲谈不会直接改变政治忠诚。</p>'+btn('结束交谈','close',[],'primary btn');
 }
 function lifeAddStyle(){
  if(document.getElementById('life-sim-2d-style'))return;
  const style=document.createElement('style');style.id='life-sim-2d-style';
  style.textContent=`
  .life-map{background:#e6e2d0;background-image:radial-gradient(#c8c5b0 .7px,transparent .7px);background-size:15px 15px;padding:18px 22px}
  .life-map-head{display:flex;justify-content:space-between;align-items:flex-start;position:absolute;left:24px;right:24px;top:17px;z-index:2}
  .life-map-head h2{font-size:24px;font-weight:400;letter-spacing:5px;margin:5px 0}.life-map-head p{font-size:10px;color:#74806f;letter-spacing:1px}
  .life-time-box{display:flex;flex-direction:column;align-items:flex-end;padding:9px 13px;background:#f7f3e7d9;border:1px solid #c7c4ad;color:#50624f}
  .life-time-box b{font:22px Georgia,serif;letter-spacing:2px}.life-time-box small{font-size:9px;margin-top:4px}
  .life-room-grid{position:absolute;left:22px;right:22px;top:93px;bottom:42px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:10px}
  .life-room{min-width:0;overflow:hidden;border:1px solid #c9c4ad;background:#f5f1e4e8;box-shadow:0 3px 10px #484a3b10;padding:9px 10px;display:flex;flex-direction:column;position:relative}
  .life-room:after{content:'';position:absolute;inset:5px;border:1px solid #d8d1bc;pointer-events:none}
  .life-room.garden{background:#edf0df}.life-room.inner{background:#f2e8e2}.life-room.court{background:#ecebe1}.life-room.office{background:#e8ebdf}.life-room.training{background:#eee7d6}
  .life-room-head{border:0;background:transparent;text-align:left;padding:0 0 8px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #d7d1bc;position:relative;z-index:1}
  .life-room-head:hover{background:transparent}.life-room-mark{width:27px;height:27px;display:grid;place-items:center;border:1px solid #c8b996;color:#8c7954;background:#faf7eb;font:15px Georgia,serif}
  .life-room-head b{display:block;font-family:var(--serif);font-weight:500;font-size:14px;color:#415548}.life-room-head small{display:block;font-size:9px;color:#8b8c78;margin-top:2px}
  .life-room-count{margin-left:auto;font-size:9px;color:#898b78}.life-room-people{display:flex;flex-wrap:wrap;gap:5px;align-content:flex-start;padding-top:8px;overflow:auto;position:relative;z-index:1}
  .life-person{display:flex;align-items:center;gap:6px;flex:1 1 calc(50% - 5px);min-width:120px;max-width:calc(50% - 2px);padding:4px 5px;background:#fffdf5bb;border:1px solid #ded8c7;text-align:left;overflow:hidden}
  .life-person:hover,.life-person.selected{background:#e5eadb;border-color:#9ca98b}.life-avatar{width:31px;height:35px;flex:0 0 31px;display:block;overflow:hidden;background:#d8d8c4;border:1px solid #c6c4ad}
  .life-avatar .portrait-svg{width:100%;height:100%;display:block}.life-person-copy{min-width:0;display:flex;flex-direction:column;gap:3px}
  .life-person-copy b{font-size:10px;font-weight:600;color:#405447;white-space:nowrap}.life-person-copy small{font-size:9px;line-height:1.35;color:#7f806f;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .life-room-empty,.life-room-more{font-size:10px;color:#999984;padding:6px 2px}.life-map-foot{position:absolute;left:25px;right:25px;bottom:10px;display:flex;justify-content:space-between;align-items:center;font-size:9px;color:#8a8a77}
  .life-selected-card{display:grid;grid-template-columns:65px minmax(0,1fr) auto;gap:14px;align-items:center;padding:10px 12px;border:1px solid var(--line);background:#f5f2e6}
  .life-selected-portrait{width:62px;height:76px;overflow:hidden;border:1px solid #d3cbb8;background:#e2dfce}.life-selected-portrait .portrait-svg{width:100%;height:100%}
  .life-selected-main{min-width:0}.life-current{display:flex;align-items:center;gap:10px}.life-current b{font-size:12px;font-weight:500;color:#43584a}.life-current span{font-size:9px;color:#9b7e56;border:1px solid #ded4c0;padding:3px 6px}
  .life-selected-main p{font-size:10px;color:#8a8775;margin-top:6px}.life-meters{display:flex;gap:16px;margin-top:7px;font-size:9px;color:#8b8977}.life-meters b{font:14px Georgia,serif;color:#526d59;margin-left:4px}
  .life-selected-actions{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}.life-selected-actions button{font-size:10px;padding:7px 9px}
  .life-home-desk{display:grid;grid-template-columns:1.15fr 1fr;gap:20px}.life-home-desk h3{font-size:13px;font-weight:500;margin-bottom:9px}.life-event-line{font-size:11px;line-height:1.8;color:#667564;padding:5px 0;border-bottom:1px dashed #d8d3c2}
  .life-room-list{display:flex;flex-wrap:wrap;gap:7px}.life-room-list .life-person{max-width:260px}
  .life-map .eyebrow{font-size:8px;letter-spacing:2px}
  @media(max-width:1350px){.life-person{min-width:100px}.life-selected-card{grid-template-columns:55px minmax(0,1fr)}.life-selected-portrait{width:52px;height:64px}.life-selected-actions{grid-column:2;justify-content:flex-start}}
  @media(max-width:1050px){.life-room-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));top:88px}.life-room{padding:6px}.life-room-people{gap:3px;padding-top:5px}.life-person{min-width:90px;padding:3px}.life-person-copy small{font-size:8px}.life-map-head h2{font-size:20px}.life-time-box{padding:6px 8px}}
  `;
  document.head.appendChild(style);
 }

 if(!s.flags.narrativeRewriteV1){
  if(!s.stories.some(x=>x.def==='xu_rainletter'))game.startStory('xu_rainletter');
  s.flags.narrativeRewriteV1=true;
 }
 lifeAddStyle();

const handlers={
  close,back:()=>{ui.modal=modalTrail.pop()||null;ui.lastFeedback='';if(ui.modal)renderModal();else close();},modal:(type,id)=>open(type,id),profile:id=>open('profile',id),profileTab:tab=>{ui.modal.tab=tab;ui.lastFeedback='';renderModal();},relations:group=>open('relations',null,{group}),relationFilter:group=>{ui.modal.group=group;renderModal();},pickerFilter:group=>{ui.modal.group=group;renderModal();},feed:k=>{ui.feed=k;render();},toggleFeed:()=>{ui.mobileFeed=!ui.mobileFeed;render();},tab:tab=>{ui.tab=tab;ui.selected=null;render();},quickTab:tab=>{close();ui.tab=tab;ui.selected=null;render();},clearSelection:()=>{ui.selected=null;render();},zoom:d=>{const v=$('map-viewport');if(!v)return;const old=ui.pan.z,z=Math.max(.07,Math.min(1.6,d<0?old*.8:old*1.25));ui.pan.x=v.clientWidth/2-(v.clientWidth/2-ui.pan.x)*z/old;ui.pan.y=v.clientHeight/2-(v.clientHeight/2-ui.pan.y)*z/old;ui.pan.z=z;transformMap();},recenter,overview,focusCountry,
  run:(method,args)=>{const allow=['aid','build','repayArrears','tax','train','recruit','forge','appoint','governor','caseAction','decide','diplomacy','exploreTile','examChoose','selectionChoose','selectionDismiss','selectionClose','incidentResolve','prepareDefense','dismissConsort','interact','gift','practice','agency','outing','childCare','succession','suppress'];if(allow.includes(method))act(method,args,()=>{if(method==='decide'){const story=s.stories.find(st=>st.id===args[0]);if(ui.modal?.type==='story')ui.modal={type:'storyHistory',id:story.id};}if(method==='incidentResolve'&&ui.modal?.type==='incident')close();if(method==='succession')close();});},
  
  story:id=>open('story',id),storyHistory:id=>open('storyHistory',id),constructionRegion:id=>{ui.modal.id=id;ui.lastFeedback='';renderModal();},picker:(mode,target)=>open('picker',null,{mode,target}),pickPerson:id=>{const m=ui.modal;if(m.mode==='office')act('appoint',[m.target,id]);else if(m.mode==='governor')act('governor',[m.target,id]);else if(m.mode==='gift')act('gift',[id,m.target],()=>{ui.modal={type:'treasures'};});else if(m.mode==='investigate')act('agency',['investigate',id]);else if(m.mode==='agency-appoint')act('agency',['appoint',id]);},tutorialDismiss:()=>{s.flags.tutorialDone=true;save();close();render();toast('已跳过，可在「玩法」重开。');},
  endPhase:()=>{if(s.lost){open('settings');return;}if(s.phase==='court')act('endCourt',[],()=>{ui.tab='内';ui.selected=null;});else act('nextTurn',[],()=>{ui.tab='策';ui.selected=null;ui.mapReady=false;if(game.caseReports().length)ui.modal={type:'caseReports'};});},
  selectCountry:id=>{close();if(s.phase!=='court'){toast('请下月上朝时处理外交。');return;}ui.selected={kind:'country',id};render();},countryWar:id=>{const co=s.countries.find(c=>c.id===id);if(co?.war)act('diplomacy',[id,'peace']);else open('warConfirm',id);},warExecute:id=>act('diplomacy',[id,'war'],close),confirmCase:id=>open('caseConfirm',id),caseExecute:id=>act('caseAction',[id,'punish'],()=>{ui.modal={type:'cases'};}),caseInvestigate:id=>act('caseAction',[id,'investigate']),succession:id=>open('succession',id),export:exportSave,import:()=>$('import-file')?.click(),resetConfirm:()=>open('resetConfirm'),reset:()=>{try{localStorage.setItem(KEY+'-before-reset',JSON.stringify(s));}catch{}game=new LiangGame();s=game.s;game.startStory('xu_rainletter');s.flags.narrativeRewriteV1=true;ui.tab='策';ui.selected=null;ui.mapReady=false;ui.lastFeedback='';save();render();open('intro');}
 };

 handlers.lifeSelect=id=>{ui.lifeSelected=id;ui.lifeRoomFilter='';render();};
 handlers.lifeRoom=id=>{ui.lifeSelected=null;ui.lifeRoomFilter=id;render();};
 handlers.lifeClear=()=>{ui.lifeSelected=null;ui.lifeRoomFilter='';render();};
 handlers.lifeTalk=()=>{if(ui.lifeSelected)act('interact',[ui.lifeSelected,'chat']);};
 handlers.lifeCare=()=>{if(ui.lifeSelected)act('interact',[ui.lifeSelected,'care']);};
 handlers.lifeActivity=()=>{if(ui.lifeSelected)act('interact',[ui.lifeSelected,'activity']);};

 document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(!b||b.disabled)return;const handler=handlers[b.dataset.do];if(handler)handler(...JSON.parse(b.dataset.args||'[]'));});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();return;}const el=e.target.closest?.('[data-zone]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectZone(el);}if(e.key==='Tab'&&ui.modal){const all=Array.from($('modal-root').querySelectorAll('button:not([disabled]),input,select'));const a=all[0],b=all[all.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();b?.focus();}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a?.focus();}}});
 document.addEventListener('click',e=>{if(e.target.classList.contains('overlay'))close();});
 window.addEventListener('resize',()=>{if(s.phase==='court'&&ui.mapReady)transformMap();});
 render();save();if(!stored)open('intro');if(loadIssue)toast(loadIssue);
})();

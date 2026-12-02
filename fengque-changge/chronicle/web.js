'use strict';

(async function () {
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const key = 'liang-palace-chronicle-v1';
  const labels = {daily:'日常生活',relation:'人际关系',ambition:'人生抱负',life:'人生节点',surprise:'意外故事',agenda:'御前安排'};
  const months = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
  const seasons = ['春','夏','秋','冬'];
  const dataURL = new URL('chronicle/game-data.json?v=2',document.baseURI);
  const newSeed = () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  const dialog = $('dialog');
  let data, game, selected, view = 'chronicle', timer, dialogOrigin;
  const portraitCache = new Map();

  function date(turn) {
    const {year,month} = game.date(turn);
    return `昭宁${year}年 · ${months[month - 1]}`;
  }

  const person = id => game.byId(id);
  const sceneName = id => data.scenes.find(scene => scene.id === id)?.name ?? '梁宫';
  const selectAmbition = id => data.ambitions.find(ambition => ambition.id === id);
  const empty = text => `<p class="empty">${text}</p>`;
  const faces = definition => {
    const color = /^#[0-9a-f]{6}$/i.test(definition.color) ? definition.color : '#6a8279';
    const age = game.age(definition);
    const cacheKey = [color,definition.sex,age < 15,age > 34].join('|');
    if (!portraitCache.has(cacheKey)) {
      const image = Art.portrait({color,age,id:definition.sex === 'f' ? 'empress' : 'figure'})
        .replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
      portraitCache.set(cacheKey,'data:image/svg+xml,' + encodeURIComponent(image));
    }
    return `<span class="face" aria-hidden="true"><img alt="" src="${esc(portraitCache.get(cacheKey))}"></span>`;
  };
  const axis = (label,value) => `<div class="axis"><span>${esc(label)}</span><span class="track" aria-hidden="true"><i style="width:${PalaceChronicle.clamp(Number(value))}%"></i></span><b>${esc(value)}</b></div>`;
  const pick = (p, label = p?.name) => p ? `<button class="plain" data-person="${esc(p.id)}">${esc(label)}</button>` : '';
  const mood = p => !p.alive ? '已故' : p.mood <= -16 ? '心事重重' : p.mood <= -6 ? '若有所思' :
    p.mood >= 16 ? '喜悦' : p.mood >= 6 ? '轻快' : '平静';

  function persist() {
    try {
      localStorage.setItem(key,JSON.stringify(game.state));
      $('saveStatus').textContent = '已自动存档';
      return true;
    } catch {
      $('saveStatus').textContent = '请导出存档';
      return false;
    }
  }

  function alertStatus(text) {
    $('toast').textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { $('toast').textContent = ''; },3800);
  }

  function entriesForMonth() {
    return game.state.entries.filter(entry => entry.turn === game.state.turn)
      .sort((a,b) => b.priority - a.priority || a.id - b.id);
  }

  function showChronicle() {
    const {season,month} = game.date();
    $('season').textContent = `${seasons[season]} · ${date()}`;
    const entries = entriesForMonth();
    const head = entries.find(entry => !entry.result) ?? entries[0];
    const story = head && game.templates[head.template];
    const place = story?.scene ?? game.state.notes[0]?.scene ?? 'garden';
    $('hero').dataset.scene = place;
    $('heroLocation').textContent = `${sceneName(place)} · ${story ? labels[story.type] : months[month - 1]}`;
    $('heroTitle').textContent = story?.title ?? '宫中无事';
    $('heroText').textContent = head?.result || head?.text || '这个月，众人照常过日子。';
    $('heroButton').hidden = !head;
    $('heroButton').dataset.entry = head?.id ?? '';
    $('heroButton').firstChild.textContent = head?.result ? '查看结果 ' : '翻阅此事 ';
    const pending = entries.filter(entry => !entry.result).length;
    $('eventCount').textContent = pending ? `${pending} 件待阅` : '本月已阅';
    $('eventGrid').innerHTML = entries.map(entry => {
      const template = game.templates[entry.template];
      return `<button class="event-card" data-entry="${entry.id}">
        <span class="event-meta"><span>${labels[template.type]} · ${esc(sceneName(template.scene))}</span><span>${entry.result ? '已录' : '↗'}</span></span>
        <strong>${esc(template.title)}</strong><p>${esc(entry.result || entry.text)}</p></button>`;
    }).join('') || empty('本月暂无可介入的故事。');
    const notes = game.state.notes.filter(note => note.turn === game.state.turn).slice(0,6);
    $('noteList').innerHTML = notes.map(note => noteMarkup(note)).join('') || empty('宫中暂无新记。');
    renderAgenda();
  }

  function agendaStep(step) {
    const changes = [['亲近',step.affinity],['信任',step.trust],['抱负进度',step.progress]]
      .filter(([,value]) => value).map(([name,value]) => `${name} ${value > 0 ? '+' : ''}${value}`);
    return `<p>${esc(step.text)}${changes.length ? `<small>${changes.join(' · ')}</small>` : ''}</p>`;
  }

  function renderAgenda() {
    const ledger = game.state.agenda;
    const record = game.activeAgenda();
    const used = ledger.actionTurn === game.state.turn;
    const ended = ledger.cases.filter(item => item.outcome).slice().reverse();
    const results = ended.length ? `<details class="agenda-history"><summary>已办事项（${ended.length}）</summary>
      ${ended.map(item => `<button class="text-button" data-agenda-record="${esc(item.id)}">${esc(game.agendas[item.id].title)} →</button>`).join('')}
    </details>` : '';
    let body;
    if (record) {
      const agenda = game.agendas[record.id];
      const month = game.state.turn - record.start + 1;
      const latest = record.history.at(-1);
      body = `<h3>${esc(agenda.title)}</h3><p class="agenda-description">${esc(agenda.brief)}</p>
        ${latest ? `<div class="agenda-feedback" role="status">${agendaStep(latest)}</div>` : ''}
        <div class="agenda-options">${game.agendaOptions().map(option => `<button class="agenda-option" data-agenda-action="${option.kind}">
          <span><strong>${esc(option.label)}</strong><small>${esc(option.detail)}</small></span>
          <span class="agenda-odds">${option.kind === 'prepare' ? '筹备' : '应允 ' + option.chance + '%'}</span>
        </button>`).join('')}</div>
        ${used ? `<p class="agenda-limit">${month === 3 ? '本月已安排。推进后，此事将告一段落。' : '本月已安排。推进一月后可继续。'}</p>` : ''}`;
    } else {
      const available = game.agendaAvailable();
      const latest = ended[0]?.history.at(-1);
      const message = available.length ? '选一桩想管的事。你有三个月，每月可做一次安排。'
        : '可追踪的事项都已告一段落。';
      body = `<div class="agenda-intro"><p>${message}</p>
        ${available.length && !used ? '<button class="primary" id="chooseAgenda">挑一件事 →</button>' : ''}
        ${used && available.length ? '<small>本月已安排</small>' : ''}
      </div>${latest ? `<div class="agenda-feedback" role="status">${agendaStep(latest)}</div>` : ''}`;
    }
    $('agenda').innerHTML = `<div class="agenda-heading"><h2 id="agendaTitle">御前安排</h2>
      ${record ? `<span>第 ${game.state.turn - record.start + 1} / 3 月${record.prepared ? ' · 已铺垫' : ''}</span>` : ''}
      </div>${body}${results}`;
  }

  function selectAgenda() {
    const choices = game.agendaAvailable().map(agenda => `<button class="choice agenda-pick" data-new-agenda="${esc(agenda.id)}">
      <strong>${esc(agenda.title)}</strong><span>${esc(agenda.brief)}</span></button>`);
    showDialog('挑一件事','御前安排',`<div class="choices">${choices.join('')}</div>`);
  }

  function showAgendaRecord(id) {
    const record = game.state.agenda.cases.find(item => item.id === id && item.outcome);
    if (!record) return;
    showDialog(game.agendas[id].title,'已办事项',record.history.map(step => `<div class="story">
      <small>${esc(date(step.turn))}</small>${agendaStep(step)}</div>`).join(''));
  }

  function noteMarkup(note, dated = false) {
    return `<div class="note"><small>${esc(dated ? date(note.turn) : sceneName(note.scene))}</small>
      <p><strong>${esc(dated ? note.title : labels[note.type])}</strong> <span>${esc(note.text)}</span></p></div>`;
  }

  function peopleList() {
    const all = game.state.people;
    const range = $('peopleFilter').value;
    const people = all.filter(p => range === 'all' || p.alive === (range === 'living'));
    $('peopleCount').textContent = `${game.living().length} 人在世 · ${game.state.families.length} 方家族`;
    $('personGrid').innerHTML = people.map(p => `<button class="person-card" data-person="${esc(p.id)}" aria-pressed="${p.id === selected}">
      ${faces(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.clan)}氏 · ${p.alive ? game.age(p) + ' 岁' : '已故'}</small></span>
    </button>`).join('') || empty('这份名录暂时没有人物。');
    const p = person(selected);
    const family = game.family(p.clan);
    const children = all.filter(child => child.parents.includes(p.id));
    const parents = p.parents.map(person).filter(Boolean);
    const partners = p.partnerHistory.map(person).filter(Boolean);
    const links = (title,list) => `<div class="family-row"><span>${title}</span><div>${list.map(relative => pick(relative)).join('') || empty('暂无记录')}</div></div>`;
    $('familyDetail').innerHTML = `<section class="family-panel" aria-label="家族谱系">
      <h2>${esc(p.name)} · 家族谱系</h2>
      <p>${esc(p.clan)}氏 · 家业 ${family.wealth} · 声望 ${family.renown}</p>
      ${links('前代',parents)}${links('婚配',partners)}${links('后代',children)}
      ${links('主理家业',[person(family.heir)].filter(Boolean))}
      ${family.legacies.length ? '<h3>家族旧事</h3>' + family.legacies.slice(0,6).map(legacy => `<p>${esc(date(legacy.turn))} · ${esc(legacy.text)}</p>`).join('') : ''}
    </section>`;
  }

  function profile() {
    const p = person(selected);
    const current = game.living();
    const roster = [p,...current.filter(other => other.id !== p.id)].slice(0,5);
    const relations = game.state.relations.filter(edge => edge.a === p.id || edge.b === p.id)
      .sort((a,b) => b.contacts - a.contacts || b.affinity - a.affinity).slice(0,5);
    const primary = selectAmbition(p.primary), secondary = selectAmbition(p.secondary);
    const ambition = primary?.text ?? '';
    $('profile').innerHTML = `<div class="profile-inner">
      <div class="profile-top"><p class="kicker">人物档案</p><button class="text-button" data-view="people">查看家谱 ↗</button></div>
      <div class="profile-head">${faces(p)}<div><h2>${esc(p.name)}</h2><p>${game.age(p)} 岁 · ${esc(p.role)} · ${esc(p.clan)}氏</p>
      <span class="mood">${mood(p)}</span></div></div>
      <div class="profile-block"><h3>人生抱负</h3><div class="tags"><span class="tag">主 · ${esc(primary?.name)}</span><span class="tag">次 · ${esc(secondary?.name)}</span></div>
      <p>${esc(ambition)}</p>${axis('抱负进度',p.progress)}</div>
      <div class="profile-block"><h3>六维性格</h3>${p.traits.map((value,index) => axis(data.traits[index],value)).join('')}</div>
      <div class="profile-block"><h3>个人喜好</h3><div class="tags">${[...new Set([...p.interests,p.setting,p.social])].map(item => `<span class="tag">${esc(item)}</span>`).join('')}</div>
      ${p.secretKnown ? `<p>已知心愿 · ${esc(p.secret)}</p>` : ''}</div>
      <div class="profile-block"><h3>关系与记忆</h3>${relations.map(edge => {
        const other = person(edge.a === p.id ? edge.b : edge.a);
        return `<p>${pick(other)}　亲近 ${edge.affinity} · 信任 ${edge.trust}</p>`;
      }).join('') || empty('尚无密切来往。')}
      ${p.memories.slice(0,4).map(memory => `<p>${esc(date(memory.turn))} · ${esc(memory.text)}</p>`).join('')}
      ${p.legacies.slice(0,2).map(legacy => `<p>承继 · ${esc(legacy.text)}</p>`).join('')}
      ${p.endowments ? `<p>承继家产 · ${esc(p.endowments)}</p>` : ''}</div>
      <div class="profile-block"><h3>近观人物</h3><div class="profile-roster">${roster.map(other => `<button data-person="${esc(other.id)}" aria-pressed="${other.id === p.id}">${faces(other)}<span>${esc(other.name)}</span></button>`).join('')}</div></div>
    </div>`;
  }

  function render() {
    $('chronicleView').hidden = view !== 'chronicle';
    $('peopleView').hidden = view !== 'people';
    $('profile').hidden = false;
    for (const current of ['chronicle','people']) {
      if (view === current) $(current + 'Tab').setAttribute('aria-current','page');
      else $(current + 'Tab').removeAttribute('aria-current');
    }
    if (view === 'chronicle') showChronicle();
    else peopleList();
    profile();
  }

  function changeView(next) {
    view = next;
    render();
    window.scrollTo(0,0);
  }

  function showDialog(title,kicker,body) {
    $('dialogTitle').textContent = title;
    $('dialogKicker').textContent = kicker;
    $('dialogBody').innerHTML = body;
    if (!dialog.open) {
      dialogOrigin = document.activeElement;
      dialog.showModal();
    }
    $('dialogClose').focus();
  }

  function openEntry(id) {
    const entry = game.state.entries.find(item => item.id === id);
    if (!entry) return;
    const template = game.templates[entry.template];
    const choices = game.choiceSets[template.choiceSet];
    const result = entry.result ? `<p><strong>${entry.accepted ? '已记入纪事' : '人物婉拒'}</strong></p><p>${esc(entry.result)}</p>` :
      `<div class="choices">${choices.map((choice,index) =>
        `<button class="choice" data-choice="${index}" data-choice-entry="${id}">${esc(choice.label)}</button>`
      ).join('')}</div>`;
    showDialog(template.title,`${date(entry.turn)} · ${sceneName(template.scene)} · ${labels[template.type]}`,
      `<p class="story">${esc(entry.text)}</p>${result}`);
  }

  function showSave() {
    showDialog('存档','宫簿',`<p>每次推进月份、介入或新增人物后，游戏会在此浏览器自动保存。导出的 JSON 可带到另一台设备继续游玩。</p>
      <div class="save-actions"><button class="primary" id="saveNow">立即保存</button>
      <button class="plain" id="exportSave">导出 JSON</button><button class="plain" id="importSave">导入 JSON</button>
      <button class="plain" id="newGame">另起一局</button></div>
      <input id="saveFile" type="file" accept=".json,application/json" hidden>`);
  }

  function showCreator() {
    const interests = [...new Set(data.people.flatMap(p => p.interests))];
    const options = list => list.map(value => `<option>${esc(value)}</option>`).join('');
    showDialog('新添人物','人物图鉴',`<form class="form" id="personForm">
      <label>姓名<input name="name" maxlength="12" required></label>
      <label>家族姓氏<input name="clan" maxlength="4" required></label>
      <label>年龄<input name="age" type="number" min="18" max="75" value="20" required></label>
      <label>性别<select name="sex"><option value="f">女</option><option value="m">男</option></select></label>
      <label>主要抱负<select name="primary">${options(data.ambitions.map(a => a.name))}</select></label>
      <label>次要抱负<select name="secondary">${options(data.ambitions.slice(1).concat(data.ambitions[0]).map(a => a.name))}</select></label>
      <label>喜欢的事物<select name="interest">${options(interests)}</select></label>
      <label>喜欢的环境<select name="setting">${options(data.scenes.map(scene => scene.atmosphere))}</select></label>
      <label>交往方式<select name="social">${options(['书信','独处','主动交谈','朋友聚会'])}</select></label>
      <label>心愿<input name="secret" maxlength="72"></label>
      ${data.traits.map((trait,index) => `<label>${trait} <output>50</output><input name="trait${index}" type="range" min="0" max="100" value="50"></label>`).join('')}
      <div class="full"><button class="primary" type="submit">让此人入京</button></div>
    </form>`);
  }


  function exportSave() {
    const objectURL = URL.createObjectURL(new Blob([JSON.stringify(game.state,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = objectURL;
    link.download = 'liang-palace-chronicle-' + game.state.turn + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectURL),1000);
  }

  function useGame(save) {
    game = new PalaceChronicle(data,newSeed(),save);
    selected = game.living()[0]?.id ?? game.state.people[0].id;
    changeView('chronicle');
    persist();
  }

  function validGame(save) {
    if (!PalaceChronicle.validSave(save,data.version)) return false;
    const ids = new Set(save.people.map(p => p.id));
    const numeric = value => typeof value === 'number' && Number.isFinite(value);
    const ledger = save.agenda;
    const validLedger = ledger === undefined || ledger && Number.isInteger(ledger.actionTurn) &&
      ledger.actionTurn <= save.turn && Array.isArray(ledger.cases) &&
      ledger.cases.every(item => item && data.agendas.some(agenda => agenda.id === item.id) &&
        Number.isInteger(item.start) && item.start <= save.turn && typeof item.prepared === 'boolean' &&
        ['','ask','press','expired','ended'].includes(item.outcome) &&
        (item.followUp === null || Number.isInteger(item.followUp) && ['ask','press'].includes(item.outcome)) &&
        Array.isArray(item.history) && item.history.every(step => step &&
          Number.isInteger(step.turn) && typeof step.text === 'string' &&
          [step.affinity,step.trust,step.progress].every(value => value === undefined || numeric(value)))) &&
      (ledger.active === '' || ledger.cases.some(item => item.id === ledger.active && !item.outcome));
    return validLedger && ids.size === save.people.length &&
      save.people.every(p => [p.startAge,p.joined,p.health,p.mood,p.progress,p.endowments].every(numeric) &&
        [p.primary,p.secondary].every(selectAmbition) &&
        p.parents.every(id => ids.has(id) && id !== p.id) &&
        (!p.spouse || ids.has(p.spouse)) && (p.died === null || numeric(p.died)) &&
        p.partnerHistory.every(id => ids.has(id)) && save.families.some(family => family?.clan === p.clan) &&
        [...p.memories,...p.legacies].every(item => numeric(item?.turn) && typeof item.text === 'string')) &&
      save.relations.every(edge => ids.has(edge?.a) && ids.has(edge?.b) && [edge.affinity,edge.trust,edge.contacts,edge.last].every(numeric)) &&
      save.entries.every(entry => numeric(entry?.id) && numeric(entry.turn) && numeric(entry.priority) &&
        data.events.some(item => item.id === entry.template) && typeof entry.result === 'string' &&
        typeof entry.text === 'string' && Array.isArray(entry.actors) && entry.actors.length >= 1 &&
        entry.actors.every(id => ids.has(id))) &&
      save.notes.every(note => note && numeric(note.turn) && typeof note.text === 'string') &&
      save.families.every(family => numeric(family?.wealth) && numeric(family?.renown) &&
        Array.isArray(family.legacies) && family.legacies.every(item => numeric(item?.turn) && typeof item.text === 'string'));
  }

  try {
    const embedded = $('gameData');
    if (embedded) data = JSON.parse(embedded.textContent);
    else {
      const response = await fetch(dataURL);
      if (!response.ok) throw new Error('Game data ' + response.status);
      data = await response.json();
    }
    $('heroArt').innerHTML = Art.palaceScene();
    let save = null;
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (validGame(parsed)) save = parsed;
        else alertStatus('原存档无法读取，已开启新局。');
      }
    } catch {
      alertStatus('浏览器存档不可读取，可在存档中导入 JSON。');
    }
    useGame(save);
  } catch (error) {
    $('loadError').hidden = false;
    $('saveStatus').textContent = '载入失败';
    console.error(error);
    return;
  }

  $('chronicleTab').addEventListener('click',() => changeView('chronicle'));
  $('peopleTab').addEventListener('click',() => changeView('people'));
  $('peopleFilter').addEventListener('change',peopleList);
  $('createPerson').addEventListener('click',showCreator);
  $('saveButton').addEventListener('click',showSave);
  $('dialogClose').addEventListener('click',() => dialog.close());
  dialog.addEventListener('close',() => {
    if (dialogOrigin?.isConnected) dialogOrigin.focus();
    else $(view === 'people' ? 'peopleTab' : 'chronicleTab').focus();
  });
  $('advance').addEventListener('click',() => {
    game.month();
    render();
    persist();
    alertStatus(`已推进至${date()}`);
  });
  $('helpButton').addEventListener('click',() => showDialog('女帝如何观局','玩法',
    '<p>在「御前安排」挑一件想管的事。三个月内，每月可以做一次安排。先铺垫能提高应允机会，直接下旨可以争取时机，也可能伤及信任。</p>' +
    '<p>每推进一月，众人会按自己的性格、抱负、喜好和处境行动。日常写入宫簿，值得留意的事会出现在「本月见闻」。</p>' +
    '<p>翻阅事件时，可以安排见面、问明旧事，或留待他们自行处理。人物会按自己的性格与交情回应。推进时，待阅事件会按旁观选项记入纪事。</p>' +
    '<p>在「人物与家族」可以查阅关系与家谱，也可以新添人物。同伴的相识、婚育、离世与继承会随月份推进发生。</p>'));
  $('historyButton').addEventListener('click',() => {
    const life = game.state.entries.filter(entry => game.templates[entry.template].type === 'life' &&
      game.templates[entry.template].choiceSet === 'witness').slice(0,15);
    const records = game.state.notes.filter(note => note.turn < game.state.turn).slice(0,30);
    showDialog('历月纪事','宫簿',`${life.length ? '<h3>人生节点</h3>' : ''}<div class="choices">${life.map(entry => `
      <button class="choice" data-entry="${entry.id}">${esc(date(entry.turn))} · ${esc(game.templates[entry.template].title)} · ${esc(person(entry.actors[0])?.name)}</button>`).join('')}</div>
      ${records.length ? '<h3>日常记载</h3>' : ''}${records.map(note => noteMarkup(note,true)).join('') ||
      empty('推进月份后，旧记会出现在这里。')}`);
  });

  document.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.entry) openEntry(Number(button.dataset.entry));
    if (button.id === 'chooseAgenda') selectAgenda();
    if (button.dataset.agendaRecord) showAgendaRecord(button.dataset.agendaRecord);
    if (button.dataset.newAgenda && game.beginAgenda(button.dataset.newAgenda)) {
      renderAgenda();
      persist();
      dialogOrigin = $('agenda').querySelector('.agenda-option');
      dialog.close();
    }
    if (button.dataset.agendaAction && game.takeAgendaAction(button.dataset.agendaAction)) {
      render();
      persist();
      $('advance').focus({preventScroll:true});
    }
    if (button.dataset.view) changeView(button.dataset.view);
    if (button.dataset.person) {
      selected = button.dataset.person;
      const id = selected;
      render();
      if (matchMedia('(max-width: 770px)').matches) $('profile').scrollIntoView({block:'start'});
      else [...document.querySelectorAll('[data-person]')].find(item => item.dataset.person === id)?.focus({preventScroll:true});
    }
    if (button.dataset.choiceEntry) {
      const result = game.resolve(Number(button.dataset.choiceEntry),Number(button.dataset.choice));
      if (result) {
        render();
        persist();
        openEntry(result.id);
      }
    }
    if (button.id === 'saveNow') {
      const saved = persist();
      dialog.close();
      alertStatus(saved ? '本局已保存。' : '浏览器存储不可用。请导出 JSON。');
    }
    if (button.id === 'exportSave') exportSave();
    if (button.id === 'importSave') $('saveFile').click();
    if (button.id === 'newGame') showDialog('另起一局','存档',
      '<p>新一局会替换这个浏览器中的当前进度。需要保留旧进度时，可以先导出 JSON。</p>' +
      '<div class="save-actions"><button id="exportSave" class="plain">导出当前进度</button>' +
      '<button id="confirmNew" class="primary">开始新一局</button></div>');
    if (button.id === 'confirmNew') {
      dialog.close();
      useGame(null);
      alertStatus('新的宫簿已经开启。');
    }
  });

  $('dialogBody').addEventListener('change',async event => {
    if (event.target.id !== 'saveFile' || !event.target.files[0]) return;
    const input = event.target;
    try {
      const save = JSON.parse(await input.files[0].text());
      if (!validGame(save)) throw new Error('Unknown save');
      useGame(save);
      dialog.close();
      alertStatus('已恢复到 ' + date() + '。');
    } catch {
      const message = document.createElement('p');
      message.setAttribute('role','alert');
      message.textContent = '这份文件无法读取。请选择人间纪事格式的 JSON 存档。';
      $('dialogBody').querySelector('[role="alert"]')?.remove();
      input.after(message);
      input.value = '';
    }
  });

  $('dialogBody').addEventListener('input',event => {
    if (event.target.type === 'range') event.target.previousElementSibling.value = event.target.value;
  });

  $('dialogBody').addEventListener('submit',event => {
    if (event.target.id !== 'personForm') return;
    event.preventDefault();
    const values = new FormData(event.target);
    const name = values.get('name').trim();
    const clan = values.get('clan').trim();
    const primary = data.ambitions.find(item => item.name === values.get('primary')).id;
    const secondary = data.ambitions.find(item => item.name === values.get('secondary')).id;
    if (!name || !clan || game.state.people.some(p => p.name === name) || primary === secondary) {
      const message = document.createElement('p');
      message.setAttribute('role','alert');
      message.className = 'full';
      message.textContent = '请填写姓名和姓氏，使用未被占用的姓名，并为人物选择两种不同的抱负。';
      event.target.querySelector('[role="alert"]')?.remove();
      event.target.prepend(message);
      return;
    }
    const p = game.addPerson({
      name,clan,primary,secondary,role:'新入京',age:Number(values.get('age')),
      sex:values.get('sex'),traits:data.traits.map((_,index) => Number(values.get('trait' + index))),
      interests:[values.get('interest')],setting:values.get('setting'),social:values.get('social'),
      secret:values.get('secret').trim() || '希望在这里找到自己的去处。',parents:[],spouse:'',
      color:'#598270',memory:'初到梁宫，开始建立自己的交情。'
    });
    game.note('market','京城来了新客',p.name + '抵京，开始了新生活。','daily',[p.id]);
    selected = p.id;
    $('peopleFilter').value = 'living';
    render();
    persist();
    dialog.close();
    if (matchMedia('(max-width: 770px)').matches) $('profile').scrollIntoView({block:'start'});
  });
})();

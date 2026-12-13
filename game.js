/* Deschamps et Cie: the engine. State, rules, screens. No story text lives here: see data.js. */
(() => {
  const D = window.DC;
  const SAVE = 'dc-save-v1';
  const $screen = document.getElementById('screen');
  const $sheet = document.getElementById('sheet');
  const $toast = document.getElementById('toast');
  const A3 = D.ACT3;
  const ALLTASKS = [...D.TASKS, ...A3.TASKS];
  const TASK = Object.fromEntries(ALLTASKS.map(t => [t.id, t]));
  const ROOM = Object.fromEntries([...D.ROOMS, D.MARKET, ...Object.entries(A3.ROOMS).map(([id, r]) => ({ id, ...r }))].map(r => [r.id, r]));
  const EVENT3 = Object.fromEntries(A3.EVENTS.map(e => [e.id, e]));
  const A4 = D.ACT4;
  const EVENT4 = Object.fromEntries(A4.EVENTS.map(e => [e.id, e]));
  const A5 = D.ACT5;
  const EVENT5 = Object.fromEntries(A5.EVENTS.map(e => [e.id, e]));
  const EVENT = Object.fromEntries(D.EVENTS.map(e => [e.id, e]));
  const A2 = D.ACT2;
  const EVENT2 = Object.fromEntries(A2.EVENTS.map(e => [e.id, e]));
  const CLIENT = Object.fromEntries(A2.CLIENTS.map(c => [c.id, c]));

  // ------------------------------------------------------------------ state
  let S;
  function fresh() {
    return { v: 1, screen: 'intro', intro: 0, day: 1, francs: D.START.francs, fatigue: D.START.fatigue,
      hands: 0, handsMax: 0, tokens: [], count: {}, seen: [], hires: [], room: null,
      sheet: null, rest: false, night: null, opening: null };
  }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s && s.v === 1) return s; } catch (e) {}
    return null;
  }

  // ------------------------------------------------------------------ need / give
  function has(tok) {
    if (tok.startsWith('!')) return !has(tok.slice(1));
    if (tok.startsWith('day:')) return S.day >= +tok.slice(4);
    if (tok.startsWith('seen:')) return S.seen.includes(tok.slice(5));
    if (tok === 'tired') return S.fatigue >= 3;
    if (tok === 'hired') return S.hires.length > 0;
    if (tok.startsWith('week:')) return !!S.a2 && S.a2.week >= +tok.slice(5);
    if (tok.startsWith('owed:')) return !!S.a2 && S.a2.owed.some(o => o.client === tok.slice(5));
    if (tok === 'bastille') return !!S.a2 && weekHas(S.a2.week, [1893, 6, 14]);
    if (tok.startsWith('at:')) return has('a4at:' + tok.slice(3));
    if (tok.startsWith('ch:')) return has('a4ch:' + tok.slice(3));
    if (tok === 'poor') return S.francs < 150;
    if (tok.startsWith('act:')) { const k = +tok.slice(4); return k === 1 || (k === 2 && !!S.a2) || (k === 3 && !!S.a3) || (k === 4 && !!S.a4) || (k === 5 && !!S.a4 && S.a4.act === 5); }
    if (tok === 'epi') return S.screen === 'epilogue' || S.profileBack === 'epilogue' || S.epi != null;
    if (tok.startsWith('ever:')) { const id = tok.slice(5); return S.hires.includes(id) || S.tokens.includes('fired:' + id); }
    if (tok.startsWith('a4at:')) { if (!S.a4) return false; const [c, w] = tok.slice(5).split('.').map(Number), cc = S.a4.chapter + 1; return cc > c || (cc === c && S.a4.cw >= w); }
    if (tok.startsWith('a4ch:')) return !!S.a4 && S.a4.chapter + 1 === +tok.slice(5);
    if (tok === 'machine') return !!S.a4 && !!S.a4.machine;
    if (tok === 'queue') return false;   // queued events are only ever shown from the queue
    if (tok === 'ready') return A3.TASKS.filter(t => t.ready).every(isDone);
    if (tok.startsWith('a3week:')) return !!S.a3 && S.a3.week >= +tok.slice(7);
    if (tok.startsWith('regulars:')) return !!S.a3 && regulars().length >= +tok.slice(9);
    if (tok.startsWith('talk:')) return !!S.a3 && S.a3.talk >= +tok.slice(5);
    if (tok.startsWith('client:')) { const [, id, st] = tok.split(':'); const c = S.a3 && S.a3.clients[id]; return st === 'none' ? !c : !!c && c.stage === st; }
    return S.tokens.includes(tok);
  }
  const needsMet = need => (need || []).every(has);
  function apply(gives) {
    for (const g of gives || []) {
      let m;
      if ((m = g.match(/^fr([+-]\d+)$/))) S.francs += +m[1];
      else if ((m = g.match(/^fatigue([+-]\d+)$/))) S.fatigue = clamp(S.fatigue + +m[1], 0, D.FATIGUE_MAX);
      else if ((m = g.match(/^hands([+-]\d+)$/))) {
        if (S.a2 && !S.a3) S.a2.adj = (S.a2.adj || 0) + +m[1];   // Act II: the workroom's week, on the soonest dress
        else { S.hands = Math.max(0, S.hands + +m[1]); S.handsMax = Math.max(S.handsMax, S.hands); } }
      else if (g.startsWith('take:')) {
        const t = g.slice(5); S.tokens = S.tokens.filter(x => x !== t);
        if (t.startsWith('done:')) S.count[t.slice(5)] = 0;
      } else if ((m = g.match(/^rep([+-]\d+)$/))) { if (S.a2) S.a2.rep += +m[1]; }
      else if (g.startsWith('collect:')) collect(g.slice(8));
      else if (g.startsWith('letter:')) S.a3.clients[g.slice(7)] = { stage: 'letter' };
      else if (g.startsWith('meet:')) {
        const [, id, how] = g.split(':'), c = S.a3.clients[id] || (S.a3.clients[id] = {});
        if (how === 'right') { c.stage = 'met'; S.a3.queue.push('sym:' + id); }
        else { c.stage = 'gone'; S.francs += A3.CLIENTS[id].fee; }
      }
      else if (g.startsWith('bond:')) { const c = S.a3.clients[g.slice(5)]; c.bond = (c.bond || 0) + 1; S.francs += A3.BOND_GIFT; }
      else if (g.startsWith('eve:start:')) S.eve = { cid: g.slice(10), score: 0, care: false, stopped: false };
      else if (g === 'eve:good') S.eve.score++;
      else if (g === 'eve:stop') S.eve.stopped = true;
      else if (g === 'eve:care') S.eve.care = true;
      else if (g === 'eve:end') {
        const e = S.eve, c = S.a3.clients[e.cid], pts = e.score + (e.care ? 1 : 0);
        c.bond = (c.bond || 0) + pts; c.nights = (c.nights || 0) + 1;
        if (e.stopped) c.retry = true; else { c.path = (c.path || 0) + 1; c.retry = false; }
        if (pts >= 3) S.francs += A3.BOND_GIFT;
        S.eve = null;
      }
      else if (g.startsWith('night:')) { const c = S.a3.clients[g.slice(6)]; c.nights = (c.nights || 0) + 1; }
      else if (g.startsWith('rule:')) { if (!S.a3.rules.includes(g.slice(5))) S.a3.rules.push(g.slice(5)); }
      else if (g.startsWith('queue:')) S.a3.queue.push(g.slice(6));
      else if (g.startsWith('symbol:')) { const [, id, glyph] = g.split(':'); Object.assign(S.a3.clients[id], { symbol: glyph, stage: 'regular' }); }
      else if (g === 'machine:cash') { S.francs -= A4.MACHINE.cash; S.a4.machine = 'cash'; }
      else if (g === 'machine:credit') { S.a4.machine = 'credit'; S.a4.instLeft = A4.MACHINE.weeks; }
      else if (g === 'machine:lost') { S.a4.machine = null; S.a4.instLeft = 0; if (S.a4.wk) S.a4.wk.inst = true; }
      else if (g === 'inst:loan') { const a = S.a4; a.loan += A4.MACHINE.inst; a.instLeft--; a.wk.inst = true; a.wk.lines.push(['The machine, instalment paid by Rosa', 0]); }
      else if (g === 'partner') { const a = S.a4; a.partner = true; S.francs += A4.PARTNER_SAVINGS; a.loan = 0; if (S.a2) S.a2.loan = 0; if (S.a3) S.a3.loan = 0;
        S.hands += A4.PARTNER_HANDS; S.handsMax += A4.PARTNER_HANDS; if (!S.tokens.includes('partner')) S.tokens.push('partner'); }
      else if (g.startsWith('fire:')) { const id = g.slice(5); S.hires = S.hires.filter(x => x !== id); S.tokens.push('fired:' + id); }
      else if (g.startsWith('rosasick:')) S.a4.rosaSick = +g.slice(9);
      else if (g === 'coalgift') S.a4.coalFree = 3;
      else if (g === 'pawn:ring') { S.francs += A5.PAWN.ring; S.tokens.push(g); }
      else if (g === 'pawn:machine') { S.francs += A5.PAWN.machine; S.a4.machine = null; S.a4.instLeft = 0; S.tokens.push(g); }
      else if (g === 'redeem') { S.francs -= A5.PAWN.redeem; S.a4.machine = 'cash'; S.tokens = S.tokens.filter(x => x !== 'pawn:machine'); }
      else if (g === 'talk:cover') { if (S.a3) S.a3.talk = Math.max(0, S.a3.talk - 4); }
      else if (g === 'fed') S.hunger = 0;
      else if (g === 'rest') S.rest = true;
      else if (g === 'rosa' && !has('rosa')) { S.tokens.push('rosa'); S.hands += D.HANDS.rosa; S.handsMax += D.HANDS.rosa; }
      else if (!S.tokens.includes(g)) S.tokens.push(g);
    }
  }
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  // ------------------------------------------------------------------ calendar and hands
  const dateOf = day => { const [y, m, d] = D.START_DATE; return new Date(y, m, d + day - 1); };
  const fmtDate = day => dateOf(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const weekday = day => dateOf(day).getDay(); // 0 Sunday, 6 Saturday
  function handsToday() {
    let h = D.HANDS.anouk - Math.floor(S.fatigue / 2);
    if (has('rosa')) h += D.HANDS.rosa;
    if (has('linen')) h += D.HANDS.linen;
    // the girls she hires are working out their notice elsewhere: they start the day the shop opens
    return Math.max(1, h);
  }
  const wages = () => S.hires.reduce((a, id) => a + D.GIRLS[id].wage, 0);

  // ------------------------------------------------------------------ tasks
  const isDone = t => S.tokens.includes('done:' + t.id);
  const altTaken = t => t.alt && D.TASKS.some(o => o.alt === t.alt && o.id !== t.id && isDone(o));
  function why(t) { // null if the task can be done now, else a short reason
    if (isDone(t)) return 'done';
    if (altTaken(t)) return 'alt';
    if (!needsMet(t.need)) return 'locked';
    if ((t.fr || 0) > S.francs) return 'Not enough money';
    if ((t.hands || 0) > S.hands) return 'Not enough hands today';
    return null;
  }
  function doTask(id) {
    const t = TASK[id]; if (!t || why(t)) return;
    S.hands -= t.hands || 0; S.francs -= t.fr || 0;
    const n = (S.count[id] || 0) + 1; S.count[id] = n;
    if (id === 'v_sew') S.francs += A3.SEW.francs;
    const times = t.times || 1;
    if (n >= times) { S.tokens.push('done:' + id); apply(t.give); }
    const text = Array.isArray(t.text) ? t.text[n - 1] : t.text;
    Sfx.play(t.sfx || (t.fr ? 'coin' : 'tap')); Native.tap();
    S.sheet = { kind: 'result', scene: t.scene, portrait: t.portrait, title: stripTags(t.label) + (times > 1 && times < 99 ? ` (${n}/${times})` : ''), text, after: 'events' };
    save(); render();
  }
  function roomProgress(roomId) {
    const tasks = ALLTASKS.filter(t => t.room === roomId && t.id !== 'v_sew');
    let total = 0, done = 0; const groups = {};
    for (const t of tasks) {
      const times = t.times || 1, c = Math.min(S.count[t.id] || 0, times) / times;
      if (t.alt) { groups[t.alt] = Math.max(groups[t.alt] || 0, c); continue; }
      total += 1; done += c;
    }
    for (const g in groups) { total += 1; done += groups[g]; }
    return total ? done / total : 0;
  }
  function readiness() {
    const items = [];
    const seenAlt = new Set();
    for (const t of D.TASKS.filter(t => t.req)) {
      if (t.alt) { if (seenAlt.has(t.alt)) continue; seenAlt.add(t.alt);
        const grp = D.TASKS.filter(o => o.alt === t.alt);
        const f = grp.some(isDone) ? '' : firstNeed(t);
        items.push({ label: (t.alt === 'table' ? 'A cutting table' : stripTags(t.label)) + (f ? `. First: ${f}` : ''), ok: grp.some(isDone) });
      } else items.push({ label: stripTags(t.label), ok: isDone(t) });
    }
    items.push({ label: 'At least one bolt of cloth', ok: D.TASKS.some(t => t.cloth && isDone(t)) });
    return items;
  }
  const ready = () => readiness().every(i => i.ok);
  // what has to happen before a locked task can be done, in words: "Clear the rubble (the courtyard)"
  function firstNeed(t) {
    const tok = (t.need || []).find(n => !has(n));
    if (!tok || !tok.startsWith('done:') || !TASK[tok.slice(5)]) return '';
    const pre = TASK[tok.slice(5)], r = ROOM[pre.room];
    return stripTags(pre.label) + (r && pre.room !== t.room ? ` (${stripTags(r.name || r.title || '').toLowerCase()})` : '');
  }
  function reputation() {
    let rep = 0;
    for (const t of D.TASKS) if (t.rep && isDone(t)) rep += t.rep;
    for (const id of S.hires) rep += D.GIRLS[id].rep;
    if (has('violets')) rep += 1;
    rep -= 3 * readiness().filter(i => !i.ok).length;
    return rep;
  }

  // ------------------------------------------------------------------ days and events
  function startDay() {
    S.handsMax = S.hands = handsToday();
    S.screen = 'house'; S.room = null; S.rest = false;
    if (weekday(S.day) === 0 && !S.seen.includes('sunday:' + S.day)) {
      S.seen.push('sunday:' + S.day); openEvent('sunday');
    } else nextEvent('morning');
    save(); render();
  }
  function nextEvent(when) {
    if (S.sheet) return false;
    const e = D.EVENTS.find(e => !S.seen.includes(e.id) && (e.when === 'any' || e.when === when) && needsMet(e.need));
    if (!e) return false;
    S.seen.push(e.id); openEvent(e.id); return true;
  }
  function openEvent(id) {
    S.sheet = { kind: 'event', id };
    Sfx.play(id === 'rosa' || EVENT[id]?.girl ? 'knock' : 'tap');
  }
  // An evening upstairs: arrival and the first read (beat 0), the second read (beat 2), afterwards (beat 3).
  // A "stop" goes straight to afterwards, and the same evening comes round again another week.
  // the age setting: 'full' (18+), 'fade' (the door closes), or null (not asked yet)
  const ADULT_KEY = 'dc-adult-v1', HEAT_KEY = 'dc-heat-v1';
  (() => { const old = localStorage.getItem('dc-age-v1');   // the first version of the gate
    if (old) { localStorage.setItem(ADULT_KEY, '1'); if (!localStorage.getItem(HEAT_KEY)) localStorage.setItem(HEAT_KEY, old); localStorage.removeItem('dc-age-v1'); } })();
  const adult = () => localStorage.getItem(ADULT_KEY) === '1';
  const heat = () => localStorage.getItem(HEAT_KEY);
  const faded = () => heat() === 'fade';
  let notYet = false;
  function eveningIndex(cid) {
    const c = S.a3.clients[cid], p = c.path || 0, n = A3.PATHS[cid].evenings.length;
    return p < n ? p : 2 + ((p - n) % (n - 2));
  }
  const pairOk = id => hasArt(`art/scenes/pair-${id}.jpg`) && !(faded() && id === 'adele');
  function eveningBeat(cid, beat) {
    const P = A3.PATHS[cid], C = A3.CLIENTS[cid], c = S.a3.clients[cid], F = A3.FADE;
    let ev = P.evenings[eveningIndex(cid)];
    if (faded()) ev = { ...ev, after: { text: F.after(C.name), choices: [{ label: F.downLabel, care: true, text: F.down }] } };
    const base = { portrait: cid, night: true, title: `${C.night} evening · ${ev.title}` };
    // the order of the choices varies by evening, so the good read is never always in the same place
    const turn = (arr, k) => arr.map((_, i) => arr[(i + k) % arr.length]);
    const shift = eveningIndex(cid) + beat + cid.length;
    // a tool choice she can't make yet uses its stand-in (alt: { label, text }), or drops out if it has none
    const owned = ch => !ch.need || has(ch.need) ? ch : ch.alt ? { ...ch, ...ch.alt, need: undefined } : null;
    const read = (r, next) => turn(r.choices.map(owned).filter(Boolean), shift).map(ch => ({ label: ch.label, next,
      give: [...(beat === 0 ? ['eve:start:' + cid] : []), ...(ch.read === 'good' ? ['eve:good'] : ch.read === 'stop' ? ['eve:stop'] : [])],
      text: ch.text, ...(ch.read === 'stop' ? { next: `eve:${cid}:3` } : {}) }));
    if (beat === 0 && faded()) return { ...base, text: ev.arrive + '\n\n' + F.door,
      choices: [{ label: F.label, next: `eve:${cid}:3`, give: ['eve:start:' + cid, 'eve:good', 'eve:good'], text: F.passing }] };
    if (beat === 0) return { ...base, text: (c.retry ? `<em>${C.name} has asked to try this one again.</em>\n\n` : '') + ev.arrive + '\n\n' + ev.read1.text, choices: read(ev.read1, `eve:${cid}:2`) };
    if (beat === 2) return { ...base, text: ev.read2.text, choices: read(ev.read2, `eve:${cid}:3`) };
    // afterwards: the goodbye is chosen by what the bond will be once this evening is counted
    const e = S.eve || { score: 0, stopped: false };
    return { ...base, text: (e.stopped ? P.stopped + '\n\n' : '') + ev.after.text,
      choices: turn(ev.after.choices, shift + 1).map(ch => {
        const pts = e.score + (ch.care ? 1 : 0), bond = (c.bond || 0) + pts;
        const bye = ev.noBye ? '' : P.bye[bond >= 10 ? 2 : bond >= 4 ? 1 : 0];   // a perfect run: close, then a breath away by the second evening, a kiss by the fourth
        const pair = bond >= 10 && pairOk(cid) ? `pair-${cid}` : undefined;
        return { label: ch.label, scene: pair, give: [...(ch.care ? ['eve:care'] : []), 'eve:end'],
          text: ch.text + (bye ? '\n\n' + bye : '') + (pts >= 3 ? `\n\n<em>${C.name} leaves a little more than the fee on the chair: +${A3.BOND_GIFT} fr.</em>` : '') };
      }) };
  }
  function eventData(id) {
    if (id === 'sunday') return D.SUNDAY;
    if (id === 'a2_rent') return A2.RENT_SHORT;
    if (EVENT2[id]) return EVENT2[id];
    if (EVENT3[id]) return EVENT3[id];
    if (id === 'a3_rent') return A3.RENT_SHORT;
    if (id === 'a4_rent') return A4.RENT_SHORT;
    if (id === 'a4_inst') return A4.MACHINE_SHORT;
    if (id === 'a4_eat' || id === 'a4_eat2') return { ...A4.EAT, text: id === 'a4_eat' ? A4.EAT.text : A4.EAT.again, choices: [{ label: 'Eat' }] };
    if (EVENT4[id]) return EVENT4[id].machine ? machineEvent(EVENT4[id]) : EVENT4[id];
    if (EVENT5[id]) { const e = EVENT5[id]; return e.layoff ? layoffEvent(e) : e.pawn ? pawnEvent(e) : e; }
    if (id.startsWith('night:') && (A3.PATHS || {})[id.slice(6)]) return eveningBeat(id.slice(6), 0);
    if (id.startsWith('eve:')) { const [, cid, beat] = id.split(':'); return eveningBeat(cid, +beat); }
    if (id.startsWith('night:')) {
      const cid = id.slice(6), C = A3.CLIENTS[cid], N = A3.NIGHTS[cid], c = S.a3.clients[cid];
      const after = N.after[Math.min(c.bond || 0, N.after.length - 1)];
      const props = ['ribbon', 'pins', 'cuffs', 'silk'].filter(p => has(p)).concat('voice');
      return { title: `${C.night} evening`, portrait: cid, night: true,
        text: N.arrive + `\n\n<em>She opens the armoire.</em>`,
        choices: props.map(p => ({ label: (p === 'voice' ? '' : icon(p, 'choice-ico') + ' ') + A3.PROPS[p], give: ['night:' + cid, ...(p === N.best ? ['bond:' + cid] : [])],
          text: N[p] + '\n\n' + after + (p === N.best ? `\n\n<em>${C.name} leaves a little more than the fee on the chair: +${A3.BOND_GIFT} fr.</em>` : '') })) };
    }
    if (id.startsWith('sym:')) {
      const cid = id.slice(4), c = A3.CLIENTS[cid];
      return { title: A3.SYMBOL.title, portrait: null, text: A3.SYMBOL.text + `\n\nWhich mark is ${c.name}'s?`,
        choices: c.symbols.map(g => ({ label: g, give: ['symbol:' + cid + ':' + g],
          text: `She draws it small in the margin: ${g}.\n\n${c.name}'s first evening is conversation, as every first evening is. From next week, ${c.night} is hers.` })) };
    }
    const e = EVENT[id];
    if (!e.girl) return e;
    const g = D.GIRLS[e.girl];
    return { ...e, text: g.text + `\n\n<span class="facts"><b>${g.name}</b> · ${g.skill} · ${g.flaw}<br>${g.wage} francs a week · starts the day the shop opens</span>`,
      choices: [
        { label: `Hire her`, give: ['hired', 'hired:' + e.girl], hire: e.girl,
          text: `"The day we open, then. Monday the twenty-fourth, seven o'clock." ${g.name.split(' ')[0]} nods once, as if a door has opened that she had expected to stay shut.` },
        { label: `Thank her, and send her away`, text: `"Not yet," Anouk says. "But thank you for coming."` },
      ] };
  }
  function choose(i) {
    const s = S.sheet; if (!s || s.kind !== 'event') return;
    const ev = eventData(s.id), c = ev.choices[i]; if (!c) return;
    if (c.hire && !S.hires.includes(c.hire)) S.hires.push(c.hire);
    apply(c.give);
    if (ev.talk && S.a3) S.a3.talk = Math.max(0, S.a3.talk + ev.talk);
    if (c.loan || c.sell) coverRent(c);
    Sfx.play('tap'); Native.tap();
    const after = s.after || 'events';
    S.sheet = c.text ? { kind: 'result', title: ev.title, text: c.text, after, next: c.next, scene: c.scene, portrait: ev.night ? ev.portrait : undefined } : c.next ? { kind: 'event', id: c.next, after } : null;
    if (!S.sheet) afterSheet(after);
    save(); render();
  }
  function closeSheet() {
    const s = S.sheet, after = s && s.after; S.sheet = null;
    if (s && s.next) { S.sheet = { kind: 'event', id: s.next, after }; save(); render(); return; }
    afterSheet(after); save(); render();
  }
  function afterSheet(after) {
    if (S.a4) { if (after === 'endweek4') endWeek4(); else openNext4(); return; }
    if (S.a3) { if (after === 'endweek3') endWeek3(); else nextQueued(); return; }
    if (S.a2) { if (after === 'endweek') endWeek(); return; }
    if (S.rest) { endDay(); return; }
    if (after === 'events') nextEvent('any');
  }
  // She overworks and forgets to eat. Working to the bone makes her hungrier; Rosa feeds her when she's about.
  // Hungry (3+) makes her more tired; starving (4) in Acts IV–V brings Rosa's "Eat."
  function bodyTick(weekly) {
    const rosaFeeds = has('rosa') && !(S.a4 && S.a4.rosaSick);
    const worn = S.a4 ? S.hands < 3 : S.a3 ? S.hands <= 0 && S.a3.slept !== S.a3.week : S.a2 ? S.a2.late > 0 : S.hands < 3;   // Act III counts evening hands; Act II, late nights
    let h = (S.hunger || 0) + (weekly ? (worn ? 2 : 1) : (S.hands <= 0 ? 1 : 0));
    if (rosaFeeds && (weekly || S.day % 2 === 0)) h -= 1;
    S.hunger = clamp(h, 0, 4);
    if (S.hunger >= 3) S.fatigue = clamp(S.fatigue + 1, 0, D.FATIGUE_MAX);
    if (S.hunger >= 4 && S.a4) S.a4.eat = true;
  }
  function eatMeal() {
    const P = D.PROFILE, cost = S.a2 ? 4 : 1;
    if (!(S.hunger > 0)) { toast(`She isn't hungry.`); return; }
    const evenings = (S.a3 && !S.a4) || (S.a2 && !S.a3);   // supper upstairs doesn't take an evening hand; in Act II there's no hand pool
    if (!evenings && S.hands < 1) { toast(`No time left to sit down and eat.`); return; }
    if (!evenings) S.hands -= 1; S.francs -= cost; S.hunger = Math.max(0, S.hunger - 2);
    Sfx.play('tap'); toast(P.eat.done[((S.day || 0) + S.francs) % P.eat.done.length]); save(); render();
  }
  function endDay() {
    let paid = 0;
    if (!S.rest) bodyTick(false);
    if (S.rest) S.fatigue = 0;
    else if (S.hands <= 0) S.fatigue = clamp(S.fatigue + 1, 0, D.FATIGUE_MAX);
    else if (S.hands >= 2) S.fatigue = clamp(S.fatigue - 1, 0, D.FATIGUE_MAX);
    // no wages before opening: the girls haven't started yet
    const mood = S.rest || S.fatigue === 0 ? 'fresh' : S.fatigue >= 3 ? 'spent' : 'worn';
    const pool = D.NIGHT[mood];
    S.night = { text: pool[S.day % pool.length], paid, rest: S.rest };
    S.rest = false; S.sheet = null; S.screen = 'night';
    Sfx.play('night'); save(); render();
  }
  function sleep() {
    S.day += 1;
    if (S.day >= D.OPEN_BY) { openShop(true); return; }
    startDay();
  }
  function openShop(forced) {
    const rep = reputation();
    const tier = [...D.OPENING.tiers].reverse().find(t => rep >= t.min) || D.OPENING.tiers[0];
    S.opening = { rep, tier: tier.name, text: tier.text, forced, missing: readiness().filter(i => !i.ok).map(i => i.label), day: S.day };
    S.screen = 'open'; S.sheet = null;
    Sfx.play('bell'); Native.thud(); save(); render();
  }

  // ================================================================== ACT II: THE BELL
  // S.a2 holds the act: the week, its hands, cloth in stock, orders, money owed, reputation.
  const ymd = d => [d.getFullYear(), d.getMonth(), d.getDate()];
  const mkDate = a => new Date(a[0], a[1], a[2]);
  const weekDate = w => { const d = mkDate((S.a3 || S.a2).start); d.setDate(d.getDate() + 7 * (w - 1)); return d; };
  function weekHas(w, a) { const m = weekDate(w), t = mkDate(a); return t >= m && t < new Date(m.getFullYear(), m.getMonth(), m.getDate() + 7); }
  const fmtWeek = w => 'Week of ' + weekDate(w).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];

  function startAct2() {
    const open = dateOf(S.opening.day), start = new Date(open);
    start.setDate(start.getDate() + ((8 - open.getDay()) % 7 || 7));   // the Monday after opening day
    const stock = { cotton: 0, wool: 0, silk: 0 };
    for (const t of D.TASKS) if (t.cloth && isDone(t)) stock[t.id] += A2.LENGTHS_PER_BOLT;
    S.a2 = { start: ymd(start), week: 1, last: 1, stock, orders: [], owed: [], rep: Math.max(0, S.opening.rep),
      late: 0, rentPaid: false, loan: 0, used: [], nextId: 1, summary: null, end: null };
    const end = mkDate(A2.END_DATE);
    while (weekDate(S.a2.last) < end) S.a2.last++;
    S.fatigue = 0; S.sheet = null; S.screen = 'a2intro';
    save(); render();
  }
  function weekHands() {
    let h = A2.HANDS.anouk - 2 * S.fatigue;
    if (has('rosa:full')) h += A2.HANDS.rosaFull; else if (has('rosa')) h += A2.HANDS.rosaEvenings;
    for (const id of S.hires) h += A2.GIRL_HANDS[id] || 0;
    return Math.max(2, h);
  }
  const weekWages = () => wages() + (has('rosa:full') ? A2.ROSA_WAGE : 0);
  function startWeek() {
    const a = S.a2;
    S.handsMax = S.hands = 0; a.late = 0; a.adj = 0;
    makeOffers();
    S.screen = 'shop';
    const e = A2.EVENTS.find(e => !S.seen.includes(e.id) && needsMet(e.need));
    if (e) { S.seen.push(e.id); openEvent(e.id); }
    save(); render();
  }
  function makeOffers() {
    const a = S.a2;
    let n = 1 + Math.floor(a.rep / 8) + (Math.random() < 0.5 ? 1 : 0) + (has('prices:low') ? 1 : 0) + (has('rosa:full') ? 1 : 0) + Math.ceil(S.hires.length / 2);   // more girls at the tables, more work through the door
    if (weekDate(a.week) >= new Date(1893, 6, 17)) n -= 1;   // Paris begins to leave
    n = clamp(n, 1, 4);
    const onTable = new Set(a.orders.map(o => o.client));   // one order per customer on the screen at a time
    const pool = A2.CLIENTS.filter(c => (c.minRep || 0) <= a.rep && !(c.once && a.used.includes(c.id)) && !onTable.has(c.id));
    for (let i = 0; i < n && pool.length; i++) {
      const c = pick(pool), gid = pick(c.wants), g = A2.GARMENTS[gid];
      pool.splice(pool.indexOf(c), 1);
      if (c.once) a.used.push(c.id);
      const price = Math.round(g.price * (has('prices:low') ? 0.85 : 1));
      a.orders.push({ id: a.nextId++, client: c.id, garment: gid, work: g.work, done: 0, price, due: a.week + dueWeeks(g) - 1, status: 'offer', crew: [] });
    }
  }
  const order = id => S.a2.orders.find(o => o.id === +id);
  const dueWeeks = g => pick(A2.DUE) + (g.work >= 20 ? 1 : 0) + (g.work >= 40 ? 1 : 0);   // big dresses are wanted later

  // ------------------------------------------------ the workroom: each person sits at one dress until it's done
  const shopAct = () => S.a4 || (S.a2 && !S.a3 ? S.a2 : null);
  function workers() {
    const list = [];
    if (S.a4) {
      list.push({ id: 'anouk', name: 'Anouk', rate: K().ANOUK_SEAT });
      list.push(S.a4.rosaSick ? { id: 'rosa', name: 'Rosa', rate: 0, ill: true } : { id: 'rosa', name: 'Rosa', rate: K().WORKROOM_ROSA });
    } else {
      list.push({ id: 'anouk', name: 'Anouk', rate: Math.max(4, A2.HANDS.anouk - 2 * S.fatigue) + A2.HANDS.late * (S.a2.late || 0) });
      list.push({ id: 'rosa', name: 'Rosa', rate: has('rosa:full') ? A2.HANDS.rosaFull : A2.HANDS.rosaEvenings });
    }
    for (const id of S.hires) list.push({ id, name: D.GIRLS[id].name.split(' ')[0], rate: A2.GIRL_HANDS[id] || 12 });
    if (S.a4 && has('margot:piece')) list.push({ id: 'margot', name: 'Margot', rate: A5.MARGOT_PIECE.hands });
    return list;
  }
  const activeOrders = () => shopAct().orders.filter(o => o.status === 'active');
  const seatOf = wid => activeOrders().find(o => (o.crew || []).includes(wid));
  const freeWorkers = () => workers().filter(w => !w.ill && !seatOf(w.id));
  function crewRate(o) {
    const W = Object.fromEntries(workers().map(w => [w.id, w.rate]));
    const r = (o.crew || []).reduce((s, id) => s + (W[id] || 0), 0);
    return S.a4 && S.a4.machine && S.a4.machineOn === o.id ? Math.round(r * K().MACHINE.mult) : r;
  }
  const weeksLeft = o => { const r = crewRate(o); return r > 0 ? Math.ceil((o.work - o.done) / r) : Infinity; };
  const inWeeks = n => n <= 1 ? 'this week' : n === 2 ? 'next week' : `in ${n} weeks`;
  const names = ids => { const W = Object.fromEntries(workers().map(w => [w.id, w.name])), n = ids.map(id => W[id] || cap(id));
    return n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0] || ''; };
  function seat(oid, wid) {
    const A = shopAct(), o = A && A.orders.find(x => x.id === +oid); if (!o || o.status !== 'active') return;
    const w = workers().find(x => x.id === wid); if (!w) return;
    if (w.ill) { toast('Rosa is ill in bed.'); return; }
    const from = seatOf(wid); if (from === o) return;
    if (S.a4 && wid === 'anouk' && !S.a4.wk.anouk) {
      if (S.hands < K().ANOUK_SEAT) { toast(`Anouk hasn't ${K().ANOUK_SEAT} hands left this week for the workroom table.`); return; }
      S.hands -= K().ANOUK_SEAT; S.a4.wk.anouk = true;
    }
    if (from) from.crew = from.crew.filter(x => x !== wid);
    (o.crew = o.crew || []).push(wid);
    Sfx.play('tap'); Native.tap();
    if (wid === 'anouk') craftTap(o, 0, o.work);   // her place at it: she plays what's left of its steps (each kind once ever)
    save(); render();
  }
  function unseat(oid, wid) {
    const A = shopAct(), o = A && A.orders.find(x => x.id === +oid); if (!o) return;
    o.crew = (o.crew || []).filter(x => x !== wid);
    if (S.a4 && wid === 'anouk' && S.a4.wk.anouk) { S.hands += K().ANOUK_SEAT; S.a4.wk.anouk = false; }
    Sfx.play('tap'); save(); render();
  }
  function placeMachine(oid) { const a = S.a4; if (!a || !a.machine) return; a.machineOn = a.machineOn === +oid ? null : +oid; Sfx.play('tap'); save(); render(); }
  // Saturday: each dress gets what the people at it sewed this week (and anything an event gave or took, on the soonest)
  function sewWeek(A) {
    let adj = A.adj || 0; A.adj = 0;
    for (const o of A.orders.filter(o => o.status === 'active').sort((x, y) => x.due - y.due)) {
      let r = crewRate(o);
      if (adj < 0 && r) { const k = Math.max(-r, adj); r += k; adj -= k; } else if (adj > 0 && r) { r += adj; adj = 0; }
      o.done = Math.min(o.work, o.done + r);
      if (o.done >= o.work) { o.status = 'ready'; o.crew = []; if (S.a4 && S.a4.machineOn === o.id) S.a4.machineOn = null; }
    }
  }
  // the workroom at a glance: who is at which dress, who is free
  function workroomStrip() {
    const ws = workers(), busy = ws.filter(w => seatOf(w.id)).length, able = ws.filter(w => !w.ill).length;
    return `<div class="kicker">The workroom · ${busy >= able ? 'everyone is busy' : `${able - busy} of ${ws.length} free`}</div>
      <div class="wr-strip">${ws.map(w => { const o = seatOf(w.id);
        return `<div class="wr-p${o ? ' busy' : ''}${w.ill ? ' ill' : ''}">${portrait(w.ill ? 'rosa-ill' : w.id, 'sm')}<b>${w.name}</b><small>${w.ill ? 'ill in bed' : o ? esc(A2.GARMENTS[o.garment].name.replace(/^an? /, '')) : 'free'}</small></div>`; }).join('')}</div>`;
  }
  // a dress on the tables: who's at it, how far along, and whether it will be ready in time
  function workCard(o, now) {
    const g = A2.GARMENTS[o.garment];
    if (o.status === 'ready') return `<li class="order slip ready"><div class="o-head"><div><b>${cap(g.name)}</b> for ${who(o.client)}<div class="o-what">Finished: delivered on Saturday</div></div></div><div class="bar"><b style="width:100%"></b></div></li>`;
    const crew = o.crew || [], wl = weeksLeft(o), want = o.due - now + 1, late = wl > want;
    const W = Object.fromEntries(workers().map(w => [w.id, w]));
    const status = crew.length ? `${names(crew)} · done ${inWeeks(wl)} · wanted ${inWeeks(want)}` : `Nobody is on it · wanted ${inWeeks(want)}`;
    const machineHere = S.a4 && S.a4.machine && S.a4.machineOn === o.id, machineFree = S.a4 && S.a4.machine && !machineHere;
    const chips = crew.map(id => `<button class="crew-chip" data-act="unseat" data-id="${o.id}" data-w="${id}" aria-label="Take ${(W[id] || {}).name || id} off it">${portrait(id, 'xs')}<span>${(W[id] || {}).name || cap(id)}</span><i aria-hidden="true">×</i></button>`).join('')
      + (machineHere ? `<button class="crew-chip" data-act="machine" data-id="${o.id}" aria-label="Take the machine off it">${icon('machine', 'task-ico')}<span>the machine</span><i aria-hidden="true">×</i></button>` : '');
    const free = freeWorkers();
    const adds = free.map(w => `<button class="add-chip" data-act="seat" data-id="${o.id}" data-w="${w.id}">${portrait(w.id, 'xs')}<span>${w.name}${S.a4 && w.id === 'anouk' ? ` (${K().ANOUK_SEAT} hands)` : ''}</span></button>`).join('')
      + (machineFree ? `<button class="add-chip" data-act="machine" data-id="${o.id}">${icon('machine', 'task-ico')}<span>the machine</span></button>` : '');
    return `<li class="order slip active">
      <div class="o-head"><div><b>${cap(g.name)}</b> for ${who(o.client)}<div class="o-what${late ? ' warn' : ''}">${status}${late && crew.length ? ': <b>it will be late</b>' : ''}</div></div></div>
      <div class="bar"><b style="width:${Math.round(100 * o.done / o.work)}%"></b></div>
      ${chips ? `<div class="o-crew">${chips}</div>` : ''}
      ${adds ? `<div class="o-add"><span>Put on it:</span>${adds}</div>` : ''}</li>`;
  }
  // what an order at the counter would take
  const offerMeta = (o, now, cloth) => { const g = A2.GARMENTS[o.garment], one = Math.max(1, Math.ceil(g.work / 12));
    return `one pair of hands: about ${one === 1 ? 'a week' : one + ' weeks'} · ${cloth} · wanted ${inWeeks(o.due - now + 1)}`; };
  // ------------------------------------------------ making it herself (craft.js): one or more steps play on each of Anouk's taps
  function craftTap(o, before, perTap) {
    if (!window.Craft || !Craft.on) return;
    const steps = A2.CRAFT[o.garment] || []; o.step = o.step || 0;
    const left = steps.length - o.step; if (left <= 0) return;
    const tapsLeft = Math.max(1, Math.ceil((o.work - before) / perTap)), n = Math.ceil(left / tapsLeft);
    const mine = steps.slice(o.step, o.step + n), from = o.step; o.step += n;
    const gar = A2.GARMENTS[o.garment], id = o.id, act4 = !!S.a4;
    const known = S.craftKnown || (S.craftKnown = {});
    const play = mine.filter(st => !(st in known)), nums = mine.map((st, i) => from + i + 1).filter((_, i) => !(mine[i] in known));
    save();
    (play.length ? Craft.play(play, { garment: cap(gar.name), garmentId: o.garment, client: who(o.client), cloth: A2.CRAFT_CLOTH[o.garment] || gar.cloth || 'cotton',
      machine: act4 && !!S.a4.machine, from, nums, total: steps.length, seed: id }) : Promise.resolve([])).then(played => {
      played.forEach((sc, i) => { if (sc != null) known[play[i]] = sc; });
      const scores = mine.map(st => known[st] ?? null);
      if (!play.length && mine.length) toast(`${cap(gar.name)}: ${mine.join(', ')}, done as she always does it.`);
      const ord = (act4 ? S.a4 : S.a2).orders.find(x => x.id === id); if (!ord) return;
      const got = scores.filter(x => x != null); ord.q = (ord.q || []).concat(got);
      const li = mine.indexOf('layout');
      if (li >= 0 && scores[li] != null && scores[li] >= A2.CRAFT_SAVE && gar.cloth) {
        if (act4) { const back = Math.round(ord.cloth * 0.4); S.francs += back; toast(`A tight layout: ${back} fr of cloth to spare.`); }
        else { S.a2.stock[gar.cloth]++; toast(`A tight layout saved a length of ${gar.cloth}.`); }
      }
      save(); render();
    });
  }
  // what a finished garment fetches, given how well she made it
  // after the ledger, if a wedding dress went out this week
  function weddingScene() {
    if (!S.wed) return; const W = A2.WEDDING, how = S.wed; S.wed = null;
    if (how === 'fine') S.a2.rep += W.rep;
    S.sheet = { kind: 'result', title: W.title, portrait: W.portrait, text: W.text + '\n\n' + W[how] };
  }
  function made(o) {
    if (o.garment === 'wedding') { const q = o.q && o.q.length ? o.q.reduce((a, b) => a + b, 0) / o.q.length : null; S.wed = q == null ? 'fair' : q >= 0.85 ? 'fine' : q < 0.35 ? 'poor' : 'fair'; }
    if (!o.q || !o.q.length) return { price: o.price, note: '', rep: 0 };
    const q = o.q.reduce((a, b) => a + b, 0) / o.q.length;
    return { price: Math.round(o.price * (1 + A2.CRAFT_BONUS * q)), note: q >= 0.85 ? A2.CRAFT_NOTE.fine : q < 0.35 ? A2.CRAFT_NOTE.poor : '', rep: q >= 0.85 ? 1 : q < 0.35 ? -1 : 0 };
  }
  function acceptOrder(id) {
    const o = order(id), g = A2.GARMENTS[o.garment];
    if (g.cloth && S.a2.stock[g.cloth] < 1) { toast(`No ${g.cloth} in the cellar. Buy a bolt first.`); return; }
    if (g.cloth) S.a2.stock[g.cloth]--;
    o.status = 'active'; o.crew = []; Sfx.play('tap'); Native.tap(); save(); render();
  }
  function declineOrder(id) { S.a2.orders = S.a2.orders.filter(o => o.id !== +id); save(); render(); }
  function workOrder(id) {
    const o = order(id), n = Math.min(A2.ASSIGN, o.work - o.done, S.hands);
    if (n <= 0) { toast('No hands left this week.'); return; }
    const before = o.done; o.done += n; S.hands -= n; craftTap(o, before, A2.ASSIGN);
    Sfx.play(o.done >= o.work ? 'coin' : 'tap'); Native.tap();
    if (o.done >= o.work) { o.status = 'ready'; toast(`${cap(A2.GARMENTS[o.garment].name)} for ${who(o.client)} is finished.`); }
    save(); render();
  }
  function buyBolt(kind) {
    const p = A2.BOLT[kind];
    if (S.francs < p) { toast('Not enough money.'); return; }
    S.francs -= p; S.a2.stock[kind] += A2.LENGTHS_PER_BOLT; Sfx.play('coin'); save(); render();
  }
  function sewLate() {
    if (!seatOf('anouk')) { toast('She has nothing on her own table to sew.'); return; }
    S.a2.late++;
    Sfx.play('night'); toast(S.a2.late > 1 ? 'Another night by the lamp. She will pay for it.' : 'She sews by the lamp until midnight.');
    save(); render();
  }
  function collect(client) {
    const a = S.a2; if (!a) return;
    for (const o of a.owed.filter(o => o.client === client)) S.francs += o.amount;
    a.owed = a.owed.filter(o => o.client !== client);
  }
  function coverRent(c) {
    const a = S.a4 || S.a3 || S.a2, rent = (S.a4 ? A4 : S.a3 ? A3 : A2).RENT.amount;
    if (c.sell) {
      for (const k in a.stock) { S.francs += Math.floor(a.stock[k] * A2.BOLT[k] / A2.LENGTHS_PER_BOLT / 2); a.stock[k] = 0; }
    }
    const target = rent + (S.a4 ? weekWages4() : weekWages()) + A2.LIVING;   // Rosa covers whatever is left, and the week too
    if (S.francs < target) { a.loan += target - S.francs; S.francs = target; }
  }
  function endWeek() {
    const a = S.a2, lines = [];
    if (!a.fedWeek || a.fedWeek !== a.week) { a.fedWeek = a.week; bodyTick(true); }
    if (a.sewn !== a.week) { a.sewn = a.week; sewWeek(a); }
    // the quarter day
    if (!a.rentPaid && weekHas(a.week, A2.RENT.date)) {
      if (S.francs < A2.RENT.amount) { if (!S.sheet) { S.sheet = { kind: 'event', id: 'a2_rent', after: 'endweek' }; Sfx.play('knock'); save(); render(); } return; }
      S.francs -= A2.RENT.amount; a.rentPaid = true; lines.push(['Rent to Monsieur Pruvost, the July quarter', -A2.RENT.amount]);
    }
    // deliveries
    for (const o of a.orders.filter(o => o.status === 'ready')) {
      const c = CLIENT[o.client], m = made(o), what = `${cap(A2.GARMENTS[o.garment].name)} for ${who(o.client)}${m.note}`;
      if (c.pays === 'cash') { S.francs += m.price; lines.push([what, m.price]); }
      else { a.owed.push({ client: o.client, amount: m.price, week: a.week + Math.max(1, c.delay - (has('rosa:full') ? 1 : 0)) }); lines.push([what + ', on account', 0]); }
      a.rep += 1 + m.rep; o.status = 'gone';
    }
    // late and cancelled
    for (const o of a.orders.filter(o => o.status === 'active' && a.week >= o.due)) {
      const c = CLIENT[o.client];
      if (a.week > o.due) { a.rep -= 2; o.status = 'gone'; lines.push([`${c.name} cancelled. Too late.`, null]); }
      else { a.rep -= 1; lines.push([`${c.name}'s order is late. She is not pleased.`, null]); }
    }
    a.orders = a.orders.filter(o => o.status === 'active');   // unanswered offers walk out of the door
    // money owed that arrives
    for (const o of a.owed.filter(o => o.week <= a.week)) { S.francs += o.amount; lines.push([`${CLIENT[o.client].name} settles her account`, o.amount]); }
    a.owed = a.owed.filter(o => o.week > a.week);
    // Saturday
    const w = weekWages(); if (w) { S.francs -= w; lines.push(['Wages, Saturday', -w]); }
    S.francs -= A2.LIVING; lines.push(['Bread, coal and lamp oil', -A2.LIVING]);
    // the body keeps its own accounts
    S.fatigue = a.late ? clamp(S.fatigue + a.late, 0, D.FATIGUE_MAX) : clamp(S.fatigue - 1, 0, D.FATIGUE_MAX);
    a.rep = Math.max(0, a.rep);
    a.summary = { week: a.week, lines };
    S.sheet = null; S.screen = 'ledger'; weddingScene();
    Sfx.play('night'); save(); render();
  }
  function nextWeek() {
    const a = S.a2;
    if (a.week >= a.last) { endAct2(); return; }
    a.week++; startWeek();
  }
  function endAct2() {
    const a = S.a2, E = A2.END.sums;
    const owed = a.owed.reduce((s, o) => s + o.amount, 0);
    const need = E.rent + E.coal + E.weeks * (weekWages() + A2.LIVING) + a.loan;
    a.end = { francs: S.francs, owed, need, safe: S.francs + owed >= need, choice: null };
    S.screen = 'a2end'; S.sheet = null; save(); render();
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const who = id => CLIENT[id].name.replace(/^(A|The) /, m => m.toLowerCase());   // "for the laundress", mid-sentence

  // ================================================================== ACT III: UPSTAIRS
  // S.a3: the week, the clients (stage, symbol), the terms learned, the street's talk, an event queue.
  const regulars = () => S.a3 ? Object.keys(S.a3.clients).filter(id => S.a3.clients[id].stage === 'regular') : [];
  const talkWord = () => { const t = S.a3.talk; return t < 3 ? 'quiet' : t < 6 ? 'curious' : t < 9 ? 'talking' : 'whispering'; };
  function startAct3() {
    const start = weekDate(S.a2.last); start.setDate(start.getDate() + 7);
    S.a3 = { start: ymd(start), week: 1, last: 1, clients: {}, rules: [], talk: 0, queue: [], visits: [], missed: [],
      summary: null, rentPaid: false, loan: 0, end: null };
    const end = mkDate(A3.END_DATE);
    while (weekDate(S.a3.last) < end) S.a3.last++;
    if (S.francs < A3.FLOOR) { const n = A3.FLOOR - S.francs; S.a3.loan += n; S.a3.stake = n; S.francs = A3.FLOOR; }
    S.fatigue = 0; S.sheet = null; S.screen = 'a3intro';
    save(); render();
  }
  function startWeek3() {
    const a = S.a3;
    S.handsMax = Math.max(4, A3.EVENINGS - 2 * S.fatigue);
    // each regular has her night; if Anouk can't give it, the night is cancelled
    a.visits = []; a.missed = [];
    for (const id of regulars()) (a.visits.length * A3.VISIT + A3.VISIT <= S.handsMax ? a.visits : a.missed).push(id);
    for (const id of regulars()) { const c = a.clients[id]; c.missRow = a.missed.includes(id) ? (c.missRow || 0) + 1 : 0; }
    S.hands = S.handsMax - a.visits.length * A3.VISIT;
    S.screen = 'evenings'; S.room = null;
    if (!nextQueued()) {
      const e = A3.EVENTS.find(e => !S.seen.includes(e.id) && needsMet(e.need));
      if (e) { S.seen.push(e.id); openEvent(e.id); }
    }
    save(); render();
  }
  function nextQueued() {
    if (S.sheet || !S.a3 || !S.a3.queue.length) return false;
    const id = S.a3.queue.shift(); if (!S.seen.includes(id)) S.seen.push(id);
    openEvent(id); return true;
  }
  // a regular left without her night too many weeks running drifts away (a night Anouk gives up to rest doesn't count)
  function lapse(lines) {
    for (const id of regulars()) { const c = S.a3.clients[id]; if ((c.missRow || 0) >= A3.LAPSE) { c.stage = 'gone'; c.missRow = 0; lines.push([A3.LAPSED(A3.CLIENTS[id].name), null]); } }
  }
  function endWeek3() {
    const a = S.a3, lines = [];
    if (a.fedWeek !== a.week) { a.fedWeek = a.week; bodyTick(true); }
    if (a.visits.length && a.nightDone !== a.week) {
      a.nightDone = a.week;
      const cid = a.visits[(a.week + a.visits.length) % a.visits.length];
      S.sheet = { kind: 'event', id: 'night:' + cid, after: 'endweek3' }; Sfx.play('knock'); save(); render(); return;
    }
    if (!a.rentPaid && weekHas(a.week, A3.RENT.date)) {
      if (S.francs < A3.RENT.amount) { if (!S.sheet) { S.sheet = { kind: 'event', id: 'a3_rent', after: 'endweek3' }; Sfx.play('knock'); save(); render(); } return; }
      S.francs -= A3.RENT.amount; a.rentPaid = true; lines.push(['Rent to Monsieur Pruvost, the October quarter', -A3.RENT.amount]);
    }
    for (const id of a.visits) { const c = A3.CLIENTS[id]; S.francs += c.fee; a.talk += c.talk; lines.push([`${c.night}: ${a.clients[id].symbol || ''} ${c.name}`, c.fee]); }
    for (const id of a.missed) lines.push([`${A3.CLIENTS[id].night}: cancelled. Anouk had nothing left to give.`, null]);
    lapse(lines);
    a.talk = Math.max(0, a.talk - (isDone(TASK.gate) ? A3.TALK.gate : 0) - (has('stairlamp') ? A3.TALK.lamp : 0));
    const month = weekDate(a.week).getMonth(), factor = A3.SHOP.season[month] ?? 1;
    const tables = S.hires.reduce((s, id) => s + (A2.GIRL_HANDS[id] || 0), 0) + (has('rosa:full') ? A2.HANDS.rosaFull : 0);
    const shop = Math.round((A3.SHOP.base + A3.SHOP.perRep * S.a2.rep + A3.SHOP.perHand * tables) * factor);
    S.francs += shop; lines.push([`The shop's week, by daylight`, shop]);
    if (a.slept === a.week) lines.push([`An early night: the shop opened late`, -A3.EARLY.francs]);   // already taken from the tin when she chose it
    const w = weekWages(); if (w) { S.francs -= w; lines.push(['Wages, Saturday', -w]); }
    S.francs -= A2.LIVING; lines.push(['Bread, coal and lamp oil', -A2.LIVING]);
    if (a.slept === a.week) S.fatigue = clamp(S.fatigue - 2, 0, D.FATIGUE_MAX);
    else if (S.hands <= 0) S.fatigue = clamp(S.fatigue + 1, 0, D.FATIGUE_MAX); else if (S.hands >= 2) S.fatigue = clamp(S.fatigue - 1, 0, D.FATIGUE_MAX);
    a.summary = { week: a.week, lines };
    S.sheet = null; S.screen = 'ledger'; Sfx.play('night'); save(); render();
  }
  function nextWeek3() { const a = S.a3; if (a.week >= a.last) { endAct3(); return; } a.week++; startWeek3(); }
  function endAct3() {
    const n = regulars().length, tier = [...A3.END.tiers].reverse().find(t => n >= t.min);
    S.a3.end = { regulars: n, text: tier.text };
    S.screen = 'a3end'; S.sheet = null; save(); render();
  }
  // the violet book's pages: the terms, then the marks
  function bookPages() {
    const a = S.a3; if (!a) return '';
    const terms = a.rules.map(r => `<li class="term">${esc(A3.RULES[r])}</li>`).join('');
    const marks = Object.entries(a.clients).map(([id, c]) => {
      const C = A3.CLIENTS[id];
      const st = c.stage === 'regular' ? `${C.night}s` : c.stage === 'gone' ? 'did not return' : 'a letter';
      return `<li class="mark ${c.stage}"><span class="sym">${c.symbol || '·'}</span><span>${C.name}</span><small>${st}</small></li>`;
    }).join('');
    return `</ul>${terms ? `<div class="kicker" style="margin-top:18px">The terms</div><ul class="terms">${terms}</ul>` : ''}
      ${marks ? `<div class="kicker" style="margin-top:18px">The marks</div><ul class="marks">${marks}</ul>` : ''}<ul class="tasks">`;
  }
  function eveningsScreen() {
    const a = S.a3, ready = has('ready');
    const pct = S.handsMax ? Math.round(100 * S.hands / S.handsMax) : 0;
    const nights = [...a.visits.map(id => `<li><span class="sym">${a.clients[id].symbol}</span> <b>${A3.CLIENTS[id].night}</b> · ${A3.CLIENTS[id].name}</li>`),
      ...a.missed.map(id => `<li class="missed"><b>${A3.CLIENTS[id].night}</b> · ${A3.CLIENTS[id].name}: cancelled, too tired</li>`)].join('');
    return `<header class="hud">
        <div class="hud-row"><div><div class="date">${fmtWeek(a.week)}</div><div class="sub">Evenings · the street is ${talkWord()}</div></div>
        <div class="purse${S.francs < 0 ? ' neg' : ''}" aria-label="${S.francs} francs">${icon('coin', 'coin')}${S.francs}<small>fr</small></div></div>
        <div class="hud-row"><div class="handbar" aria-label="${S.hands} of ${S.handsMax} evening hands left"><b style="width:${pct}%"></b><span>${S.hands} / ${S.handsMax} evening hands</span></div>
        ${S.fatigue >= 2 ? `<span class="tired">${S.fatigue >= 3 ? 'Exhausted' : 'Tired'}</span>` : ''}${S.hunger >= 2 ? `<button class="tired hungry" data-act="eat" aria-label="Hungry: tap to eat">Hungry</button>` : ''}
        <span class="hud-tools"><button class="icon-btn aa" data-act="textsize" aria-label="Text size">Aa</button><button class="icon-btn" data-act="mute" aria-label="${Sfx.on ? (window.Music && Music.on ? 'Turn music off' : 'Turn all sound off') : 'Turn sound and music on'}">${icon(Sfx.on ? 'bell' : 'bell-off')}</button></span></div>
      </header>
      <section class="house">
        <h2 class="sign">Upstairs</h2>
        ${nights ? `<div class="kicker">This week's nights</div><ul class="nights slip">${nights}</ul>` : ''}
        <div class="building">${roomCard(ROOM.v_room)}${roomCard(ROOM.v_book)}</div>
        <p class="facts" style="margin-top:10px">${ready ? 'The rooms are ready. The stair is open.' : 'The rooms are not ready for anyone to climb the stair yet.'}</p>
        <div class="actions">
          ${a.slept === a.week ? `<p class="facts">The lamp is out early this week. She sleeps, and the shop opens late.</p>` : `<button class="btn ghost" data-act="sew">Sew for the shop by lamplight: ${A3.SEW.hands} hands, +${A3.SEW.francs} fr</button>
          ${a.coffee !== a.week ? `<button class="btn ghost" data-act="coffee3">A pot of strong coffee before the stair: +${A3.COFFEE.hands} evening hands, ${isDone(TASK.coffee) ? A3.COFFEE.stove : A3.COFFEE.francs} fr</button>` : ''}
          ${S.fatigue >= 1 ? `<button class="btn ghost" data-act="sleep3">Put the lamp out early: she wakes rested, but the shop opens late. −${A3.EARLY.francs} fr</button>` : ''}`}
          <button class="btn primary" data-act="endweek3">End the week</button>
        </div>
      </section>`;
  }

  // ================================================================== ACT IV: THE BETTER MACHINE
  // S.a4: chapter (season), cw (week in season), n (weeks played), date (this Monday), orders,
  // the machine, the partnership, loans, and this week's bookkeeping (wk).
  // Act V runs on the same engine: S.a4 carries on with act: 5, and K() gives that act's numbers.
  const K = () => (S.a4 && S.a4.act === 5 ? A5 : A4);
  const ch4 = () => K().CHAPTERS[S.a4.chapter];
  const monday4 = () => mkDate(S.a4.date);
  const fmt4 = () => 'Week of ' + monday4().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  function inWeek4(arr) { const m = monday4(), t = mkDate(arr), e = new Date(m); e.setDate(e.getDate() + 7); return t >= m && t < e; }
  const mult4 = () => S.a4.machine ? K().MACHINE.mult : 1;
  const weekWages4 = () => wages() + (S.a4 && S.a4.partner ? 0 : A2.ROSA_WAGE);
  const workroomHands = () => (S.a4 && S.a4.rosaSick ? 0 : K().WORKROOM_ROSA) + S.hires.reduce((s, id) => s + (A2.GIRL_HANDS[id] || 0), 0) + (has('margot:piece') ? A5.MARGOT_PIECE.hands : 0);
  function startAct4() {
    S.a4 = { chapter: 0, cw: 1, n: 1, date: K().CHAPTERS[0].start.slice(), orders: [], nextId: 1, used: [],
      machine: null, instLeft: 0, partner: false, loan: 0, rentPaid: [false, false, false], wk: null,
      visits: [], missed: [], summary: null, gap: null, end: null, eat: false, eats: 0 };
    S.fatigue = 0; S.sheet = null; S.room = null; S.screen = 'a4intro';
    save(); render();
  }
  function startWeek4() {
    const a = S.a4;
    a.wk = { night: false, rent: false, inst: false, events: 0, extra: 0, lines: [] };
    const eat = a.eat; a.eat = false;
    let h = K().HANDS + (a.partner && !a.rosaSick ? K().PARTNER_HANDS : 0) - 2 * S.fatigue;
    if (eat) { h = Math.floor(h / 2); S.fatigue = 1; S.hunger = 0; }
    S.handsMax = S.hands = Math.max(4, h);
    // each regular has her night, as long as there are hands for it
    a.visits = []; a.missed = [];
    for (const id of regulars()) {
      const c = S.a3.clients[id];
      if (eat || S.hands < K().VISIT) { a.missed.push(id); c.missRow = (c.missRow || 0) + 1; }
      else { a.visits.push(id); S.hands -= K().VISIT; c.missRow = 0; }
    }
    a.wk.anouk = false;
    const mine = seatOf('anouk');
    if (mine) { if (S.hands >= K().ANOUK_SEAT) { S.hands -= K().ANOUK_SEAT; a.wk.anouk = true; } else mine.crew = mine.crew.filter(x => x !== 'anouk'); }
    makeOffers4();
    S.screen = 'week4'; S.room = null; S.sheet = null;
    if (eat) { S.sheet = { kind: 'event', id: a.eats ? 'a4_eat2' : 'a4_eat' }; a.eats++; Sfx.play('knock'); }
    else openNext4();
    save(); render();
  }
  // up to two of the act's events a week, and anything they queue
  function openNext4() {
    if (S.sheet || S.screen !== 'week4') return;
    if (nextQueued()) return;
    const a = S.a4; if (a.wk.events >= 2) return;
    const e = K().EVENTS.find(e => !S.seen.includes(e.id) && needsMet(e.need));
    if (e) { a.wk.events++; S.seen.push(e.id); openEvent(e.id); }
  }
  function makeOffers4() {
    const a = S.a4, rep = S.a2.rep;
    let n = 1 + Math.floor(rep / 12) + (Math.random() < 0.5 ? 1 : 0) + (has('ministers') ? 1 : 0);
    if (a.chapter === 1 && a.cw >= 5) n -= 1;   // July: Paris begins to leave
    if (K().DEMAND) n = K().DEMAND[a.cw - 1] + (Math.random() < 0.3 ? 1 : 0);   // winter: the counter goes quiet
    n = clamp(n, K().DEMAND ? 0 : 1, 4);
    const onTable = new Set(a.orders.map(o => o.client));   // one order per customer on the screen at a time
    const pool = A2.CLIENTS.filter(c => (c.minRep || 0) <= rep && !(c.once && a.used.includes(c.id)) && !onTable.has(c.id));
    const mourning = has('mourning') && a.chapter === 1;
    for (let i = 0; i < n && pool.length; i++) {
      const c = pick(pool); let gid = pick(c.wants);
      pool.splice(pool.indexOf(c), 1);
      if (mourning && Math.random() < 0.5) gid = 'mourning';
      const g = A2.GARMENTS[gid];
      if (c.once) a.used.push(c.id);
      a.orders.push({ id: a.nextId++, client: c.id, garment: gid, work: g.work, done: 0, price: Math.round(g.price * (K().PRICE || 1)),
        cloth: g.cloth ? K().CLOTH[g.cloth] : 0, due: a.n + dueWeeks(g) - 1, status: 'offer', crew: [] });
    }
  }
  const order4 = id => S.a4.orders.find(o => o.id === +id);
  function acceptOrder4(id) {
    const o = order4(id);
    if (S.francs < o.cloth) { toast(`Rosa needs ${o.cloth} fr for the cloth, and the tin doesn't have it.`); return; }
    S.francs -= o.cloth; o.status = 'active'; o.crew = []; Sfx.play('tap'); Native.tap(); save(); render();
  }
  function declineOrder4(id) { S.a4.orders = S.a4.orders.filter(o => o.id !== +id); save(); render(); }
  function workOrder4(id) {
    const o = order4(id), n = Math.min(K().ASSIGN, S.hands, Math.ceil((o.work - o.done) / mult4()));
    if (n <= 0) { toast('No hands left this week.'); return; }
    const before = o.done; o.done = Math.min(o.work, o.done + n * mult4()); S.hands -= n; craftTap(o, before, K().ASSIGN * mult4());
    Sfx.play(o.done >= o.work ? 'coin' : 'tap'); Native.tap();
    if (o.done >= o.work) { o.status = 'ready'; toast(`${cap(A2.GARMENTS[o.garment].name)} for ${who(o.client)} is finished.`); }
    save(); render();
  }
  function nightOff4(id) {
    const a = S.a4; if (!a.visits.includes(id)) return;
    a.visits = a.visits.filter(v => v !== id); a.missed.push(id); S.hands += K().VISIT;
    Sfx.play('tap'); toast(`${A3.CLIENTS[id].name}'s night is cancelled this week. She'll understand.`); save(); render();
  }
  function endWeek4() {
    const a = S.a4, wk = a.wk, lines = wk.lines, C = ch4();
    // one regular's evening, played
    if (a.visits.length && !wk.night) {
      wk.night = true;
      const cid = a.visits[(a.n + a.visits.length) % a.visits.length];
      S.sheet = { kind: 'event', id: 'night:' + cid, after: 'endweek4' }; Sfx.play('knock'); save(); render(); return;
    }
    if (!wk.rent && !a.rentPaid[a.chapter] && inWeek4(C.rent)) {
      if (S.francs < K().RENT.amount) { if (!S.sheet) { S.sheet = { kind: 'event', id: 'a4_rent', after: 'endweek4' }; Sfx.play('knock'); save(); render(); } return; }
      S.francs -= K().RENT.amount; a.rentPaid[a.chapter] = true; wk.rent = true; lines.push([`Rent to Monsieur Pruvost, the ${C.quarter} quarter`, -K().RENT.amount]);
    }
    if (!wk.inst && a.machine === 'credit' && a.instLeft > 0) {
      if (S.francs < K().MACHINE.inst) { if (!S.sheet) { S.sheet = { kind: 'event', id: 'a4_inst', after: 'endweek4' }; Sfx.play('knock'); save(); render(); } return; }
      S.francs -= K().MACHINE.inst; a.instLeft--; wk.inst = true; lines.push([`The machine, instalment ${K().MACHINE.weeks - a.instLeft} of ${K().MACHINE.weeks}`, -K().MACHINE.inst]);
    }
    // the workroom sews: each dress gets what the people at it put in
    if (!wk.sewn) { wk.sewn = true; sewWeek(a); }
    let takings = 0;
    for (const o of a.orders.filter(o => o.status === 'ready')) {
      const m = made(o); S.francs += m.price; takings += m.price; S.a2.rep += 1 + m.rep; o.status = 'gone';
      lines.push([`${cap(A2.GARMENTS[o.garment].name)} for ${who(o.client)}${m.note}`, m.price]);
    }
    if (a.partner && takings) { const sh = Math.round(takings * K().PARTNER_SHARE); S.francs -= sh; lines.push([`Rosa's fifth, as partner`, -sh]); }
    for (const o of a.orders.filter(o => o.status === 'active' && a.n >= o.due)) {
      const c = CLIENT[o.client];
      if (a.n > o.due) { S.a2.rep -= 2; o.status = 'gone'; lines.push([`${c.name} cancelled. Too late.`, null]); }
      else { S.a2.rep -= 1; lines.push([`${c.name}'s order is late. She is not pleased.`, null]); }
    }
    a.orders = a.orders.filter(o => o.status === 'active');   // unanswered offers walk out of the door
    // upstairs
    for (const id of a.visits) {
      const c = A3.CLIENTS[id], free = id === 'margot' && has('margot:free'), fee = free ? 0 : c.fee;
      S.francs += fee; S.a3.talk += c.talk + (has('watched') ? 1 : 0); lines.push([`${c.night}: ${S.a3.clients[id].symbol || ''} ${c.name}${free ? ', free until spring' : ''}`, fee]);
    }
    if (wk.extra) { const X = K().EXTRA, f = wk.extra * X.fee; S.francs += f; S.a3.talk += wk.extra * X.talk; lines.push([wk.extra > 1 ? `Two more evenings upstairs` : `Another evening upstairs`, f]); }
    for (const id of a.missed) lines.push([`${A3.CLIENTS[id].night}: ${A3.CLIENTS[id].name}, cancelled`, null]);
    lapse(lines);
    S.a3.talk = Math.max(0, S.a3.talk - (isDone(TASK.gate) ? A3.TALK.gate : 0) - (has('stairlamp') ? A3.TALK.lamp : 0));
    // Saturday
    const w = weekWages4(); if (w) { S.francs -= w; lines.push(['Wages, Saturday', -w]); }
    S.francs -= A2.LIVING; lines.push(['Bread, coal and lamp oil', -A2.LIVING]);
    if (K().COAL) { const coal = a.coalFree > 0 ? 0 : K().COAL[a.cw - 1]; if (a.coalFree > 0) a.coalFree--; S.francs -= coal; lines.push([coal ? 'Coal for the stove' : 'Coal: the sacks nobody ordered', -coal]); }
    if (has('margot:piece')) { S.francs -= A5.MARGOT_PIECE.wage; lines.push(["Margot's piecework, the hems", -A5.MARGOT_PIECE.wage]); }
    if (a.rosaSick) { a.rosaSick--; lines.push([a.rosaSick ? 'Rosa, still in bed' : 'Rosa, up and arguing again', null]); }
    const up = K().UPKEEP + (a.machine ? K().MACHINE_UPKEEP : 0); S.francs -= up; lines.push([a.machine ? 'The workroom and the machine: gas, thread, oil' : 'The workroom: gas, coal, thread', -up]);
    // the body keeps its own accounts
    bodyTick(true);
    if (S.hands < 3) S.fatigue = clamp(S.fatigue + 1, 0, D.FATIGUE_MAX); else if (S.hands >= 6) S.fatigue = clamp(S.fatigue - 1, 0, D.FATIGUE_MAX);
    if (S.fatigue >= D.FATIGUE_MAX) a.eat = true;
    S.a2.rep = clamp(S.a2.rep, 0, K().REP_CAP);
    a.summary = { label: fmt4(), lines, last: a.cw >= C.weeks };
    S.sheet = null; S.screen = 'ledger'; weddingScene(); Sfx.play('night'); save(); render();
  }
  function nextWeek4() {
    const a = S.a4;
    if (a.cw >= ch4().weeks) { if (a.chapter >= K().CHAPTERS.length - 1) endAct4(); else startGap4(); return; }
    a.cw++; a.n++; const d = monday4(); d.setDate(d.getDate() + 7); a.date = ymd(d);
    startWeek4();
  }
  // the months between seasons, told as one page of Rosa's daybook
  function startGap4() {
    const a = S.a4, G = K().GAPS[a.chapter], lines = [];
    let takings = 0;
    for (const o of a.orders.filter(o => o.status === 'active')) { S.francs += o.price; takings += o.price; lines.push([`${cap(A2.GARMENTS[o.garment].name)} for ${who(o.client)}`, o.price]); }
    a.orders = [];
    const shop = Math.round(workroomHands() * (S.a4.machine ? 1.5 : 1) * K().GAP_RATE * G.season * G.weeks);
    takings += shop; S.francs += shop; lines.push([`The shop, ${G.weeks} weeks`, shop]);
    if (a.partner) { const sh = Math.round(takings * K().PARTNER_SHARE); S.francs -= sh; lines.push([`Rosa's fifth, as partner`, -sh]); }
    const regs = regulars();
    if (regs.length) { const fees = Math.round(regs.reduce((s, id) => s + A3.CLIENTS[id].fee, 0) * G.weeks * K().GAP_NIGHTS); S.francs += fees; lines.push([`The violet book, ${G.weeks} weeks`, fees]); }
    if (a.machine === 'credit' && a.instLeft > 0) { const k = Math.min(a.instLeft, G.weeks); a.instLeft -= k; S.francs -= k * K().MACHINE.inst; lines.push([`The machine, ${k} instalments`, -k * K().MACHINE.inst]); }
    const w = (weekWages4() + A2.LIVING + K().UPKEEP + (a.machine ? K().MACHINE_UPKEEP : 0)) * G.weeks; S.francs -= w; lines.push([`Wages, the workroom, bread and coal, ${G.weeks} weeks`, -w]);
    S.fatigue = 1; S.a3.talk = Math.max(0, S.a3.talk - 3);
    a.gap = { title: G.title, text: G.text, lines };
    S.sheet = null; S.screen = 'a4gap'; save(); render();
  }
  function nextChapter4() {
    const a = S.a4; a.chapter++; a.cw = 1; a.n++; a.date = K().CHAPTERS[a.chapter].start.slice(); a.gap = null;
    startWeek4();
  }
  function endAct4() {
    const a = S.a4, owing = a.loan + (a.machine === 'credit' ? a.instLeft * K().MACHINE.inst : 0), net = S.francs - owing;
    let tier = [...K().END.tiers].reverse().find(t => net >= t.min);
    const T = K().END.tiers;
    if (a.act === 5 && tier === T[T.length - 1] && S.francs - owing < (a.startFr || 0) + K().END.gain) tier = T[T.length - 2];
    a.end = { net, owing, text: tier.text, regulars: regulars().length };
    S.screen = a.act === 5 ? 'a5end' : 'a4end'; S.sheet = null; save(); render();
  }
  function startAct5() {
    const a = S.a4;
    Object.assign(a, { act: 5, chapter: 0, cw: 1, n: a.n + 1, date: A5.CHAPTERS[0].start.slice(), rentPaid: [false],
      end: null, summary: null, gap: null, eat: false, rosaSick: 0, coalFree: 0, startFr: S.francs });
    a.orders = a.orders.filter(o => o.status === 'active'); a.orders.forEach(o => { o.due = Math.max(o.due, a.n + 1); });
    S.fatigue = Math.min(S.fatigue, 1); S.sheet = null; S.room = null; S.screen = 'a4intro';
    save(); render();
  }
  // the first week of January: who stays through the winter (Bernadette always does: she's at the irons in 1899)
  function layoffEvent(e) {
    const L = A5.LAYOFF, choices = [{ label: L.keep.label, give: ['keepall'], text: L.keep.text }];
    for (const id of S.hires.filter(id => id !== 'bernadette' && L[id])) {
      const g = D.GIRLS[id];
      choices.push({ label: `Let ${g.name.split(' ')[0]} go until spring (−${g.wage} fr a week in wages)`, give: ['fire:' + id], text: L[id] });
    }
    return { ...e, choices };
  }
  function pawnEvent(e) {
    const P = A5.PAWN, a = S.a4, choices = [];
    if (!has('pawn:ring')) choices.push({ label: `Pawn her mother's ring (+${P.ring} fr)`, give: ['pawn:ring'],
      text: `A thin gold band, worn smooth, the only thing of her mother's she has. The clerk weighs it, and writes a ticket, and doesn't look up.

Forty francs. Anouk puts the ticket in the drawer that locks.` });
    if (a.machine && !(a.machine === 'credit' && a.instLeft > 0)) choices.push({ label: `Pawn the machine (+${P.machine} fr; ${P.redeem} to redeem by spring)`, give: ['pawn:machine'],
      text: `Two men and a cart, and the machine goes up the cellar stair in pieces, as it came down. The girls watch from the workroom door.

"It's only till spring," says Anouk. Nobody answers.` });
    choices.push({ label: `Not today`, text: `She walks past the queue, and doesn't stop, and goes home to do the sums again.` });
    return { ...e, choices };
  }
  function machineEvent(e) {
    const M = K().MACHINE, choices = [];
    if (S.francs >= M.cash) choices.push({ label: `Pay for it outright: ${M.cash} fr`, give: ['machine:cash'],
      text: `She counts it out on the counter in gold and notes, and the agent counts it again, and on Thursday two men carry it down the cellar stair.

The girls stand round it as if it were an altar. Pauline is the first to try the treadle. The needle goes up and down so fast it disappears.

<em>It's hers. Nobody can take it back.</em>` });
    choices.push({ label: `On instalments: ${M.inst} fr a week for ${M.weeks} weeks`, give: ['machine:credit'],
      text: `She signs. The agent's pen is very smooth. ${M.inst} francs every Saturday, and the machine belongs to the company until the last one is paid.

On Thursday two men carry it down the cellar stair. The girls stand round it as if it were an altar. Anouk stands at the back, with her arms folded, and thinks about the word <em>belongs</em>.` });
    choices.push({ label: `Not yet`, text: `"I'll call again in the summer," says the agent, and tips his hat, as if it were a promise.` });
    return { ...e, choices };
  }
  function week4Screen() {
    const a = S.a4, C = ch4();
    const offers = a.orders.filter(o => o.status === 'offer'), active = a.orders.filter(o => o.status !== 'offer');
    const rentTxt = a.rentPaid[a.chapter] ? `${C.quarter} rent paid` : inWeek4(C.rent) ? `<b class="warn">rent due this week</b>` : `${C.quarter} rent to come`;
    const card = o => {
      const c = CLIENT[o.client], g = A2.GARMENTS[o.garment], left = o.due - a.n;
      const dueTxt = left <= 0 ? '<b class="warn">wanted by Saturday</b>' : left === 1 ? 'wanted next week' : `wanted in ${left} weeks`;
      if (o.status === 'offer') return `<li class="order slip offer">
        <div class="o-head">${portrait(c.id, 'sm')}<div><b>${c.name}</b><div class="o-what">${cap(g.name)} · ${o.price} fr</div></div></div>
        <p class="o-line">${c.line}</p>
        <div class="o-meta">${offerMeta(o, a.n, o.cloth ? `cloth ${o.cloth} fr` : (CLIENT[o.client].he ? 'his' : 'her') + ' own cloth')}</div>
        <div class="o-btns"><button class="btn primary sm" data-act="accept4" data-id="${o.id}">Take the order</button><button class="btn ghost sm" data-act="decline4" data-id="${o.id}">Turn it away</button></div></li>`;
      return workCard(o, a.n);
    };
    const machineTxt = !a.machine ? `No machine. Everything is sewn by hand.` : a.machine === 'cash' ? `The machine is hers, paid for.` : `The machine: ${a.instLeft} instalments of ${K().MACHINE.inst} fr left.`;
    const nights = [...a.visits.map(id => `<li><span class="sym">${S.a3.clients[id].symbol || '·'}</span> <b>${A3.CLIENTS[id].night}</b> · ${A3.CLIENTS[id].name}
        <button class="btn ghost sm night-off" data-act="nightoff4" data-id="${id}">Cancel</button></li>`),
      ...a.missed.map(id => `<li class="missed"><b>${A3.CLIENTS[id].night}</b> · ${A3.CLIENTS[id].name}: cancelled</li>`)].join('');
    const pips = `<div class="handbar" aria-label="${S.hands} of ${S.handsMax} hands left this week"><b style="width:${S.handsMax ? Math.round(100 * S.hands / S.handsMax) : 0}%"></b><span>${S.hands} / ${S.handsMax} hands</span></div>`;
    return `<header class="hud">
        <div class="hud-row"><div><div class="date">${fmt4()}</div><div class="sub">${C.title} · ${rentTxt} · reputation ${S.a2.rep}</div></div>
        <div class="purse${S.francs < 0 ? ' neg' : ''}" aria-label="${S.francs} francs">${icon('coin', 'coin')}${S.francs}<small>fr</small></div></div>
        <div class="hud-row">${pips}${S.fatigue >= 2 ? `<span class="tired">${S.fatigue >= 3 ? 'Exhausted' : 'Tired'}</span>` : ''}${S.hunger >= 2 ? `<button class="tired hungry" data-act="eat" aria-label="Hungry: tap to eat">Hungry</button>` : ''}
        <span class="hud-tools"><button class="icon-btn aa" data-act="textsize" aria-label="Text size">Aa</button><button class="icon-btn" data-act="mute" aria-label="${Sfx.on ? (window.Music && Music.on ? 'Turn music off' : 'Turn all sound off') : 'Turn sound and music on'}">${icon(Sfx.on ? 'bell' : 'bell-off')}</button></span></div>
      </header>
      <section class="house shop">
        <h2 class="sign">Downstairs</h2>
        <div class="kicker">At the counter</div>
        ${offers.length ? `<ul class="orders">${offers.map(card).join('')}</ul>` : `<p class="facts">Nobody waiting. The bell is quiet.</p>`}
        ${workroomStrip()}
        ${active.length ? `<ul class="orders">${active.map(card).join('')}</ul>` : `<p class="facts">Nothing on the tables.</p>`}
        <p class="facts">${icon(a.machine ? 'machine' : 'needle', 'task-ico')} ${machineTxt}${a.partner ? ' Rosa is a partner.' : ''}${a.rosaSick ? ' <b class="warn">Rosa is ill in bed.</b>' : ''}${has('margot:piece') ? ' Margot sews hems at home.' : ''}${K().COAL ? ` ${icon('coal', 'task-ico')} Coal this week: ${a.coalFree > 0 ? 'none to buy' : K().COAL[a.cw - 1] + ' fr'}.` : ''}</p>
        <h2 class="sign">Upstairs</h2>
        ${nights ? `<div class="kicker">This week's nights</div><ul class="nights slip">${nights}</ul>` : `<p class="facts">No nights this week.</p>`}
        ${K().EXTRA ? `<p class="facts">${a.wk.extra ? `${a.wk.extra === 1 ? 'One more evening' : 'Two more evenings'} this week, +${a.wk.extra * K().EXTRA.fee} fr. ` : ''}${a.wk.extra < K().EXTRA.max ? `<button class="btn ghost sm extra" data-act="extra4">Open another evening: ${K().EXTRA.hands} hands, +${K().EXTRA.fee} fr</button>` : ''}</p>` : ''}
        <div class="building">${roomCard(ROOM.v_room)}${roomCard(ROOM.v_book)}</div>
        <p class="facts">The street is ${talkWord()}.${S.fatigue >= 3 ? ' <b class="warn">Anouk is close to the end of herself.</b>' : ''} Hands she doesn't spend, she rests.</p>
        <div class="actions"><button class="btn primary" data-act="endweek4">End the week</button></div>
      </section>`;
  }

  // ------------------------------------------------------------------ rendering helpers
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stripTags = s => String(s).replace(/<[^>]+>/g, '');
  const paras = t => String(t).split(/\n\s*\n/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
  // ---- art: an image is used once it has loaded; until then the colour-and-glyph fallback shows
  const ICONS = new Set(['hand', 'bell', 'bell-off', 'bed', 'needle', 'brick', 'scissors', 'bobbin', 'coin', 'violet', 'candle', 'cuffs', 'machine', 'paper', 'pins', 'ribbon', 'silk', 'coal', 'snow', 'stove', 'tag']);
  const icon = (name, cls = '') => `<img class="ico ${cls}" src="art/icons/${name}.png" alt="" draggable="false">`;
  const glyphHtml = g => ICONS.has(g) ? icon(g, 'glyph-ico') : g;
  const artSeen = {};
  const SCENE_STANDIN = { winter: 'street', thaw: 'opening', 'shop-1899': 'opening', violets: 'violetbook', ledger: 'partners', seine: 'street', stove: 'eat', 'cold-workroom': 'machine' };
  const sceneUrl = id => { const u = `art/scenes/${id}.jpg`; return hasArt(u) || !SCENE_STANDIN[id] ? u : `art/scenes/${SCENE_STANDIN[id]}.jpg`; };
  function hasArt(url) {
    if (url in artSeen) return artSeen[url] === true;
    artSeen[url] = 'loading';
    const img = new Image();
    img.onload = () => { artSeen[url] = true; render(); };
    img.onerror = () => { artSeen[url] = false; };
    img.src = url; return false;
  }
  // a room drawn dirty, with its clean version fading in as the work gets done
  function roomArt(r, cls, p) {
    const dirty = `art/rooms/${r.id}-dirty.jpg`, clean = `art/rooms/${r.id}-clean.jpg`;
    const art = hasArt(dirty) && hasArt(clean);
    return `<div class="${cls}${art ? ' has-art' : ''}" style="background-image:url(${dirty})">${art
      ? `<div class="clean-layer" style="background-image:url(${clean});opacity:${p.toFixed(2)}"></div>`
      : `<span class="glyph">${glyphHtml(r.glyph)}</span><div class="grime" style="opacity:${(0.85 * (1 - p)).toFixed(2)}"></div>`}</div>`;
  }
  const PORTRAIT_STANDIN = { 'rosa-ill': 'rosa' };   // until the art arrives
  const portrait = (id, cls = '') => { let url = `art/portraits/${id}.jpg`; if (!hasArt(url) && PORTRAIT_STANDIN[id]) { id = PORTRAIT_STANDIN[id]; url = `art/portraits/${id}.jpg`; }
    return `<div class="portrait ${cls}" style="background-image:url(${url})" aria-hidden="true">${hasArt(url) ? '' : `<span>${esc((id[0] || '?').toUpperCase())}</span>`}</div>`; };
  function hud() {
    const pips = Array.from({ length: S.handsMax }, (_, i) => `<i class="${i < S.hands ? 'on' : ''}"></i>`).join('');
    const left = D.OPEN_BY - S.day;
    return `<header class="hud">
      <div class="hud-row">
        <div><div class="date">${fmtDate(S.day)}</div><div class="sub">${left > 1 ? `Opening in ${left} days` : 'Opening tomorrow'}</div></div>
        <div class="purse${S.francs < 0 ? " neg" : ""}" aria-label="${S.francs} francs">${icon('coin', 'coin')}${S.francs}<small>fr</small></div>
      </div>
      <div class="hud-row">
        <div class="hands" aria-label="${S.hands} of ${S.handsMax} hands left today"><span class="lbl">${icon('hand')}Hands</span>${pips}</div>
        ${S.fatigue >= 2 ? `<span class="tired">${S.fatigue >= 3 ? 'Exhausted' : 'Tired'}</span>` : ''}${S.hunger >= 2 ? `<button class="tired hungry" data-act="eat" aria-label="Hungry: tap to eat">Hungry</button>` : ''}
        <span class="hud-tools"><button class="icon-btn aa" data-act="textsize" aria-label="Text size">Aa</button><button class="icon-btn" data-act="mute" aria-label="${Sfx.on ? (window.Music && Music.on ? 'Turn music off' : 'Turn all sound off') : 'Turn sound and music on'}">${icon(Sfx.on ? 'bell' : 'bell-off')}</button></span>
      </div>
    </header>`;
  }
  function roomCard(r) {
    const p = roomProgress(r.id), art = p >= 1 ? 'clean' : 'dirty';
    return `<button class="room slip room-${r.id}" data-act="room" data-id="${r.id}">
      ${roomArt(r, 'room-art', p)}
      <div class="room-txt"><div class="floor">${r.floor}</div><div class="name">${r.name}</div>
      <div class="bar"><b style="width:${Math.round(p * 100)}%"></b></div></div>
    </button>`;
  }

  // ------------------------------------------------------------------ Anouk: who you are
  const NO_ME = new Set(['intro', 'a2intro', 'a3intro', 'a4intro', 'open', 'a2end', 'a3end', 'a4end', 'a5end', 'a4gap', 'epilogue', 'profile']);
  const pickLine = list => (list.find(l => needsMet(l.need)) || list[list.length - 1]).text;
  function storyDate() {
    if (S.a4) return fmt4();
    if (S.a3 || S.a2) return fmtWeek((S.a3 || S.a2).week) + ', 1893';
    return fmtDate(S.day) + ', 1893';
  }
  function meter(label, value, max, words, warn) {
    const v = clamp(value || 0, 0, max);
    return `<div class="meter${warn && v >= warn ? ' warn' : ''}"><div class="m-head"><span>${label}</span><b>${words[v]}</b></div>
      <div class="m-bar" role="meter" aria-label="${label}: ${words[v]}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${v}">${Array.from({ length: max }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</div></div>`;
  }
  function profileScreen() {
    const P = D.PROFILE, facts = P.facts.filter(f => needsMet(f.need)), people = P.people.filter(p => needsMet(p.need));
    const women = S.a3 ? Object.entries(S.a3.clients).filter(([, c]) => ['regular', 'met', 'gone'].includes(c.stage)) : [];
    const rules = S.a3 ? S.a3.rules.filter(r => A3.RULES[r]) : [];
    const cost = S.a2 ? 4 : 1;
    const fold = (id, title, body, open) => `<details class="p-sec" data-sec="${id}"${(S.pOpen || {})[id] ?? open ? ' open' : ''}><summary><h2 class="sign">${title}</h2></summary>${body}</details>`;
    return `<section class="profile">
      <div class="p-top"><button class="btn ghost sm p-back" data-act="unprofile">‹ Back</button></div>
      <div class="p-head">${portrait(S.a4 && S.a4.act === 5 ? 'anouk-winter' : 'anouk', 'hero')}<h1>${P.name}</h1><div class="p-role">${pickLine(P.roles)}</div><div class="kicker">${storyDate()}</div></div>
      <p class="p-looks">${P.looks}</p>
      ${fold('how', 'How she is', `<div class="p-body slip">
        ${meter('Tiredness', S.fatigue, D.FATIGUE_MAX, P.tired, 3)}
        <p class="facts rest-note">${P.restNote[S.a4 ? 4 : S.a3 ? 3 : S.a2 ? 2 : 1]}</p>
        ${meter('Hunger', S.hunger, 4, P.hunger, 3)}
        <p class="facts">${P.hungerNote}</p>
        <button class="btn ghost sm" data-act="eat" ${S.hunger > 0 && (S.hands > 0 || (S.a3 && !S.a4) || (S.a2 && !S.a3)) ? '' : 'aria-disabled="true"'}>${P.eat.label}: ${(S.a3 && !S.a4) || (S.a2 && !S.a3) ? '' : '1 hand, '}${cost} fr</button>
        <ul class="sums">
          <li><span>In the tin</span><b class="${S.francs < 0 ? 'out' : 'in'}">${S.francs} fr</b></li>
          ${S.a2 ? `<li><span>Her name in the quarter</span><b>reputation ${S.a2.rep}</b></li>` : ''}
          ${S.a3 ? `<li><span>The street</span><b>${talkWord()}</b></li>` : ''}
        </ul>
      </div>`, true)}
      ${fold('who', 'Who she is', `<ul class="p-facts">${facts.map(f => `<li>${f.text}</li>`).join('')}</ul>
      <p class="facts p-more">There's more to her than this. You'll learn it as you go.</p>`, false)}
      ${fold('people', 'The people in her life', `<ul class="p-people">${people.map(p => `<li>${portrait(p.id, 'sm')}<div><b>${p.name}</b><p>${pickLine(p.lines)}</p></div></li>`).join('')}</ul>`, false)}
      ${S.a3 ? fold('upstairs', 'Upstairs', `
        ${women.length ? `<ul class="p-people p-women">${women.map(([id, c]) => `<li>${(c.bond || 0) >= 10 && pairOk(id) ? `<div class="portrait sm pair" style="background-image:url(art/scenes/pair-${id}.jpg)" aria-hidden="true"></div>` : portrait(id, 'sm')}<div><b><span class="sym">${c.symbol || '·'}</span> ${A3.CLIENTS[id].name}</b><p>${c.stage === 'gone' ? P.gone : (faded() ? (P.women[id] || '').replace(/^Comes [^.]*\.\s*/, '') : P.women[id] || '')}${c.nights ? ` <em>${c.nights} evening${c.nights > 1 ? 's' : ''}.</em>` : ''}</p></div></li>`).join('')}</ul>` : `<p class="facts">Nobody has climbed the side stair yet.</p>`}
        ${rules.length ? `<div class="kicker">Her terms, as she's learned them</div><ul class="p-facts p-terms">${rules.map(r => `<li>${A3.RULES[r]}</li>`).join('')}</ul>` : ''}`, false) : ''}
      <div class="actions"><button class="btn ghost" data-act="heattoggle">${D.HEAT.toggle[faded() ? 'fade' : 'full']}</button>${S.a2 ? `<button class="btn ghost" data-act="crafttoggle">Making garments herself: ${window.Craft && Craft.on ? 'on' : 'off'}</button>` : ''}<button class="btn primary" data-act="unprofile">Back</button></div>
      <div class="restart">${askRestart ? `<div class="slip restart-ask"><p><b>Start again from the very beginning?</b> The shop, the money, the girls and everyone upstairs: all of it will be gone. This can't be undone.</p>
        <div class="actions"><button class="btn primary" data-act="restartno">Keep playing</button><button class="btn ghost danger" data-act="restartyes">Yes, start over</button></div></div>` : `<button class="btn ghost sm" data-act="restartask">Restart the game</button>`}</div>
    </section>`;
  }

  // ------------------------------------------------------------------ screens
  // which piece plays: the evenings upstairs and the nights are "night", Act V is "winter", the rest is the day waltz
  function musicMood(scr) {
    const id = (S.sheet && S.sheet.id) || '';
    if (S.a4 && S.a4.act === 5 && scr !== 'epilogue') return /^(night|eve):/.test(id) ? 'night' : 'winter';
    if (/^(night|eve):/.test(id) || ['night', 'evenings', 'a3intro', 'a3end', 'a2end'].includes(scr) || (scr === 'room' && S.a3 && !S.a4)) return 'night';
    return 'day';
  }
  function render() {
    const scr = S.screen;
    let html = '';
    if (!adult() || !heat()) {
      const A = D.AGE, H = D.HEAT;
      const body = !adult()
        ? (notYet ? `<div class="kicker">${A.kicker}</div><h1>${A.title}</h1>${paras(A.notYet)}<button class="btn ghost" data-act="ageback">${A.back}</button>`
          : `<div class="kicker">${A.kicker}</div><h1>${A.title}</h1>${paras(A.text)}
            <button class="btn primary" data-act="adult">${A.adult}</button><button class="btn ghost" data-act="minor">${A.minor}</button>`)
        : `<div class="kicker">${H.kicker}</div><h1>${H.title}</h1>${paras(H.text)}
          ${['full', 'fade'].map((k, i) => `<button class="btn ${i ? 'ghost' : 'primary'} heat-btn" data-act="heat" data-mode="${k}"><b>${H[k].label}</b><span>${H[k].text}</span></button>`).join('')}
          <p class="facts">${H.note}</p>`;
      $screen.innerHTML = `<section class="intro age-gate">
        <div class="scene" style="background-image:url(art/scenes/${D.INTRO[0].art}.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body">${body}</div></section>`;
      $sheet.hidden = true; return;
    }
    if (scr === 'intro') {
      const c = D.INTRO[S.intro];
      html = `<section class="intro">
        <div class="scene" style="background-image:url(art/scenes/${c.art}.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${S.intro === 0 ? 'Prologue' : '&nbsp;'}</div><h1>${c.title}</h1>${paras(c.text)}
        <button class="btn primary" data-act="intro">${S.intro < D.INTRO.length - 1 ? 'Continue' : 'Take the keys'}</button>
        <div class="dots">${D.INTRO.map((_, i) => `<i class="${i === S.intro ? 'on' : ''}"></i>`).join('')}</div></div>
      </section>`;
    }
    else if (scr === 'house') {
      const crew = [has('rosa') ? 'rosa' : null, ...S.hires].filter(Boolean);
      html = `${hud()}<section class="house">
        <h2 class="sign">Deschamps <em>et</em> Cie</h2>
        <div class="building">${D.ROOMS.map(roomCard).join('')}</div>
        <div class="errands"><div class="kicker">Errands</div>${roomCard(D.MARKET)}</div>
        ${crew.length ? `<div class="crew"><div class="kicker">The company</div><div class="crew-row">${crew.map(id =>
          `<div class="crew-p">${portrait(id, 'sm')}<span>${id === 'rosa' ? 'Rosa' : D.GIRLS[id].name.split(' ')[0]}</span></div>`).join('')}</div>${S.hires.length ? `<p class="facts">${S.hires.length > 1 ? 'The girls start' : D.GIRLS[S.hires[0]].name.split(' ')[0] + ' starts'} the day the shop opens.</p>` : ''}</div>` : ''}
        <div class="actions">
          ${ready() ? `<button class="btn brass" data-act="open">Ring the bell: open the shop</button>` : `<button class="btn ghost" data-act="checklist">What the shop needs to open</button>`}
          <button class="btn primary" data-act="end">End the day</button>
        </div>
      </section>`;
    }
    else if (scr === 'room') {
      const r = ROOM[S.room], p = roomProgress(r.id);
      const rows = ALLTASKS.filter(t => t.room === r.id).map(t => {
        const w = why(t); if (w === 'alt') return '';
        const times = t.times || 1, n = S.count[t.id] || 0;
        const cost = [t.hands ? `${t.hands} ${icon('hand', 'cost-ico')}` : '', t.fr ? `${t.fr} fr` : ''].filter(Boolean).join(' · ') || 'free';
        if (w === 'done') return `<li class="task done"><span class="tick">✓</span><span class="lbl">${t.label}</span></li>`;
        if (w === 'locked') { const f = firstNeed(t); return `<li class="task locked"><span class="lbl">${t.label}${f ? `<small class="first">First: ${f}</small>` : ''}</span><span class="cost">Not yet</span></li>`; }
        return `<li><button class="task" data-act="task" data-id="${t.id}" ${w ? 'aria-disabled="true"' : ''}>
          <span class="lbl">${t.icon ? icon(t.icon, 'task-ico') + ' ' : ''}${t.label}${times > 1 ? ` <small>${n}/${times}</small>` : ''}${t.req ? ' <small class="req">needed to open</small>' : ''}</span>
          <span class="cost ${w ? 'short' : ''}">${w ? esc(w) : cost}</span></button></li>`;
      }).join('');
      const later = r.id === 'v_book' ? bookPages() : r.id === 'chambre' && !S.a3 ? D.LATER.map(l => `<li class="task later"><span class="lbl">${l}</span><span class="cost">Later</span></li>`).join('') : '';
      html = `${hud()}<section class="roomview">
        <button class="back" data-act="back" aria-label="Back to the house">‹ The house</button>
        ${roomArt(r, 'room-hero hero-' + r.id, p)}
        <div class="floor">${r.floor}</div><h2>${r.name}</h2>
        <div class="desc">${paras(p >= 1 ? r.clean : r.dirty)}</div>
        <ul class="tasks">${rows}${later}</ul>
      </section>`;
    }
    else if (scr === 'night') {
      const n = S.night;
      html = `<section class="night">
        <div class="moon">☾</div><div class="kicker">${fmtDate(S.day)}</div>
        <h2>${n.rest ? 'A day of rest' : 'The day ends'}</h2>${paras(n.text)}
        ${n.paid ? `<p class="facts">Saturday. Wages paid: ${n.paid} francs.</p>` : ''}
        <p class="facts">${S.francs} francs in the tin.</p>
        <button class="btn primary" data-act="sleep">Sleep</button>
      </section>`;
    }
    else if (scr === 'open') {
      const o = S.opening, O = D.OPENING;
      html = `<section class="opening">
        <div class="scene" style="background-image:url(art/scenes/opening.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${fmtDate(o.day)}</div><h1>${O.title}</h1>
        ${o.forced && o.missing.length ? `<p class="facts">The day came before the shop was ready. She opened anyway, without: ${o.missing.join(', ')}.</p>` : ''}
        <h3>${o.tier}</h3>${paras(o.text)}
        <p class="facts">Reputation ${o.rep} · ${S.francs} francs left · ${S.hires.length} girl${S.hires.length === 1 ? '' : 's'} on the payroll</p>
        ${paras(O.after)}
        <div class="end">${O.end}</div><p class="facts">${O.next}</p>
        <button class="btn primary" data-act="act2">Continue to Act II</button>
        <button class="btn ghost" data-act="reset">Play Act I again</button></div>
      </section>`;
    }
    else if (scr === 'a2intro') {
      const I = A2.INTRO;
      html = `<section class="intro">
        <div class="scene" style="background-image:url(${sceneUrl(I.art)})"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${I.kicker}</div><h1>${I.title}</h1>${paras(I.text)}
        <button class="btn primary" data-act="week">Open the shop on Monday</button></div>
      </section>`;
    }
    else if (scr === 'shop') html = shopScreen();
    else if (scr === 'ledger') {
      const act = S.a4 || S.a3 || S.a2, s = act.summary;
      html = `<section class="night ledger">
        <div class="kicker">${s.label || fmtWeek(s.week)}</div><h2>Saturday night</h2>
        <p>Rosa reads the week out of the daybook. Anouk listens with her eyes shut.</p>
        <ul class="sums">${s.lines.map(([l, v]) => `<li><span>${esc(l)}</span><b class="${v > 0 ? 'in' : v < 0 ? 'out' : ''}">${v == null ? '' : v > 0 ? '+' + v : v < 0 ? '−' + -v : '—'}</b></li>`).join('')}</ul>
        <p class="facts">${S.francs} francs in the tin · reputation ${S.a2.rep}${S.a3 ? ` · the street: ${talkWord()}` : ''}${S.fatigue >= 2 ? ` · Anouk is ${S.fatigue >= 3 ? 'exhausted' : 'tired'}` : ''}</p>
        <button class="btn primary" data-act="nextweek">${(S.a4 ? s.last : act.week >= act.last) ? 'Turn the page' : 'Sunday, then Monday'}</button>
      </section>`;
    }
    else if (scr === 'a2end') {
      const E = A2.END, e = S.a2.end;
      const choice = e.choice != null ? E.choices[e.choice] : null;
      html = `<section class="opening">
        <div class="scene" style="background-image:url(art/scenes/upstairs.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${fmtWeek(S.a2.week)}</div><h1>${E.title}</h1>${paras(E.text)}
        <ul class="sums">
          <li><span>In the tin</span><b class="in">${e.francs}</b></li>
          <li><span>Owed by clients</span><b class="in">${e.owed}</b></li>
          <li><span>Needed before the October quarter day</span><b class="out">${e.need}</b></li>
        </ul>
        ${paras(e.safe ? E.safe : E.short)}${paras(E.upstairs)}
        ${choice ? `<p class="said"><em>${choice.label}</em></p>${paras(choice.text)}<div class="end">${E.end}</div><p class="facts" style="text-align:center">${E.next}</p>
          <button class="btn primary" data-act="act3">Continue to Act III</button><button class="btn ghost" data-act="reset">Start again from Act I</button>`
        : `<div class="choices">${E.choices.map((c, i) => `<button class="btn ${i ? 'ghost' : 'primary'}" data-act="endchoice" data-i="${i}">${c.label}</button>`).join('')}</div>`}
        </div>
      </section>`;
    }
    else if (scr === 'a3intro') {
      const I = A3.INTRO;
      html = `<section class="intro">
        <div class="scene" style="background-image:url(art/scenes/${I.art}.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${I.kicker}</div><h1>${I.title}</h1>${paras(I.text)}${S.a3.stake ? paras(A3.STAKE(S.a3.stake)) : ''}
        <button class="btn primary" data-act="week3">Climb the stair</button></div>
      </section>`;
    }
    else if (scr === 'evenings') html = eveningsScreen();
    else if (scr === 'a3end') {
      const E = A3.END, e = S.a3.end;
      html = `<section class="opening">
        <div class="scene" style="background-image:url(art/scenes/violetbook.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${fmtWeek(S.a3.week)}</div><h1>${E.title}</h1>${paras(E.text)}${paras(e.text)}
        ${bookPages().replace(/^<\/ul>/, '').replace(/<ul class="tasks">$/, '')}
        ${paras(E.after)}
        <div class="end">${E.end}</div><p class="facts" style="text-align:center">${E.next}</p>
        <button class="btn primary" data-act="act4">Continue to Act IV</button><button class="btn ghost" data-act="reset">Start again from Act I</button></div>
      </section>`;
    }
    else if (scr === 'a4intro') {
      const I = (S.a4 && S.a4.act === 5 ? A5 : A4).INTRO;
      html = `<section class="intro">
        <div class="scene" style="background-image:url(${sceneUrl(I.art)})"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${I.kicker}</div><h1>${I.title}</h1>${paras(I.text)}
        <button class="btn primary" data-act="week4">Open the shop on Monday</button></div>
      </section>`;
    }
    else if (scr === 'week4') html = week4Screen();
    else if (scr === 'a4gap') {
      const g = S.a4.gap;
      html = `<section class="night ledger">
        <div class="kicker">1894</div><h2>${g.title}</h2>${paras(g.text)}
        <ul class="sums">${g.lines.map(([l, v]) => `<li><span>${esc(l)}</span><b class="${v > 0 ? 'in' : v < 0 ? 'out' : ''}">${v == null ? '' : v > 0 ? '+' + v : v < 0 ? '−' + -v : '—'}</b></li>`).join('')}</ul>
        <p class="facts">${S.francs} francs in the tin · reputation ${S.a2.rep}${S.a4.loan ? ` · owed to Rosa ${S.a4.loan}` : ''}</p>
        <button class="btn primary" data-act="nextch4">On to ${A4.CHAPTERS[S.a4.chapter + 1].title.toLowerCase()}</button>
      </section>`;
    }
    else if (scr === 'a4end') {
      const E = A4.END, a = S.a4, e = a.end;
      html = `<section class="opening">
        <div class="scene" style="background-image:url(art/scenes/${a.machine ? 'machine' : 'eat'}.jpg)"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">1 November 1894</div><h1>${E.title}</h1>${paras(E.text)}${paras(a.machine ? E.machine : E.noMachine)}${paras(e.text)}
        <ul class="sums">
          <li><span>In the tin</span><b class="in">${S.francs}</b></li>
          ${a.loan ? `<li><span>Owed to Rosa</span><b class="out">${a.loan}</b></li>` : ''}
          ${a.machine === 'credit' && a.instLeft ? `<li><span>Still owed on the machine</span><b class="out">${a.instLeft * A4.MACHINE.inst}</b></li>` : ''}
          <li><span>Marks in the violet book</span><b>${e.regulars}</b></li>
          <li><span>Reputation</span><b>${S.a2.rep}</b></li>
        </ul>
        <p class="facts">${a.partner ? 'Rosa is her partner.' : 'Rosa is still on a wage.'} ${a.machine === 'credit' && a.instLeft ? 'The machine is still being paid for.' : a.machine ? 'The machine is paid for.' : 'There is no machine.'}</p>
        ${paras(E.after)}
        <div class="end">${E.end}</div><p class="facts" style="text-align:center">${E.next}</p>
        <button class="btn primary" data-act="act5">Continue to Act V</button><button class="btn ghost" data-act="reset">Start again from Act I</button></div>
      </section>`;
    }
    else if (scr === 'a5end') {
      const E = A5.END, a = S.a4, e = a.end;
      const kept = S.hires.map(id => D.GIRLS[id].name.split(' ')[0]);
      html = `<section class="opening">
        <div class="scene" style="background-image:url(${sceneUrl('thaw')})"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">March 1895</div><h1>${E.title}</h1>${paras(E.text)}${paras(E.survive)}${paras(e.text)}
        <ul class="sums">
          <li><span>In the tin</span><b class="in">${S.francs}</b></li>
          ${a.loan ? `<li><span>Owed to Rosa</span><b class="out">${a.loan}</b></li>` : ''}
          ${a.machine === 'credit' && a.instLeft ? `<li><span>Still owed on the machine</span><b class="out">${a.instLeft * A4.MACHINE.inst}</b></li>` : ''}
          ${has('pawn:ring') ? `<li><span>Her mother's ring</span><b>pawned</b></li>` : ''}
          <li><span>Marks in the violet book</span><b>${e.regulars}</b></li>
        </ul>
        <p class="facts">${kept.length ? `${kept.join(' and ')} ${kept.length > 1 ? 'are' : 'is'} at the tables.` : 'The tables are empty, for now.'} ${a.machine ? 'The machine is in the cellar.' : has('pawn:machine') ? 'The machine is at the pawn office.' : 'There is no machine.'}</p>
        ${paras(E.after)}
        <div class="end">${E.end}</div>
        <button class="btn primary" data-act="epi0">The epilogue: spring 1899</button><button class="btn ghost" data-act="reset">Start again from Act I</button></div>
      </section>`;
    }
    else if (scr === 'epilogue') {
      const P = A5.EPILOGUE[S.epi], last = S.epi >= A5.EPILOGUE.length - 1, G = A5.GIRLS_AFTER;
      const ever = id => S.hires.includes(id) || S.tokens.includes('fired:' + id);
      const girls = [ever('bernadette') ? G.bernadette : G.noBernadette, ...['pauline', 'sidonie'].filter(ever).map(id => G[id])].join(' ');
      html = `<section class="intro">
        <div class="scene" style="background-image:url(${sceneUrl(P.art)})"><div class="scene-fade"></div></div>
        <div class="intro-body"><div class="kicker">${P.kicker}</div><h1>${P.title}</h1>${paras(P.text.replace('{girls}', girls))}
        ${last ? `<div class="end">${A5.EPILOGUE_END.end}</div><p class="credit">${A5.EPILOGUE_END.credit}</p><p class="facts" style="text-align:center">${A5.EPILOGUE_END.next}</p><p class="credit"><a href="${A5.EPILOGUE_END.url}" target="_blank" rel="noopener">${A5.EPILOGUE_END.site}</a></p>
`
          : `<button class="btn primary" data-act="epi">Continue</button>`}
        <div class="dots">${A5.EPILOGUE.map((_, i) => `<i class="${i === S.epi ? 'on' : ''}"></i>`).join('')}</div></div>
      </section>`;
    }
    else if (scr === 'profile') html = profileScreen();
    if ((!NO_ME.has(scr) || (scr === 'epilogue' && S.epi >= A5.EPILOGUE.length - 1)) && !S.sheet) html += `<button class="me-btn" data-act="profile" aria-label="Anouk: who you are">${portrait('anouk')}${S.hunger >= 3 || S.fatigue >= 3 ? '<i class="me-dot"></i>' : ''}</button>`;
    $screen.innerHTML = html;
    if (window.Music) Music.mood(musicMood(scr));
    $screen.dataset.screen = scr;
    renderSheet();
  }
  let sheetScroll = 0, sheetKey = '';
  function renderSheet() {
    const s = S.sheet;
    const was = document.body.classList.contains('sheet-on');
    document.body.classList.toggle('sheet-on', !!s);
    if (!s) { $sheet.hidden = true; $sheet.innerHTML = ''; if (was) window.scrollTo(0, sheetScroll); return; }
    if (!was) sheetScroll = window.scrollY;
    let body = '';
    if (s.kind === 'event') {
      const e = eventData(s.id);
      body = `${e.scene ? `<div class="sheet-scene" style="background-image:url(${sceneUrl(e.scene)})"></div>` : ''}${e.portrait ? portrait(e.portrait, "lg" + (e.scene ? " over" : "")) : ""}<div class="speaker">${e.title}</div>${paras(e.text)}
        <div class="choices">${e.choices.map((c, i) => `<button class="btn ${i || e.meet || e.night || e.layoff || e.pawn ? 'ghost' : 'primary'}" data-act="choose" data-i="${i}">${c.label}</button>`).join('')}</div>`;
    } else if (s.kind === 'result') {
      body = `${s.scene ? `<div class="sheet-scene" style="background-image:url(${sceneUrl(s.scene)})"></div>` : ''}${s.portrait ? portrait(s.portrait, "lg" + (s.scene ? " over" : "")) : ""}<div class="speaker">${s.title}</div>${paras(s.text)}<button class="btn primary" data-act="close">Continue</button>`;
    } else if (s.kind === 'checklist') {
      body = `<div class="speaker">Before the bell can ring</div><ul class="check">${readiness().map(i => `<li class="${i.ok ? 'ok' : ''}">${i.ok ? '✓' : '○'} ${esc(i.label)}</li>`).join('')}</ul>
        <p class="facts">The shop opens on ${fmtDate(D.OPEN_BY)}, ready or not.</p><button class="btn primary" data-act="close">Back to work</button>`;
    }
    const key = JSON.stringify([s.kind, s.id, s.title, s.step]);
    $sheet.innerHTML = `<div class="sheet-card slip" role="dialog" aria-modal="true">${body}</div>`;
    $sheet.hidden = false;
    if (key !== sheetKey) window.scrollTo(0, 0);
    sheetKey = key;
  }
  let toastTimer;
  function toast(msg) { $toast.textContent = msg; $toast.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $toast.classList.remove('on'), 2200); }

  // ------------------------------------------------------------------ actions
  const A = {
    intro() { Sfx.play('tap'); if (S.intro < D.INTRO.length - 1) { S.intro++; save(); render(); } else { Sfx.play('bell'); startDay(); } },
    room(el) { S.room = el.dataset.id; S.screen = 'room'; Sfx.play('tap'); save(); render(); $screen.scrollTop = 0; window.scrollTo(0, 0); },
    back() { S.screen = S.a4 ? 'week4' : S.a3 ? 'evenings' : 'house'; S.room = null; save(); render(); },
    task(el) { const t = TASK[el.dataset.id], w = why(t); if (w) { toast(w); return; } doTask(t.id); },
    choose(el) { choose(+el.dataset.i); },
    close() { closeSheet(); },
    checklist() { S.sheet = { kind: 'checklist' }; render(); },
    end() { if (S.hands > 0 && !confirmEnd) { confirmEnd = true; toast(`${S.hands} hands still unused. Tap again to end the day.`); setTimeout(() => confirmEnd = false, 2500); return; } confirmEnd = false; endDay(); },
    sleep() { sleep(); },
    open() { openShop(false); },
    mute() {
      const M = window.Music;
      if (Sfx.on && M && M.on) { M.set(false); toast('Music off. Sounds still on.'); }
      else if (Sfx.on) { Sfx.toggle(); toast('Sounds and music off'); }
      else { Sfx.toggle(); if (M) M.set(true); toast('Sounds and music on'); }
      render();
    },
    textsize() { const i = (TEXT_SIZES.findIndex(t => t.scale === textScale()) + 1) % TEXT_SIZES.length; setTextScale(TEXT_SIZES[i].scale); toast('Text: ' + TEXT_SIZES[i].name); },
    reset() { S = fresh(); save(); render(); window.scrollTo(0, 0); },
    act2() { startAct2(); window.scrollTo(0, 0); },
    week() { Sfx.play('bell'); startWeek(); window.scrollTo(0, 0); },
    accept(el) { acceptOrder(el.dataset.id); },
    decline(el) { declineOrder(el.dataset.id); },
    work(el) { workOrder(el.dataset.id); },
    bolt(el) { buyBolt(el.dataset.kind); },
    late() { sewLate(); },
    endweek() {
      const offers = S.a2.orders.filter(o => o.status === 'offer').length;
      const idle = activeOrders().length ? freeWorkers() : [];
      if ((idle.length || offers) && !confirmEnd) { confirmEnd = true; toast(offers ? `${offers} client${offers > 1 ? 's' : ''} still waiting at the counter. Tap again to end the week.` : `${names(idle.map(w => w.id))} ${idle.length > 1 ? 'have' : 'has'} nothing to sew. Tap again to end the week.`); setTimeout(() => confirmEnd = false, 2500); return; }
      confirmEnd = false; endWeek(); window.scrollTo(0, 0);
    },
    nextweek() { if (S.a4) nextWeek4(); else if (S.a3) nextWeek3(); else nextWeek(); window.scrollTo(0, 0); },
    act4() { startAct4(); window.scrollTo(0, 0); },
    eat() { eatMeal(); },
    adult() { localStorage.setItem(ADULT_KEY, '1'); Sfx.play('tap'); render(); window.scrollTo(0, 0); },
    minor() { notYet = true; render(); },
    ageback() { notYet = false; render(); },
    heat(el) { localStorage.setItem(HEAT_KEY, el.dataset.mode); Sfx.play('tap'); render(); window.scrollTo(0, 0); },
    heattoggle() { const k = faded() ? 'full' : 'fade'; localStorage.setItem(HEAT_KEY, k); toast(D.HEAT.toast[k]); render(); },
    crafttoggle() { if (!window.Craft) return; Craft.set(!Craft.on); toast(Craft.on ? 'She makes them herself: cutting, pinning, sewing.' : 'One tap an order: the girls do the rest.'); render(); },
    profile() { if (S.sheet) return; S.profileBack = S.screen; S.screen = 'profile'; Sfx.play('tap'); save(); render(); window.scrollTo(0, 0); },
    restartask() { askRestart = true; Sfx.play('tap'); render(); const el = document.querySelector('.restart'); if (el) el.scrollIntoView({ block: 'center' }); },
    restartno() { askRestart = false; render(); },
    restartyes() { askRestart = false; S = fresh(); save(); render(); window.scrollTo(0, 0); toast('A new beginning: Montmartre, 1893.'); },
    unprofile() { askRestart = false; S.screen = S.profileBack || 'house'; S.profileBack = null; save(); render(); window.scrollTo(0, 0); },
    act5() { startAct5(); window.scrollTo(0, 0); },
    epi0() { S.epi = 0; S.screen = 'epilogue'; S.sheet = null; save(); render(); window.scrollTo(0, 0); },
    epi() { if (S.epi < A5.EPILOGUE.length - 1) S.epi++; save(); render(); window.scrollTo(0, 0); },
    extra4() {
      const a = S.a4, X = A5.EXTRA;
      if (!a.wk || a.wk.extra >= X.max) return;
      if (S.fatigue >= 3) { toast('She has nothing left to give this week.'); return; }
      if (S.hands < X.hands) { toast('Not enough hands left for another evening.'); return; }
      a.wk.extra++; S.hands -= X.hands; Sfx.play('tap'); Native.tap();
      toast(a.wk.extra === 1 ? 'A woman from the book has asked for a second night. Anouk says yes.' : 'Another evening. The street will notice.'); save(); render();
    },
    week4() { Sfx.play('bell'); startWeek4(); window.scrollTo(0, 0); },
    accept4(el) { acceptOrder4(el.dataset.id); },
    decline4(el) { declineOrder4(el.dataset.id); },
    work4(el) { workOrder4(el.dataset.id); },
    seat(el) { seat(el.dataset.id, el.dataset.w); },
    unseat(el) { unseat(el.dataset.id, el.dataset.w); },
    machine(el) { placeMachine(el.dataset.id); },
    nightoff4(el) { nightOff4(el.dataset.id); },
    nextch4() { nextChapter4(); window.scrollTo(0, 0); },
    endweek4() {
      const offers = S.a4.orders.filter(o => o.status === 'offer').length;
      if (offers && !confirmEnd) { confirmEnd = true; toast(`${offers} client${offers > 1 ? 's' : ''} still waiting at the counter. Tap again to end the week.`); setTimeout(() => confirmEnd = false, 2500); return; }
      confirmEnd = false; endWeek4(); window.scrollTo(0, 0);
    },
    act3() { startAct3(); window.scrollTo(0, 0); },
    week3() { Sfx.play('night'); startWeek3(); window.scrollTo(0, 0); },
    coffee3() { const a = S.a3, C = A3.COFFEE; if (!a || a.coffee === a.week || a.slept === a.week) return;
      const own = isDone(TASK.coffee), cost = own ? C.stove : C.francs;
      if (S.francs < cost) { toast('Not enough in the tin for coffee.'); return; }
      a.coffee = a.week; S.francs -= cost; S.hands += C.hands; S.handsMax += C.hands; Sfx.play('tap'); toast(own ? C.own : C.cafe); save(); render(); },
    sleep3() { const a = S.a3; if (!a || a.slept === a.week) return;
      if (S.francs < A3.EARLY.francs) { toast(`The shop can't spare a morning: not enough in the tin.`); return; }
      a.slept = a.week; S.hands = 0; S.francs -= A3.EARLY.francs; Sfx.play('night'); toast('She puts the lamp out early.'); save(); render(); },
    sew() { const t = TASK.v_sew, w = why(t); if (w) { toast(w); return; } doTask('v_sew'); },
    endweek3() { if (S.hands > 0 && !confirmEnd) { confirmEnd = true; toast(`${S.hands} evening hands unused. Tap again to end the week.`); setTimeout(() => confirmEnd = false, 2500); return; } confirmEnd = false; endWeek3(); window.scrollTo(0, 0); },
    endchoice(el) { S.a2.end.choice = +el.dataset.i; Sfx.play('night'); save(); render(); },
  };
  let confirmEnd = false, askRestart = false;
  function shopScreen() {
    const a = S.a2;
    const offers = a.orders.filter(o => o.status === 'offer'), active = a.orders.filter(o => o.status !== 'offer');
    const rentLeft = Math.round((mkDate(A2.RENT.date) - weekDate(a.week)) / 864e5 / 7);
    const card = o => {
      const c = CLIENT[o.client], g = A2.GARMENTS[o.garment], left = o.due - a.week;
      const dueTxt = left <= 0 ? '<b class="warn">wanted by Saturday</b>' : left === 1 ? 'wanted next week' : `wanted in ${left} weeks`;
      const clothTxt = g.cloth ? `${g.cloth} (${a.stock[g.cloth]} in stock)` : (CLIENT[o.client].he ? 'his' : 'her') + ' own cloth';
      if (o.status === 'offer') return `<li class="order slip offer">
        <div class="o-head">${portrait(c.id, 'sm')}<div><b>${c.name}</b><div class="o-what">${cap(g.name)} · ${o.price} fr${c.pays === 'account' ? ' <i>on account</i>' : ''}</div></div></div>
        <p class="o-line">${c.line}</p>
        <div class="o-meta">${offerMeta(o, a.week, clothTxt)}</div>
        <div class="o-btns"><button class="btn primary sm" data-act="accept" data-id="${o.id}">Take the order</button><button class="btn ghost sm" data-act="decline" data-id="${o.id}">Turn it away</button></div></li>`;
      return workCard(o, a.week);
    };
    const ws = workers(), busy = ws.filter(w => seatOf(w.id)).length;
    const pips = `<div class="handbar" aria-label="${busy} of ${ws.length} at the tables"><b style="width:${Math.round(100 * busy / ws.length)}%"></b><span>${busy} of ${ws.length} at work</span></div>`;
    return `<header class="hud">
        <div class="hud-row"><div><div class="date">${fmtWeek(a.week)}</div><div class="sub">${rentLeft > 0 ? `Rent due in ${rentLeft} week${rentLeft > 1 ? 's' : ''}` : a.rentPaid ? 'July rent paid' : 'Rent due this week'} · reputation ${a.rep}</div></div>
        <div class="purse${S.francs < 0 ? " neg" : ""}" aria-label="${S.francs} francs">${icon('coin', 'coin')}${S.francs}<small>fr</small></div></div>
        <div class="hud-row">${pips}${S.fatigue >= 2 ? `<span class="tired">${S.fatigue >= 3 ? 'Exhausted' : 'Tired'}</span>` : ''}${S.hunger >= 2 ? `<button class="tired hungry" data-act="eat" aria-label="Hungry: tap to eat">Hungry</button>` : ''}
        <span class="hud-tools"><button class="icon-btn aa" data-act="textsize" aria-label="Text size">Aa</button><button class="icon-btn" data-act="mute" aria-label="${Sfx.on ? (window.Music && Music.on ? 'Turn music off' : 'Turn all sound off') : 'Turn sound and music on'}">${icon(Sfx.on ? 'bell' : 'bell-off')}</button></span></div>
      </header>
      <section class="house shop">
        <div class="kicker">At the counter</div>
        ${offers.length ? `<ul class="orders">${offers.map(card).join('')}</ul>` : `<p class="facts">Nobody waiting. The bell is quiet.</p>`}
        ${workroomStrip()}
        ${active.length ? `<ul class="orders">${active.map(card).join('')}</ul>` : `<p class="facts">Nothing on the tables.</p>`}
        <div class="kicker">Cloth in the cellar</div>
        <div class="stock">${['cotton', 'wool', 'silk'].map(k => `<div class="bolt slip"><b>${a.stock[k]}</b><span>${k}</span>
          <button class="btn ghost sm" data-act="bolt" data-kind="${k}">Buy a bolt · ${A2.BOLT[k]} fr</button></div>`).join('')}</div>
        <p class="facts">A bolt makes ${A2.LENGTHS_PER_BOLT} garments.</p>
        ${a.owed.length ? `<div class="kicker">Owed on account</div><ul class="sums">${a.owed.map(o => `<li><span>${CLIENT[o.client].name}</span><b>${o.amount}</b></li>`).join('')}</ul>` : ''}
        <div class="actions">
          ${seatOf('anouk') ? `<button class="btn ghost" data-act="late">Anouk sews late tonight: +${A2.HANDS.late} hands on her dress, and tiring</button>` : ''}
          <button class="btn primary" data-act="endweek">End the week</button>
        </div>
      </section>`;
  }
  // the profile remembers which sections are open
  document.addEventListener('toggle', ev => { const d = ev.target; if (d.dataset && d.dataset.sec) { S.pOpen = { ...(S.pOpen || {}), [d.dataset.sec]: d.open }; save(); } }, true);
  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (el && !el.disabled && A[el.dataset.act]) A[el.dataset.act](el);
  });

  // ------------------------------------------------------------------ text size (players can scale all text)
  const TEXT_SIZES = [{ scale: 1, name: 'standard' }, { scale: 1.12, name: 'large' }, { scale: 1.25, name: 'largest' }, { scale: 0.9, name: 'small' }];
  const textScale = () => +(localStorage.getItem('dc-text-v1') || 1);
  function setTextScale(s) { localStorage.setItem('dc-text-v1', String(s)); document.documentElement.style.setProperty('--text-scale', s); }
  setTextScale(textScale());

  // ------------------------------------------------------------------ boot
  S = load() || fresh();
  render();
  window.DCDebug = {
    state: () => S, render,
    reset() { S = fresh(); save(); render(); },
    give(...t) { apply(t); save(); render(); },
    day(n) { S.day = n; startDay(); },
    money(n) { S.francs = n; save(); render(); },
  };
})();

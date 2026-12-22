// 물오름: 기록, 화면 전환, 달력
{
  const $ = (id) => document.getElementById(id);
  const MIN = 3, MAX = 12, BASE = { f: 8, m: 10 }, STORE = 'muloreum.v1';
  // 도장: 모은 개수가 need에 이르면 도장함에 들어온다
  const STAMPS = [
    { id: 'black', name: '검은 열대어', need: 0 },
    { id: 'orange', name: '주황 열대어', need: 7 },
    { id: 'turtle', name: '거북', need: 30 },
    { id: 'whale', name: '고래', need: 180 }
  ];
  const stampOf = (id) => STAMPS.find((s) => s.id === id) || STAMPS[0];
  const names = ['일', '월', '화', '수', '목', '금', '토'];
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const midnight = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(n)) || 0));

  // ---- 상태. days[날짜] = { c: 마신 잔, g: 그날의 목표, s: 찍은 도장 }
  let me = null;            // { goal, sex, stamp: 쓰고 있는 도장 }
  let days = {};
  let pending = {};         // 아직 계정에 저장하지 못한 것: 'me' 또는 날짜
  let draft = { goal: BASE.f, sex: 'f' };
  let now = midnight(), today = keyOf(now);
  let view = 'wait', picked = today, shown = { y: now.getFullYear(), m: now.getMonth() }, fresh = '';

  const cleanMe = (v) => v && Number(v.goal) ? { goal: clamp(v.goal, MIN, MAX), sex: v.sex === 'm' ? 'm' : 'f', stamp: stampOf(v.stamp).id } : null;
  const entry = (c, g, s) => c >= g ? { c, g, s: stampOf(s).id } : { c, g };
  const cleanDay = (v) => { const g = clamp(v && v.g, MIN, MAX); return entry(clamp(v && v.c, 0, g), g, v && v.s); };
  const isDay = (k) => /^\d{4}-\d\d-\d\d$/.test(k);
  const day = (k) => days[k] || { c: 0, g: me ? me.goal : draft.goal };

  const total = () => Object.values(days).filter((e) => e.c >= e.g).length;
  const owned = () => { const n = total(); return STAMPS.filter((s) => n >= s.need); };
  const inUse = () => (owned().find((s) => me && s.id === me.stamp) || STAMPS[0]).id;
  let won = '';             // 방금 새로 얻은 도장 이름

  // ---- 저장: 이 기기에 먼저, 계정에 이어서
  const saveHere = () => { try { localStorage.setItem(STORE, JSON.stringify({ me, days, pending })); } catch (e) {} };
  try {
    const v = JSON.parse(localStorage.getItem(STORE)) || {};
    me = cleanMe(v.me);
    for (const k in v.days || {}) if (isDay(k)) days[k] = cleanDay(v.days[k]);
    for (const k in v.pending || {}) if (k === 'me' || isDay(k)) pending[k] = 1;
  } catch (e) {}

  let home = null, sending = false, place = 'here';
  const put = (k) => { pending[k] = (pending[k] || 0) + 1; saveHere(); send(); };
  async function send() {
    if (!home || sending) return;
    const k = Object.keys(pending)[0];
    if (!k) return;
    const mark = pending[k], value = k === 'me' ? me : days[k];
    sending = true;
    try {
      if (value) await home.doc(k).set({ ...value });
      if (pending[k] === mark) delete pending[k];
      saveHere(); place = 'account'; sending = false; where(); send();
    } catch (e) {
      place = 'failed'; sending = false; where(); setTimeout(send, 15000);
    }
  }
  async function connect() {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    const col = db.collection('data/users/' + id);
    home = { doc: (k) => col.doc(k) };
    col.onSnapshot((snap) => {
      snap.docs.forEach((d) => {
        if (pending[d.id]) return;            // 방금 바꾼 내용이 더 새것이다
        if (d.id === 'me') me = cleanMe(d.data()) || me;
        else if (isDay(d.id)) days[d.id] = cleanDay(d.data());
      });
      if (!snap.metadata || !snap.metadata.fromCache) {
        place = 'account';
        // 이 기기에만 있던 기록을 계정으로 옮긴다
        const there = new Set(snap.docs.map((d) => d.id));
        for (const k in days) if (!there.has(k) && !pending[k]) pending[k] = 1;
        if (me && !there.has('me') && !pending.me) pending.me = 1;
        if (view === 'wait' || (view === 'start' && me && !choosing)) route();
      }
      saveHere(); draw(); send();
    }, () => { place = 'failed'; where(); });
  }

  // ---- 동작
  let choosing = false;     // 사람이 가입 화면에서 고르는 중
  function sip(n) {
    roll();
    const d = day(today), c = clamp(d.c + n, 0, d.g);
    if (c === d.c) return;
    const had = owned().length;
    days[today] = entry(c, d.g, inUse());
    fresh = c >= d.g ? today : '';
    won = owned().length > had ? owned().pop().name : '';
    ready();
    put(today); draw();
    if (n > 0) Fx.replay($('logo'), 'lift');
    if (fresh) scene();
  }
  let handles = null;
  const ready = () => handles || (handles = new Handles());
  // 오늘 칸에 도장을 쾅 찍는 장면
  function scene() {
    const box = $('press');
    text(box.querySelector('b'), String(now.getDate()));
    box.querySelector('use').setAttribute('href', '#stamp-' + day(today).s);
    const seal = $('seal'), flat = !ready().gl;
    handles.press(box, day(today).s, () => Fx.replay(seal, 'fresh'), () => Fx.burst(box.querySelector('svg'), { size: 120, swoosh: true }));
    if (flat) Fx.burst(seal, { size: 60, swoosh: true });   // 3D를 못 쓰는 기기
  }
  // 쓸 도장 고르기. 오늘 도장이 이미 찍혔으면 그것도 바꿔 찍는다
  function use(id, today_too) {
    if (!owned().some((s) => s.id === id)) return;
    me = { ...me, stamp: id }; put('me');
    const again = today_too && day(today).c >= day(today).g && day(today).s !== id;
    if (again) { days[today] = { ...days[today], s: id }; fresh = today; put(today); }
    draw();
    if (again) scene();
  }
  function aimFor(n) {
    if (view === 'start') { choosing = true; draft.goal = clamp(draft.goal + n, MIN, MAX); draw(); return; }
    setGoal(clamp(me.goal + n, MIN, MAX), me.sex); draw();
  }
  function setGoal(goal, sex) {
    roll();
    me = { goal, sex, stamp: me ? me.stamp : 'black' };
    // 지난 날의 도장은 그날의 목표로 남기고, 오늘부터 새 목표를 쓴다
    if (days[today]) { days[today] = entry(Math.min(days[today].c, goal), goal, days[today].s || inUse()); put(today); }
    put('me');
  }
  function roll() {
    const n = midnight(), k = keyOf(n);
    if (k === today) return;
    if (picked === today) picked = k;
    if (shown.y === now.getFullYear() && shown.m === now.getMonth()) shown = { y: n.getFullYear(), m: n.getMonth() };
    now = n; today = k; fresh = ''; won = '';
  }
  function route() {
    if (handles && handles.stop) handles.stop();
    const want = me ? ({ '#calendar': 'calendar', '#stamps': 'stamps' }[location.hash] || 'drink') : 'start';
    if (want === 'calendar' && view !== 'calendar') { picked = today; shown = { y: now.getFullYear(), m: now.getMonth() }; }
    if (want !== view) { if (view === 'drink') won = ''; view = want; scrollTo(0, 0); }
    draw();
  }

  // ---- 그리기
  const sea = new Sea($('stage'), $('sea'));
  const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  function where() {
    text($('where'), { account: '기록은 내 계정에 저장돼서 다른 기기에서도 이어져요.', failed: '지금은 이 기기에만 저장했어요. 연결되면 계정에도 저장할게요.', here: '기록은 이 브라우저에만 저장돼요. 인터넷 사용 기록을 지우면 함께 사라져요.' }[place]);
  }
  function draw() {
    roll();
    const d = day(today), full = d.c >= d.g, goal = view === 'start' ? draft.goal : me ? me.goal : draft.goal;
    $('wait').hidden = view !== 'wait'; $('start').hidden = view !== 'start'; $('drink').hidden = view !== 'drink';
    $('tank').hidden = view === 'calendar' || view === 'stamps'; $('calendar').hidden = view !== 'calendar'; $('stamps').hidden = view !== 'stamps';
    $('tabs').hidden = !me || view === 'start';
    for (const a of $('tabs').children) a.getAttribute('href') === '#' + view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    document.querySelectorAll('.goal output').forEach((o) => Fx.pop(o, goal + '잔 (' + (goal * 0.2).toFixed(1) + 'L)'));
    document.querySelectorAll('.less').forEach((b) => { b.disabled = goal <= MIN; });
    document.querySelectorAll('.more').forEach((b) => { b.disabled = goal >= MAX; });
    document.querySelectorAll('[data-sex]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sex === draft.sex));
    view === 'start' ? sea.set(me ? Math.min(d.c, goal) : 0, goal) : sea.set(d.c, d.g);

    Fx.pop($('sip'), full ? '달력 보기' : '물 한 잔 마시기');
    $('undo').disabled = !d.c;
    const say = full ? '오늘 목표를 다 채워서 도장이 찍혔어요' : '오늘 ' + d.c + '잔, 목표까지 ' + (d.g - d.c) + '잔';
    if ($('status').dataset.say !== say) {
      $('status').dataset.say = say;
      $('status').innerHTML = full ? say : '오늘 <b></b>잔, 목표까지 <b></b>잔';
      if (!full) $('status').querySelectorAll('b').forEach((b, i) => Fx.pop(b, String(i ? d.g - d.c : d.c)));
    }
    $('seal').toggleAttribute('hidden', !full);
    $('seal').classList.toggle('fresh', full && fresh === today);
    if (full) { $('seal').firstElementChild.setAttribute('href', '#stamp-' + d.s); $('seal').setAttribute('aria-label', stampOf(d.s).name + ' 도장'); }
    Fx.pop($('won'), won ? won + ' 도장을 새로 얻었어요!' : '');
    const mine = owned(), n = total(), next = STAMPS.find((s) => s.need > n);
    $('choose').hidden = !full || mine.length < 2;
    fillKeep($('choose').lastElementChild, mine.map((s) => '<button type="button" data-use="' + s.id + '" aria-label="' + s.name + ' 도장" aria-pressed="' + (s.id === d.s) + '"><svg width="46" height="46" aria-hidden="true"><use href="#stamp-' + s.id + '"/></svg></button>').join(''));
    $('nextup').hidden = !next;
    if (next) { text($('nextup').firstElementChild, next.name + ' 도장까지 ' + (next.need - n) + '개 남았어요'); $('nextup').querySelector('i b').style.width = n / next.need * 100 + '%'; }
    if (view === 'stamps') shelf(mine, n, next);
    if (view === 'calendar') month();
    where();
  }
  // 내용을 새로 그려도 누르고 있던 버튼에 초점을 돌려준다
  function fillKeep(el, html) {
    if (el.dataset.html === html) return false;
    const a = document.activeElement, id = el.contains(a) && a.dataset.use;
    el.innerHTML = html; el.dataset.html = html;
    if (id) { const b = el.querySelector('[data-use="' + id + '"]'); if (b) b.focus(); }
    return true;
  }
  function shelf(mine, n, next) {
    text($('tally'), '지금까지 도장을 ' + n + '개 모았어요. ' + (next ? next.name + ' 도장까지 ' + (next.need - n) + '개 남았어요.' : '모든 도장을 다 얻었어요.'));
    const using = inUse();
    const changed = fillKeep($('shelf'), STAMPS.map((s) => {
      const has = mine.includes(s), on = s.id === using, times = Object.values(days).filter((e) => e.c >= e.g && e.s === s.id).length;
      return '<section class="card' + (has ? on ? ' on' : '' : ' off') + '"><div class="show"><button type="button" class="spin" data-fx="none" data-spin="' + s.id + '" aria-label="' + s.name + ' 도장 돌려보기. 누르면 뒤집히고 화살표 키로 돌아가요"><canvas></canvas></button>'
        + '<svg class="print" role="img" aria-label="찍은 모습"><use href="#stamp-' + s.id + '"/></svg></div>'
        + '<div><h2>' + s.name + '</h2><p>' + (has ? times + '번 찍었어요' : '도장 ' + s.need + '개를 모으면 열려요') + '</p></div><div class="foot">'
        + (has ? '<button type="button" class="main" data-use="' + s.id + '"' + (on ? ' disabled' : '') + '>' + (on ? '쓰고 있어요' : '이 도장 쓰기') + '</button>'
          : '<i><b style="width:' + n / s.need * 100 + '%"></b></i><p>' + n + ' / ' + s.need + '</p>') + '</div></section>';
    }).join(''));
    if (changed) { ready().attach($('shelf')); $('hint').hidden = !handles.gl; }
  }
  function month() {
    const { y, m } = shown, lead = new Date(y, m, 1).getDay(), count = new Date(y, m + 1, 0).getDate();
    let stamps = 0, html = '<em aria-hidden="true"></em>'.repeat(lead);
    for (let n = 1; n <= count; n++) {
      const date = new Date(y, m, n), k = keyOf(date), e = day(k), later = date > now, done = !later && e.c >= e.g;
      if (done) stamps++;
      const say = (m + 1) + '월 ' + n + '일' + (k === today ? ', 오늘' : '') + (later ? '' : ', ' + e.g + '잔 중 ' + e.c + '잔' + (done ? ', ' + stampOf(e.s).name + ' 도장' : ''));
      html += '<button type="button" data-k="' + k + '" aria-label="' + say + '" aria-pressed="' + (k === picked) + '"' + (k === today ? ' class="now"' : '') + (later ? ' disabled' : '') + '>'
        + (!later && !done && e.c ? '<i style="height:' + Math.round(e.c / e.g * 62) + '%"></i>' : '')
        + (done ? '<svg aria-hidden="true" style="rotate:' + ((n * 37) % 17 - 8) + 'deg"' + (fresh === k ? ' class="fresh"' : '') + '><use href="#stamp-' + stampOf(e.s).id + '"/></svg>' : '')
        + '<span>' + n + '</span></button>';
    }
    const held = document.activeElement && document.activeElement.dataset.k;
    $('days').innerHTML = html + '<em aria-hidden="true"></em>'.repeat((7 - (lead + count) % 7) % 7);
    const inked = $('days').querySelector('.fresh');
    if (inked) Fx.burst(inked, { size: Math.max(40, inked.clientWidth * .62), swoosh: true });
    if (held) { const b = $('days').querySelector('[data-k="' + held + '"]'); if (b) b.focus(); }
    text($('year'), String(y)); Fx.pop($('month'), (m + 1) + '월');
    $('next').disabled = y === now.getFullYear() && m === now.getMonth();
    let streak = 0;
    for (const d = new Date(now); ; d.setDate(d.getDate() - 1)) {
      const e = days[keyOf(d)];
      if (e && e.c >= e.g) streak++; else if (keyOf(d) !== today) break;
    }
    Fx.pop($('count'), stamps + '개'); Fx.pop($('streak'), streak + '일');
    const [py, pm, pd] = picked.split('-').map(Number), e = day(picked);
    Fx.pop($('one').querySelector('h2'), pm + '월 ' + pd + '일 ' + names[new Date(py, pm - 1, pd).getDay()] + '요일' + (picked === today ? ', 오늘' : ''));
    text($('one').querySelector('p'), e.c >= e.g ? e.g + '잔을 다 마셨어요' : e.c ? e.g + '잔 중 ' + e.c + '잔 마셨어요' : '아직 기록이 없어요');
    $('cups').innerHTML = Array.from({ length: e.g }, (_, i) => '<svg width="32" height="32" style="--i:' + i + '"><use href="#cup-' + (i < e.c ? 'on' : 'off') + '"/></svg>').join('');
    fresh = '';             // 도장 찍는 움직임은 한 번만
  }

  // ---- 버튼
  $('sip').onclick = () => { const d = day(today); if (d.c >= d.g) location.hash = 'calendar'; else sip(1); };
  $('choose').onclick = (e) => { const b = e.target.closest('[data-use]'); if (b) use(b.dataset.use, true); };
  $('shelf').onclick = (e) => { const b = e.target.closest('[data-use]'); if (b) use(b.dataset.use, false); };
  $('undo').onclick = () => sip(-1);
  document.querySelectorAll('.less').forEach((b) => { b.onclick = () => aimFor(-1); });
  document.querySelectorAll('.more').forEach((b) => { b.onclick = () => aimFor(1); });
  document.querySelectorAll('[data-sex]').forEach((b) => { b.onclick = () => { choosing = true; draft = { sex: b.dataset.sex, goal: BASE[b.dataset.sex] }; draw(); }; });
  $('begin').onclick = () => { setGoal(draft.goal, draft.sex); choosing = false; location.hash = 'drink'; route(); };
  $('again').onclick = () => { choosing = true; draft = { ...me }; view = 'start'; scrollTo(0, 0); draw(); };
  const turn = (n) => { const d = new Date(shown.y, shown.m + n, 1); shown = { y: d.getFullYear(), m: d.getMonth() }; draw(); };
  $('prev').onclick = () => turn(-1);
  $('next').onclick = () => turn(1);
  $('days').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b && !b.disabled) { picked = b.dataset.k; draw(); } };
  addEventListener('hashchange', () => { if (view !== 'wait') { choosing = false; route(); } });
  // 자정이 지나면 새 물병으로
  const wake = () => { if (keyOf(midnight()) !== today) draw(); send(); };
  setInterval(wake, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  addEventListener('online', send);

  // ---- 시작: 이 기기에 기록이 있으면 바로, 없으면 계정을 잠깐 기다린다
  if (me) route();
  else { draw(); setTimeout(() => { if (view === 'wait') route(); }, window.claude ? 4000 : 0); }
  connect().catch(() => {});
}

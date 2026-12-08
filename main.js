// Page content and the keypad simulator. Edit the arrays below to change text.
{
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);

/* ---------- Title-deed cards ---------- */
const CARDS = [
  {"c": "var(--navy)", "k": "Controller", "t": "Arduino Mega 2560", "d": "The brain of the whole thing. It reads the keypad, button and sensors, runs the menus, and drives all three motors.", "rows": [["Board", "Elegoo Mega2560 R3"], ["Pins", "54 digital, 16 analog"]]},
  {"c": "var(--orange)", "k": "Player input", "t": "4 × 4 keypad", "d": "Type how much you want, # to confirm, * to delete, D to go back. A, B and C are Withdraw, Deposit and Pay.", "rows": [["Pins", "A4 to A11"]]},
  {"c": "var(--yellow)", "k": "Display", "t": "16 × 2 LCD", "d": "Shows the menu, whatever amount you're typing, and \"Take your cash!\" when it's done.", "rows": [["Mode", "Parallel, 4-bit"], ["Pins", "D11, D12, D22 to D25"]], "fc": "#2a2200"},
  {"c": "var(--red)", "k": "Player input", "t": "Pass GO button", "d": "Press it once and you get your $200 for passing GO. That's it.", "rows": [["Pin", "D10, internal pull-up"]]},
  {"c": "var(--pink)", "k": "Motion", "t": "28BYJ-48 steppers", "d": "Cheap little 5 V geared motors. One spins the carousel, one runs the lift, and one turns the roller.", "rows": [["Quantity", "3"]]},
  {"c": "var(--brown)", "k": "Motion", "t": "ULN2003 drivers", "d": "These switch the motor current whenever the Arduino tells them to. The motors get their power from a separate 5 V supply.", "rows": [["Quantity", "3, one per motor"], ["Ground", "Shared with Arduino"]]},
  {"c": "var(--sky)", "k": "Sensor", "t": "Magnetic home switch", "d": "There's a magnet on the carousel and a magnet sensor underneath. When they line up, the Arduino knows it's home, so every spin starts from the same spot.", "rows": [["Pin", "D35"]], "fc": "#0d2b3d"},
  {"c": "var(--sky)", "k": "Sensor", "t": "IR bill sensor", "d": "Sits at the exit and watches for bills, so the Arduino can count every one that actually comes out.", "rows": [["Pin", "D3"], ["Final model", "Being confirmed"]], "fc": "#0d2b3d"},
  {"c": "var(--gp)", "k": "Mechanism", "t": "Carousel", "d": "Seven compartments that slide onto a hub with dovetails, one for each kind of bill. You load them by hand.", "rows": [["Capacity", "45 bills each (target)"]]},
  {"c": "var(--gp)", "k": "Mechanism", "t": "Lift cradle", "d": "Holds the output roller. It pushes the roller up through a slot in the bottom of the compartment to reach the bills, then drops it back down before the carousel spins.", "rows": [["Drive", "Rack and pinion"]]},
  {"c": "var(--gp)", "k": "Mechanism", "t": "Output roller", "d": "Rubber O-rings grip the bottom bill and push it out. The goal is exactly one bill every time.", "rows": []},
  {"c": "#3b4a43", "k": "Power", "t": "5 V power bank", "d": "Powers the motor rail on the breadboard. Its ground connects to the Arduino's ground, otherwise the drivers just ignore everything.", "rows": [["Powers", "The three motor drivers"]]},
];
const CUT = [
  {"k": "Intake", "t": "Colour sensor", "d": "APDS9960. The idea was to read each bill's colour to figure out what it's worth."},
  {"k": "Intake", "t": "Input roller", "d": "Would've pulled your bills into the machine."},
  {"k": "Intake", "t": "Input IR sensor", "d": "Would've spotted each bill coming in."},
  {"k": "Electrical", "t": "I/O expander", "d": "Didn't need it anymore once we switched to the Mega."},
  {"k": "Feedback", "t": "Speaker", "d": "Got cut pretty early on."},
];
const rows = r => r.length ? `<ul class="rows">${r.map(([a,b]) => `<li><span>${esc(a)}</span><i></i><b>${esc(b)}</b></li>`).join('')}</ul>` : '';
$('cards').innerHTML = CARDS.map(x => `<div class="pc rv" style="--c:${x.c};${x.fc?'--fc:'+x.fc:''}"><div class="band-c"><small>${esc(x.k)}</small><h3>${esc(x.t)}</h3></div><div class="body"><p>${esc(x.d)}</p>${rows(x.rows)}</div></div>`).join('');
$('cut').innerHTML = CUT.map(x => `<div class="pc mort rv"><div class="band-c"><small>${esc(x.k)}</small><h3>${esc(x.t)}</h3></div><div class="body"><p>${esc(x.d)}</p><span class="stamp">Mortgaged</span></div></div>`).join('');

/* ---------- Photos: drop files with these names into images/ ---------- */
const PHOTOS = [
  {f:'final-build', cap:'The finished banker'},
  {f:'control-panel', cap:'Keypad, LCD and Pass GO button'},
  {f:'carousel', cap:'Carousel and compartments'},
  {f:'lift-cradle', cap:'Lift cradle and output roller'},
  {f:'wiring', cap:'Wiring and breadboard'},
  {f:'electronics', cap:'Arduino Mega and motor drivers'},
  {f:'team', cap:'The team'},
  {f:'cad-assembly', cap:'CAD: full planned assembly'},
  {f:'cad-lift', cap:'CAD: lift mechanism'},
];
// Each slot stays hidden until its photo loads, so missing photos leave no empty boxes.
$('gal').innerHTML = PHOTOS.map((p,i) => `<figure class="ph rv" data-i="${i}" hidden><div class="img"></div><figcaption>${esc(p.cap)}</figcaption></figure>`).join('');
document.querySelectorAll('.ph').forEach(fig => {
  const p = PHOTOS[+fig.dataset.i];
  const tryExt = (exts) => {
    if (!exts.length) return;
    const im = new Image();
    im.alt = p.cap; im.decoding = 'async';
    im.onload = () => { fig.querySelector('.img').appendChild(im); fig.classList.add('has'); fig.hidden = false; };
    im.onerror = () => tryExt(exts.slice(1));
    im.src = `images/${p.f}.${exts[0]}`;
  };
  fig.load = () => tryExt(['jpg','png','webp']);
  fig.addEventListener('click', () => {
    const im = fig.querySelector('img'); if (!im) return;
    $('lbImg').src = im.src; $('lbImg').alt = p.cap; $('lbCap').textContent = p.cap; $('lb').hidden = false; $('lbX').focus();
  });
});
const galObs = new IntersectionObserver(es => {
  if (!es[0].isIntersecting) return;
  galObs.disconnect();
  document.querySelectorAll('.ph').forEach(f => f.load());
}, {rootMargin:'1500px 0px'});
galObs.observe($('gallery'));
const closeLb = () => { $('lb').hidden = true; };
$('lbX').addEventListener('click', closeLb);
$('lb').addEventListener('click', e => { if (e.target === $('lb')) closeLb(); });

/* ---------- Team ---------- */
const TOKENS = {hat:'Top hat', car:'Car', boot:'Boot', dog:'Dog', ship:'Battleship', thimble:'Thimble', iron:'Iron', barrow:'Wheelbarrow'};
const TEAM = [
  {"name": "Aung", "role": "Backend logic", "work": "Change-making and the bank ledger (which bills to pay and how many are left), plus the Pass GO button and motor code.", "token": "iron"},
  {"name": "Minh", "role": "Player interface", "work": "Keypad and LCD drivers, the menu screens you can try up above, motor code and wiring.", "token": "barrow"},
  {"name": "Osy", "role": "Motors and validation", "work": "Testing the motors and picking the drivers, wiring, testing the cradle, plus 3D printing and validation.", "token": "car"},
  {"name": "Milo", "role": "Concept and prototyping", "work": "Conceptual design, 3D mock-ups, prototyping, and the design for raising the output motor.", "token": "hat"},
  {"name": "Zen", "role": "Electrical integration", "work": "Tested and picked the sensors.", "token": "boot"},
  {"name": "Felix", "role": "Software lead and testing", "work": "Code reviews, unit tests, the automatic build checks on GitHub, and the pin maps.", "token": "thimble"},
  {"name": "Crystal", "role": "CAD and casing", "work": "3D modelling the machine and its casing, plus the poster design.", "token": "ship"},
  {"name": "Kaitlyn", "role": "CAD and casing", "work": "3D modelling the machine and its casing, the gated carousel design, and the final prints.", "token": "dog"},
];
const tokenOf = name => TEAM.find(m => m.name === name)?.token;
const miniToken = name => { const t = tokenOf(name); return t ? `<i class="mt" title="${esc(name)}: ${esc(TOKENS[t])}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#t-${t}"/></svg></i>` : ''; };
// Who worked on what: <div data-who="Zen Minh"> gets each person's token and name.
document.querySelectorAll('[data-who]').forEach(el => {
  el.innerHTML = el.dataset.who.split(/\s+/).filter(Boolean).map(n => `<span>${miniToken(n)}${esc(n)}</span>`).join('');
});
document.querySelectorAll('[data-tok]').forEach(el => { el.innerHTML = miniToken(el.dataset.tok); });
$('teamGrid').innerHTML = TEAM.map(m => `<div class="mem rv"><div class="tk" title="${esc(TOKENS[m.token])}"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#t-${esc(m.token)}"/></svg></div><div><h3>${esc(m.name)}</h3><div class="role">${esc(m.role)}</div><p>${esc(m.work)}</p><div class="tkn">Token: ${esc(TOKENS[m.token])}</div></div></div>`).join('');

/* ---------- Scroll reveal and nav highlight ---------- */
const rvObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rvObs.unobserve(e.target); } }), {rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.rv').forEach(el => rvObs.observe(el));
const navLinks = [...document.querySelectorAll('.links a')];
const navObs = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  navLinks.forEach(a => {
    const on = a.getAttribute('href') === '#' + e.target.id;
    a.classList.toggle('on', on);
    if (on && a.parentElement.scrollWidth > a.parentElement.clientWidth) a.parentElement.scrollTo({left: a.offsetLeft - 40, behavior: 'smooth'});
  });
}), {rootMargin:'-45% 0px -50% 0px'});
document.querySelectorAll('section[id]').forEach(s => navObs.observe(s));

/* ---------- Keypad simulator (mirrors the menu text in lib/app/PlayerInterface.cpp) ---------- */
const VALS = [1,5,10,20,50,100,500];
const BILL = ['#f6f3ea','#f4b3cc','#f6e27a','#a7d9a2','#9cc2ec','#e9d6ab','#f5b06f'];
const CAP = 45, MAXD = 4, N = 7;
let stock = Array(N).fill(CAP), screen = 'menu', digits = '', busy = false, ringDeg = 0, timer = null, simOn = false;

const lcdEl = $('lcd');
const show = (a, b='') => {
  const fit = s => (s + ' '.repeat(16)).slice(0, 16);
  lcdEl.innerHTML = [...fit(a) + fit(b)].map(ch => `<span>${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('');
  lcdEl.setAttribute('aria-label', `${a.trim()} ${b.trim()}`);
};
const menu = () => { screen = 'menu'; digits = ''; show('A:Withdraw B:Dep', 'C:Pay  GO=$200'); };
const typing = () => { screen = 'typing'; show(`Withdraw $${digits || '_'}`, '#=OK *=Del D=Bk'); };
const message = (a, b, ms, next) => { screen = 'msg'; show(a, b); clearTimeout(timer); timer = setTimeout(next, ms); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function makeChange(amount) {
  let best = Infinity, bestC = null; const c = Array(N).fill(0);
  (function dfs(i, rem, used) {
    if (rem === 0) { if (used < best) { best = used; bestC = c.slice(); } return; }
    if (i < 0 || used + Math.ceil(rem / VALS[i]) >= best) return;
    for (let k = Math.min(stock[i], Math.floor(rem / VALS[i])); k >= 0; k--) { c[i] = k; dfs(i - 1, rem - k * VALS[i], used + k); }
    c[i] = 0;
  })(N - 1, amount, 0);
  return bestC;
}

// Carousel dial
const dial = $('dial'), cx = 160, cy = 160, R = 150, r0 = 60, step = 360 / N;
const pt = (deg, rad) => [cx + rad * Math.cos(deg * Math.PI / 180), cy + rad * Math.sin(deg * Math.PI / 180)];
const sector = i => {
  const a0 = -90 + (i - .5) * step + 1.2, a1 = -90 + (i + .5) * step - 1.2;
  const [x0,y0] = pt(a0,R), [x1,y1] = pt(a1,R), [x2,y2] = pt(a1,r0), [x3,y3] = pt(a0,r0);
  const [tx,ty] = pt(-90 + i * step, 108);
  return `<path d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z" fill="${BILL[i]}" stroke="#0b3d26" stroke-width="2"/><text x="${tx}" y="${ty + 7}" text-anchor="middle" font-family="League Spartan,sans-serif" font-weight="800" font-size="21" fill="#1d1d1d">$${VALS[i]}</text>`;
};
dial.innerHTML = `<g id="ring">${Array.from({length:N}, (_, i) => sector(i)).join('')}<circle cx="${cx}" cy="${cy}" r="${r0 - 6}" fill="url(#chrome)" stroke="#59616a" stroke-width="2"/><circle cx="${pt(-90 - step/2, R - 8)[0]}" cy="${pt(-90 - step/2, R - 8)[1]}" r="6" fill="#59616a"><title>Home magnet</title></circle></g>
<path d="M146 336L174 336L160 316Z" fill="#f2d06b" stroke="#7a5a10" stroke-width="2"/>
<text x="160" y="356" text-anchor="middle" fill="#cfe8d7" font-family="Inter,sans-serif" font-size="15" font-weight="600">Output roller</text>
<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="League Spartan,sans-serif" font-weight="800" font-size="17" fill="#2b3036">BANK</text>`;
const ring = $('ring');
const turnTo = i => {
  const target = 180 - i * step;
  let d = ((target - ringDeg) % 360 + 540) % 360 - 180;
  ringDeg += d; ring.style.transform = `rotate(${ringDeg}deg)`;
  return Math.abs(d) > 1;
};

const stockEl = $('stock');
const drawStock = () => {
  stockEl.innerHTML = VALS.map((v, i) => `<div><i><b style="--k:${BILL[i]};height:${stock[i] / CAP * 100}%"></b></i>$${v}<br>${stock[i]} left</div>`).join('');
};
drawStock();

async function payOut(amount, line1, line2, done1, done2) {
  if (stock.reduce((s, n, i) => s + n * VALS[i], 0) < amount) return message('Not enough bills', 'in the bank', 1800, menu);
  const plan = makeChange(amount);
  if (!plan) return message('Not enough bills', 'in the bank', 1800, menu);
  busy = true; screen = 'busy'; show(line1, line2);
  const notes = $('notes'); notes.innerHTML = ''; $('sum').textContent = 'Dispensing…';
  const total = plan.reduce((a, b) => a + b, 0);
  const per = Math.max(70, Math.min(320, 5200 / total));
  let shown = 0;
  for (let i = N - 1; i >= 0; i--) {
    if (!plan[i]) continue;
    if (turnTo(i)) await sleep(650);
    for (let k = 0; k < plan[i]; k++) {
      stock[i]--; drawStock();
      const b = document.createElement('div');
      b.className = 'bill'; b.style.background = BILL[i]; b.style.top = `${Math.min(shown, 9) * 9}px`; b.textContent = `$${VALS[i]}`;
      if (notes.children.length >= 10) notes.firstChild.remove(), [...notes.children].forEach((n, j) => n.style.top = `${j * 9}px`);
      notes.appendChild(b); shown++;
      await sleep(per);
    }
  }
  const parts = plan.map((n, i) => n ? `${n} × $${VALS[i]}` : '').filter(Boolean).reverse();
  $('sum').textContent = `${parts.join(' + ')} = $${amount} · ${total} bill${total > 1 ? 's' : ''}`;
  busy = false;
  message(done1, done2, 2600, menu);
}

function press(key) {
  if (busy) return;
  const btn = [...$('pad').children].find(b => b.dataset.k === key);
  if (btn) { btn.classList.add('hit'); setTimeout(() => btn.classList.remove('hit'), 120); }
  if (screen === 'menu') {
    if (key === 'A') { digits = ''; typing(); }
  } else if (screen === 'typing') {
    if (/\d/.test(key)) { if (digits.length < MAXD && !(digits === '' && key === '0')) digits += key; typing(); }
    else if (key === '*') { digits = digits.slice(0, -1); typing(); }
    else if (key === 'D') menu();
    else if (key === '#') {
      if (!digits) message('Enter an amount', '', 1200, typing);
      else { screen = 'confirm'; show(`Withdraw $${digits}?`, '#=Yes  D=No'); }
    }
  } else if (screen === 'confirm') {
    if (key === '#') { const amt = +digits; payOut(amt, 'Dispensing...', '', `Paid out $${amt}`, 'Take your cash!'); }
    else if (key === 'D') menu();
  }
}
$('pad').innerHTML = ['1','2','3','A','4','5','6','B','7','8','9','C','*','0','#','D']
  .map(k => `<button type="button" data-k="${k}" class="${/[A-D]/.test(k) ? 'l' : /[*#]/.test(k) ? 's' : ''}" aria-label="Key ${k}">${k}</button>`).join('');
$('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); });
$('go').addEventListener('click', () => { if (!busy && screen === 'menu') payOut(200, 'PASS GO!', 'Collect $200', 'PASS GO!', 'Take your $200'); });
$('refill').addEventListener('click', () => { if (busy) return; stock = Array(N).fill(CAP); drawStock(); $('notes').innerHTML = ''; $('sum').textContent = 'Bank refilled: 45 of each bill.'; });
const simObs = new IntersectionObserver(es => { simOn = es[0].isIntersecting; }, {threshold:.25});
simObs.observe($('try'));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('lb').hidden) return closeLb();
  if (!simOn || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
  const map = {Enter:'#', Backspace:'*', Escape:'D'};
  const k = map[e.key] || (/^[0-9#*]$/.test(e.key) ? e.key : /^[abcd]$/i.test(e.key) ? e.key.toUpperCase() : null);
  if (k) { e.preventDefault(); press(k); }
  else if (e.key.toLowerCase() === 'g') $('go').click();
});
show(' MONOPOLY BANK', '  Starting...');
setTimeout(menu, 1400);
}

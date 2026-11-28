const ID = {
  uiKitPage: '0:1', screensPage: '3:2', home: '10:274', desk: '24:16682',
  AppHeader: '7:316', PageHeader: '7:345', SideMenu: '23:5835', TextField: '6:63', Button: '5:90',
  Alert: '6:175', Badge: '5:113', ListItem: '7:368', CardLink: '7:384', Timer: '6:140', Segmented: '5:149',
  RetroBadge: '23:995', PasswordField: '29:5154', Tabs: '29:5179', Dialog: '29:5190', Card: '29:5213',
  EmptyState: '29:5216', Skeleton: '29:5227', SectionTitle: '29:5249', Construction: '29:5302',
};
const ICON = { logIn: '4:249', mail: '4:278', rotate: '4:172', flag: '4:160', listChecks: '4:115', bookOpen: '4:128', shuffle: '4:181', clipboard: '4:191', fileText: '4:150', scan: '4:235', history: '4:242', heart: '4:65' };
const VID = { text: 'VariableID:3:10', text2: 'VariableID:3:11', link: 'VariableID:3:15', surface: 'VariableID:3:6', surface2: 'VariableID:3:7', frame: 'VariableID:21:276', menu: 'VariableID:21:274', btnFace: 'VariableID:21:279', hr: 'VariableID:21:284', bg: 'VariableID:3:5' };
const NEW_SECTIONS = ['6 · Account: Sign in → Reset · Favourites · History · Essays', '7 · Reading mock test & system states', '8 · Desktop 1024 · more screens'];
const log = [];
const V = {};
const S = {};
const C = {};

const paint = (k) => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', V[k]);
async function txt(str, style, color = 'text') {
  const t = figma.createText();
  await t.setTextStyleIdAsync(S[style].id);
  t.characters = str;
  t.fills = [paint(color)];
  return t;
}
function al(dir, name, gap = 0) {
  const f = figma.createAutoLayout(dir, { name, itemSpacing: gap });
  f.fills = [];
  return f;
}
function add(parent, child, fillW = true) {
  parent.appendChild(child);
  if (fillW) child.layoutSizingHorizontal = 'FILL';
  return child;
}
function wrap(parent, t) {
  parent.appendChild(t);
  t.layoutSizingHorizontal = 'FILL';
  t.textAutoResize = 'HEIGHT';
  return t;
}
function setP(inst, map) {
  const props = inst.componentProperties;
  const out = {};
  for (const [k, v] of Object.entries(map)) {
    const key = Object.keys(props).find((p) => p === k || p.split('#')[0] === k);
    if (key) out[key] = v;
  }
  if (Object.keys(out).length) inst.setProperties(out);
  return inst;
}
function setFirstText(inst, value) {
  const key = Object.keys(inst.componentProperties).find((k) => inst.componentProperties[k].type === 'TEXT');
  if (key) inst.setProperties({ [key]: value });
  return inst;
}
function pick(set, want) {
  return set.children.find((c) => Object.entries(want).every(([k, v]) => c.name.split(', ').includes(`${k}=${v}`))) || set.defaultVariant;
}
const make = (k, want) => (C[k].type === 'COMPONENT_SET' ? pick(C[k], want || {}) : C[k]).createInstance();
function recolor(inst, k) {
  for (const n of inst.findAll((n) => 'strokes' in n && n.strokes.length > 0)) n.strokes = [paint(k)];
}
function boxFrame(name, gap = 16, pad = 16) {
  const f = al('VERTICAL', name, gap);
  f.paddingTop = f.paddingBottom = f.paddingLeft = f.paddingRight = pad;
  f.fills = [paint('surface')];
  f.strokes = [paint('frame')];
  f.strokeWeight = 2;
  return f;
}
function button(variant, label, icon) {
  const b = make('Button', { Variant: variant, State: 'Default' });
  setP(b, { Label: label, 'Show icon': !!icon });
  if (icon) setP(b, { Icon: icon });
  return b;
}
function pageHeader(c, title, sub, back = true) {
  return add(c, setP(make('PageHeader'), { Title: title, Subtitle: sub, 'Show back': back }));
}
async function link(parent, str) {
  const t = await txt(str, 'Body/Semibold', 'link');
  t.textDecoration = 'UNDERLINE';
  parent.appendChild(t);
  return t;
}
async function loadFontsOf(t) {
  await Promise.all(t.getRangeAllFontNames(0, t.characters.length).map((f) => figma.loadFontAsync(f)));
}

function mobile(name, active) {
  const f = figma.createAutoLayout('VERTICAL', { name });
  f.fills = [paint('bg')];
  f.resize(390, 844);
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'FIXED';
  f.minHeight = 844;
  f.clipsContent = true;
  add(f, make('AppHeader'));
  const c = al('VERTICAL', 'content', 20);
  c.paddingTop = 20;
  c.paddingLeft = c.paddingRight = 16;
  c.paddingBottom = 40;
  add(f, c);
  if (active) add(c, make('SideMenu', { Layout: 'Mobile', Active: active }));
  return { f, c };
}
function withDialog(f, title, desc, cancel, confirm) {
  const ov = figma.createRectangle();
  ov.name = 'backdrop 50%';
  f.appendChild(ov);
  ov.layoutPositioning = 'ABSOLUTE';
  ov.resize(f.width, f.height);
  ov.x = 0;
  ov.y = 0;
  ov.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.5 }];
  ov.constraints = { horizontal: 'STRETCH', vertical: 'STRETCH' };
  const d = setP(make('Dialog'), { Title: title, Description: desc });
  f.appendChild(d);
  d.layoutPositioning = 'ABSOLUTE';
  d.x = Math.round((f.width - d.width) / 2);
  d.y = Math.round(Math.min(320, (f.height - d.height) / 2));
  const btns = d.findAll((n) => n.type === 'INSTANCE' && n.mainComponent && n.mainComponent.parent && n.mainComponent.parent.id === ID.Button);
  if (btns[0]) setP(btns[0], { Label: cancel, Variant: 'Secondary' });
  if (btns[1]) setP(btns[1], { Label: confirm, Variant: 'Danger' });
  return d;
}

async function buildSignIn(c) {
  pageHeader(c, 'Кіру', 'Прогресс пен эсселер барлық құрылғыда сақталады.');
  add(c, setP(make('Alert', { Tone: 'Info' }), { Title: 'Демо режим', Text: 'Аккаунттар тек осы браузерде сақталады, құпиясөз шифрланған түрде.' }));
  const form = add(c, boxFrame('form'));
  add(form, setP(make('TextField', { State: 'Default' }), { Label: 'Email', Value: 'aru@mail.kz' }));
  add(form, setP(make('PasswordField'), { Label: 'Құпиясөз', Hint: 'Кемінде 8 таңба' }));
  add(form, button('Primary', 'Кіру', ICON.logIn));
  const foot = add(c, al('VERTICAL', 'footer', 8));
  await link(foot, 'Құпиясөзді ұмыттыңыз ба?');
  const row = add(foot, al('HORIZONTAL', 'sign up', 6));
  row.appendChild(await txt('Аккаунтыңыз жоқ па?', 'Body/Regular'));
  await link(row, 'Тіркелу');
}
async function buildReset(c, sent) {
  pageHeader(c, 'Құпиясөзді қалпына келтіру', 'Email-ді енгізіңіз, біз жаңа құпиясөз орнату сілтемесін жібереміз.');
  if (sent) {
    add(c, setP(make('Alert', { Tone: 'Success' }), { Title: 'Сұраныс қабылданды', Text: 'Демо режимде хат жіберілмейді. Құпиясөзді ұмытсаңыз, жаңа аккаунт ашыңыз.' }));
  } else {
    const form = add(c, boxFrame('form'));
    add(form, setP(make('TextField', { State: 'Focus' }), { Label: 'Email', Value: 'aru@mail.kz' }));
    add(form, button('Primary', 'Сілтеме жіберу', ICON.mail));
  }
  await link(c, 'Кіру бетіне оралу');
}
function emptyState(c, title, text, action, icon) {
  const e = add(c, setP(make('EmptyState'), { Title: title, Text: text, 'Show action': !!action }));
  if (icon) setP(e, { Icon: icon });
  const b = e.findOne((n) => n.type === 'INSTANCE' && n.mainComponent && n.mainComponent.parent && n.mainComponent.parent.id === ID.Button);
  if (b && action) setP(b, { Label: action });
  return e;
}
function listCard(c, items) {
  const box = add(c, boxFrame('list', 0, 4));
  for (const it of items) {
    const li = add(box, make('ListItem'));
    setP(li, { Title: it.title, Subtitle: it.sub, Number: it.n || '1', 'Show badge': !!it.badge, 'Show favourite': !!it.fav, 'Show chevron': !it.fav });
    if (it.badge) {
      const b = li.findOne((n) => n.type === 'INSTANCE' && n.mainComponent && n.mainComponent.parent && n.mainComponent.parent.id === ID.Badge);
      if (b) setP(b, { Label: it.badge, Tone: it.tone || 'Neutral' });
    }
  }
  return box;
}
async function statCards(c, a, b) {
  const row = add(c, al('HORIZONTAL', 'stats', 12));
  for (const [label, value] of [a, b]) {
    const card = add(row, boxFrame('stat', 4));
    wrap(card, await txt(label, 'Label/Caption', 'text2'));
    wrap(card, await txt(value, 'Heading/H1'));
  }
}
async function buildHistory(c) {
  pageHeader(c, 'Нәтижелер тарихы', 'Тесттер мен сынақтардың соңғы нәтижелері');
  await statCards(c, ['Әрекеттер', '12'], ['Орташа нәтиже', '71%']);
  const box = add(c, boxFrame('attempts', 0, 4));
  const rows = [
    [ICON.listChecks, 'Present Perfect', 'Сабақ тесті · 27 қар., 14:20', '5 / 5', 'Success'],
    [ICON.bookOpen, 'Gardens in the Sky', 'Reading мәтіні · 26 қар., 19:05', '10 / 14', 'Primary'],
    [ICON.shuffle, 'Кездейсоқ сұрақтар', 'Кездейсоқ сұрақтар · 25 қар., 21:40', '4 / 10', 'Neutral'],
    [ICON.clipboard, 'Сынақ тесті 1', 'Сынақ тесті · 24 қар. · шамамен band 6.5', '29 / 40', 'Primary'],
  ];
  for (let i = 0; i < rows.length; i++) {
    const [icon, title, sub, score, tone] = rows[i];
    const r = add(box, al('HORIZONTAL', 'attempt', 12));
    r.paddingTop = r.paddingBottom = r.paddingLeft = r.paddingRight = 12;
    r.counterAxisAlignItems = 'CENTER';
    if (i < rows.length - 1) {
      r.strokes = [paint('hr')];
      r.strokeTopWeight = 0;
      r.strokeLeftWeight = 0;
      r.strokeRightWeight = 0;
      r.strokeBottomWeight = 1;
    }
    const ib = al('HORIZONTAL', 'icon', 0);
    ib.primaryAxisAlignItems = 'CENTER';
    ib.counterAxisAlignItems = 'CENTER';
    ib.fills = [paint('surface2')];
    r.appendChild(ib);
    ib.layoutSizingHorizontal = 'FIXED';
    ib.layoutSizingVertical = 'FIXED';
    ib.resize(40, 40);
    const ic = (await figma.getNodeByIdAsync(icon)).createInstance();
    ic.resize(20, 20);
    recolor(ic, 'text2');
    ib.appendChild(ic);
    const col = add(r, al('VERTICAL', 'text', 2));
    wrap(col, await txt(title, 'Body/Semibold'));
    wrap(col, await txt(sub, 'Body/Small', 'text2'));
    r.appendChild(setP(make('Badge', { Tone: tone }), { Label: score }));
  }
}
function buildEssays(c) {
  pageHeader(c, 'Менің эсселерім', 'Черновиктер мен тексерілген жауаптар');
  listCard(c, [
    { title: 'Task 2 · Opinion', sub: '286 сөз · 27 қар., 18:05', badge: 'Тексерілді', tone: 'Success', n: '1' },
    { title: 'Task 1 · Pie charts', sub: '174 сөз · 26 қар., 20:12', badge: 'Тексерілді', tone: 'Success', n: '2' },
    { title: 'Task 2 · Advantages and disadvantages', sub: '96 сөз · 25 қар., 16:48', badge: 'Черновик', tone: 'Neutral', n: '3' },
  ]);
}
function buildFavList(c) {
  pageHeader(c, 'Таңдаулылар', 'Сақталған сабақтар, мәтіндер және тапсырмалар');
  listCard(c, [
    { title: 'Present Perfect', sub: 'Сабақ · Грамматика', fav: true, n: '1' },
    { title: 'Passive voice: form and use', sub: 'Сабақ · Грамматика', fav: true, n: '2' },
    { title: 'Gardens in the Sky', sub: 'Мәтін · Reading', fav: true, n: '3' },
    { title: 'Task 2: question types and essay structure', sub: 'Сабақ · Writing', fav: true, n: '4' },
  ]);
}
async function buildMock(c) {
  pageHeader(c, 'Сынақ тесті 1', 'Үш мәтін, 40 сұрақ және 60 минут, нағыз емтихандағыдай.');
  const bar = add(c, al('HORIZONTAL', 'sticky test bar', 12));
  bar.paddingTop = bar.paddingBottom = bar.paddingLeft = bar.paddingRight = 8;
  bar.counterAxisAlignItems = 'CENTER';
  bar.primaryAxisAlignItems = 'SPACE_BETWEEN';
  bar.fills = [paint('menu')];
  bar.strokes = [paint('frame')];
  bar.strokeWeight = 2;
  const timer = make('Timer');
  setFirstText(timer, '42:15');
  bar.appendChild(timer);
  bar.appendChild(await txt('12 / 40', 'Body/Semibold'));
  bar.appendChild(button('Ghost', 'Тестті аяқтау', ICON.flag));
  const seg = add(c, al('HORIZONTAL', 'Segmented · parts', 4));
  seg.paddingTop = seg.paddingBottom = seg.paddingLeft = seg.paddingRight = 4;
  seg.fills = [paint('btnFace')];
  seg.strokes = [paint('frame')];
  seg.strokeWeight = 2;
  const segSet = C.Segmented;
  const on = segSet.children.find((v) => /=(selected|checked|on|true)/i.test(v.name)) || segSet.children[segSet.children.length - 1];
  const off = segSet.children.find((v) => v !== on) || on;
  [[on, '1-бөлім'], [off, '2-бөлім'], [off, '3-бөлім']].forEach(([v, label]) => add(seg, setFirstText(v.createInstance(), label)));
  const tabs = add(c, make('Tabs'));
  const tabItems = tabs.children.filter((n) => n.type === 'INSTANCE');
  if (tabItems[0]) setP(tabItems[0], { Label: 'Мәтін' });
  if (tabItems[1]) setP(tabItems[1], { Label: 'Сұрақтар · 4/13' });
  if (tabItems[2]) tabItems[2].visible = false;
  const passage = add(c, boxFrame('passage (lang=en)', 12));
  wrap(passage, await txt('Two Wheels: A Short History of the Bicycle', 'Heading/H2'));
  const paras = [
    ['A', 'Today the bicycle seems such a simple machine that it is easy to assume it has always existed in its present form. In fact, the bicycle took most of the nineteenth century to develop, and many of the designs that came before the modern version were uncomfortable, impractical or even dangerous.'],
    ['B', 'The earliest ancestor of the bicycle appeared in Germany in 1817. Known as the running machine, it consisted of two wheels of equal size joined by a wooden frame, with a simple handlebar for steering. It had no pedals: riders sat on the frame and pushed themselves along the ground with their feet.'],
  ];
  for (const [l, body] of paras) {
    const row = add(passage, al('HORIZONTAL', 'paragraph ' + l, 8));
    row.appendChild(await txt(l, 'Body/Semibold'));
    const t = await txt(body, 'Reading/Body');
    row.appendChild(t);
    t.layoutSizingHorizontal = 'FILL';
    t.textAutoResize = 'HEIGHT';
  }
}
async function buildNotFound(c) {
  emptyState(c, '404 · Бет табылмады', 'Сілтеме қате болуы мүмкін немесе бет жойылған.', 'Басты бетке оралу', ICON.scan);
  const row = add(c, al('HORIZONTAL', 'construction', 0));
  row.primaryAxisAlignItems = 'CENTER';
  row.appendChild(make('Construction'));
}
function buildLoading(c) {
  pageHeader(c, 'Грамматика', 'Академиялық жазылымға қажетті грамматика');
  add(c, make('Skeleton'));
  add(c, make('Skeleton'));
  add(c, make('Skeleton'));
}
function buildErrors(c) {
  pageHeader(c, 'Reading', 'Мәтіндер, сұрақ түрлері және оқу стратегиялары');
  add(c, setP(make('Alert', { Tone: 'Warning' }), { Title: 'Интернет байланысы жоқ', Text: 'Бұрын ашылған сабақтар қолжетімді. Нәтижелер желі қосылғанда сақталады.' }));
  add(c, setP(make('Alert', { Tone: 'Error' }), { Title: 'Бірдеңе дұрыс болмады', Text: 'Деректерді жүктеу мүмкін болмады. Интернет байланысын тексеріп, қайталап көріңіз.' }));
  c.appendChild(button('Secondary', 'Қайталау', ICON.rotate));
}
function buildAbout(c) {
  pageHeader(c, 'Жоба туралы', 'R&W Prep · IELTS Academic Reading және Writing');
  add(c, setP(make('Card'), { Title: 'Жоба туралы', Text: 'R&W Prep — IELTS Academic Reading және Writing бөлімдеріне дайындалуға арналған оқу жобасы. Мұнда грамматика сабақтары, Writing тапсырмалары, Reading мәтіндері және сынақ тесті бар.' }));
  add(c, setP(make('Card'), { Title: 'Құпиялылық', Text: 'Аккаунтсыз барлық деректер (таңдаулылар, нәтижелер, эсселер) тек осы браузерде сақталады. Тіркелсеңіз, олар аккаунтыңызға көшіріледі және оларды тек сіз көресіз.' }));
  add(c, setP(make('Card'), { Title: 'Байланыс', Text: 'Бұл — университеттік оқу жобасы (UX/UI Design, Lab 10–12). Сұрақтар мен ұсыныстарды курс оқытушысы арқылы жіберіңіз.' }));
}

async function step(name, fn) {
  try {
    await fn();
    log.push('✓ ' + name);
  } catch (e) {
    log.push('✗ ' + name + ': ' + (e && e.message ? e.message : e));
  }
}

async function main() {
  for (const [k, id] of Object.entries(VID)) {
    V[k] = await figma.variables.getVariableByIdAsync(id);
    if (!V[k]) throw new Error('variable missing: ' + k);
  }
  for (const s of await figma.getLocalTextStylesAsync()) {
    S[s.name] = s;
    await figma.loadFontAsync(s.fontName);
  }
  for (const k of Object.keys(ID)) {
    if (/Page$|^home$|^desk$/.test(k)) continue;
    C[k] = await figma.getNodeByIdAsync(ID[k]);
    if (!C[k]) throw new Error('component missing: ' + k + ' ' + ID[k]);
  }
  const page = await figma.getNodeByIdAsync(ID.screensPage);
  await figma.setCurrentPageAsync(page);
  for (const s of page.children.filter((n) => NEW_SECTIONS.includes(n.name))) s.remove();

  await step('CardLink: retro badge slot', async () => {
    const main = C.CardLink;
    if (main.findOne((n) => n.name === 'retro badge')) return;
    const title = main.findOne((n) => n.type === 'TEXT' && n.componentPropertyReferences && n.componentPropertyReferences.characters && n.componentPropertyReferences.characters.startsWith('Title'));
    if (!title || title.parent.layoutMode !== 'VERTICAL') throw new Error('title column not found');
    const b = make('RetroBadge', { Kind: 'HOT' });
    b.name = 'retro badge';
    title.parent.insertChild(title.parent.children.indexOf(title) + 1, b);
    const key = main.addComponentProperty('Show retro badge', 'BOOLEAN', false);
    b.componentPropertyReferences = { visible: key };
  });

  const home = await figma.getNodeByIdAsync(ID.home);
  const desk = await figma.getNodeByIdAsync(ID.desk);

  await step('Home: HOT / FREE / NEW badges on cards', async () => {
    for (const root of [home, desk]) {
      for (const inst of root.findAll((n) => n.type === 'INSTANCE' && n.mainComponent && n.mainComponent.id === ID.CardLink)) {
        const title = Object.entries(inst.componentProperties).find(([k]) => k.startsWith('Title'));
        const t = title ? String(title[1].value) : '';
        const kind = t === 'Reading' ? 'HOT' : t.includes('Кездейсоқ') ? 'FREE' : t.includes('Сынақ') ? 'NEW' : null;
        if (!kind) continue;
        setP(inst, { 'Show retro badge': true });
        const b = inst.findOne((n) => n.type === 'INSTANCE' && n.name === 'retro badge');
        if (b) setP(b, { Kind: kind });
      }
    }
  });

  await step('Home: pixel-star section titles', async () => {
    for (const root of [home, desk]) {
      const holders = root.findAll((n) => (n.name === 'content' || n.name === 'main') && n.type === 'FRAME');
      for (const h of holders) {
        for (const fr of h.children) {
          if (fr.type !== 'FRAME' || fr.layoutMode !== 'VERTICAL' || !fr.children.length) continue;
          const first = fr.children[0];
          if (first.type !== 'TEXT' || first.textStyleId !== S['Heading/H2'].id) continue;
          const st = setP(make('SectionTitle'), { Title: first.characters });
          fr.insertChild(0, st);
          st.layoutSizingHorizontal = 'FILL';
          first.remove();
        }
      }
    }
  });

  await step('Home: centred hero', async () => {
    for (const root of [home, desk]) {
      for (const hero of root.findAll((n) => n.type === 'FRAME' && n.name === 'hero')) {
        hero.counterAxisAlignItems = 'CENTER';
        for (const t of hero.findAll((n) => n.type === 'TEXT')) {
          await loadFontsOf(t);
          t.textAlignHorizontal = 'CENTER';
        }
      }
    }
  });

  await step('Mobile screens: full height instead of 844 cut', async () => {
    for (const sec of page.children.filter((n) => n.type === 'SECTION')) {
      for (const fr of sec.children) {
        if (fr.type !== 'FRAME' || Math.round(fr.width) !== 390) continue;
        const c = fr.children.find((k) => k.name === 'content');
        if (!c) continue;
        fr.resizeWithoutConstraints(390, Math.max(844, Math.ceil(c.y + c.height)));
      }
    }
  });

  const sectionFills = JSON.parse(JSON.stringify(page.children.find((n) => n.type === 'SECTION').fills));
  const built = [];
  async function section(name, items) {
    const sec = figma.createSection();
    sec.name = name;
    sec.fills = sectionFills;
    page.appendChild(sec);
    let x = 80;
    let maxH = 0;
    for (const [title, fn] of items) {
      await step(title, async () => {
        const f = await fn();
        sec.appendChild(f);
        f.x = x;
        f.y = 120;
        x += f.width + 80;
        maxH = Math.max(maxH, f.height);
        built.push(f.id);
      });
    }
    sec.resizeWithoutConstraints(Math.max(x, 600), maxH + 200);
    return sec;
  }
  const mob = (name, active, fn) => [name, async () => {
    const { f, c } = mobile(name, active);
    await fn(c, f);
    return f;
  }];
  const deskClone = (name, active, fn) => [name, async () => {
    const d = desk.clone();
    d.name = name;
    const menu = d.findOne((n) => n.type === 'INSTANCE' && n.name === 'SideMenu');
    if (menu) setP(menu, { Active: active });
    const main = d.findOne((n) => n.type === 'FRAME' && n.name === 'main');
    for (const ch of [...main.children]) ch.remove();
    await fn(main, d);
    return d;
  }];

  await section(NEW_SECTIONS[0], [
    mob('18 Sign in', 'Профиль', buildSignIn),
    mob('19 Reset password', 'Профиль', (c) => buildReset(c, false)),
    mob('20 Reset · link sent', 'Профиль', (c) => buildReset(c, true)),
    mob('21 Favourites · empty', 'Профиль', (c) => {
      pageHeader(c, 'Таңдаулылар', 'Сақталған сабақтар, мәтіндер және тапсырмалар');
      emptyState(c, 'Таңдаулылар әзірге бос', 'Сабақтағы ♡ белгісін басып, оны осында сақтаңыз.', 'Сабақтарды қарау', ICON.heart);
    }),
    mob('22 Favourites · list', 'Профиль', buildFavList),
    mob('23 History', 'Профиль', buildHistory),
    mob('24 My essays', 'Writing', buildEssays),
    mob('25 My essays · delete dialog', 'Writing', (c, f) => {
      buildEssays(c);
      withDialog(f, 'Эссені жою керек пе?', 'Мәтін мен тексеру нәтижесі жойылады.', 'Болдырмау', 'Жою');
    }),
  ]);
  await section(NEW_SECTIONS[1], [
    mob('26 Mock test · in progress', 'Reading', buildMock),
    mob('27 Mock test · finish early', 'Reading', async (c, f) => {
      await buildMock(c);
      withDialog(f, 'Тестті аяқтау керек пе?', 'Жауапсыз сұрақтар: 28. Олар қате деп саналады.', 'Жауап беруді жалғастыру', 'Тестті қазір аяқтау');
    }),
    mob('28 Not found · 404', 'Басты', buildNotFound),
    mob('29 Loading · skeleton', 'Грамматика', buildLoading),
    mob('30 Offline & load error', 'Reading', buildErrors),
    mob('31 About · privacy · contact', 'Басты', buildAbout),
    mob('32 Essays · empty', 'Writing', (c) => {
      pageHeader(c, 'Менің эсселерім', 'Черновиктер мен тексерілген жауаптар');
      emptyState(c, 'Эсселер әзірге жоқ', 'Тапсырманы таңдап, алғашқы жауабыңызды жазыңыз. Черновик автоматты түрде сақталады.', 'Тапсырма таңдау', ICON.fileText);
    }),
  ]);
  await section(NEW_SECTIONS[2], [
    deskClone('D3 Mock test · desktop 1024', 'Reading', buildMock),
    deskClone('D4 History · desktop 1024', 'Профиль', buildHistory),
    deskClone('D5 Sign in · desktop 1024', 'Профиль', buildSignIn),
  ]);

  await step('Re-stack sections', async () => {
    const secs = page.children.filter((n) => n.type === 'SECTION').sort((a, b) => a.y - b.y);
    let y = 0;
    for (const s of secs) {
      const bottom = Math.max(...s.children.map((k) => k.y + k.height));
      s.resizeWithoutConstraints(s.width, Math.ceil(bottom + 80));
      s.x = 0;
      s.y = y;
      y += s.height + 160;
    }
  });

  return `Done: ${built.length} screens. ` + log.filter((l) => l.startsWith('✗')).join(' | ');
}

main()
  .then((msg) => {
    console.log(log.join('\n'));
    figma.closePlugin(msg);
  })
  .catch((e) => {
    console.log(log.join('\n'));
    figma.closePlugin('Error: ' + (e && e.message ? e.message : e));
  });

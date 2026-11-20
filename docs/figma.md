# Figma-файл (Lab 10)

**Файл:** https://www.figma.com/design/7TTDvRQxGDcCCQ276lwL1p — «R&W Prep — UI (Lab 10)»

## Что внутри

| Страница | Содержимое |
|---|---|
| **Design system** | Обложка · Foundations (токены цветов в трёх темах, типографика, отступы, скругления, сетки, правила доступности) · Icons (45 компонентов lucide) · UI Kit |
| **Screens** | 5 разделов (Sections): Learn, Writing, Reading, Account & Search — 17 мобильных экранов 390×844; Responsive — 2 экрана 1280 |
| **UX Flow** | схема `docs/ux-flow.svg`: 4 сценария по шагам Lab 12 с номерами экранов + обработка ошибок (перетащить SVG на страницу — тексты остаются редактируемыми); подробнее — `docs/ux-flow.md` |

### Требования Lab 10 → где выполнены

| Требование | Где |
|---|---|
| 10–15+ экранов | 17 мобильных + 2 десктопных |
| Components + Variants | Button (Variant × State), Badge (Tone), AnswerOption (5 состояний), TextField (3), QuestionDot, Timer, Alert (4), Switch, Chip, Segmented option, TabItem, TabBar (5 вариантов), FavoriteToggle; компоненты со свойствами TEXT / BOOLEAN / INSTANCE_SWAP |
| Auto Layout | все компоненты и экраны |
| Styles | 11 текстовых стилей (Manrope, Source Serif 4, Atkinson Hyperlegible), стиль тени `Elevation/Card`, переменные цветов и отступов |
| Grid | мобильные: 4 колонки, поля 16, gutter 16; десктоп: 12 колонок, контент 1100, gutter 24 |
| Responsive | мобильная версия с нижним меню и десктопная с навигацией в шапке |
| UI Kit | страница Design system → UI Kit |
| Prototype | 169 переходов (On click → Navigate, Dissolve 200 ms), два стартовых флоу: «Mobile · R&W Prep» и «Desktop · R&W Prep»; шапка и меню закреплены при прокрутке |

### Ограничения тарифа Starter

- Максимум 3 страницы, поэтому обложка, Foundations и UI Kit на одной странице.
- Один режим на коллекцию переменных: темы Dark и High contrast сделаны отдельными коллекциями (`Color · Dark`, `Color · High contrast`) с теми же именами токенов.
- Лимит вызовов MCP: страница UX Flow собрана как SVG (`docs/ux-flow.svg`) и вставляется вручную.

## Переходы прототипа (готово)

Все переходы ниже уже добавлены в файл (169 связей). Запуск: страница **Screens** → режим **Present** (▶) → флоу **Mobile · R&W Prep** (старт `01 Home`) или **Desktop · R&W Prep** (старт `D1`). Устройство для показа: iPhone 14 (390×844). Взаимодействие **On click → Navigate to**, *Dissolve 200 ms*.

**Нижнее меню (TabBar) на каждом экране:**
Басты → `01 Home` · Reading → `11 Reading hub` · Writing → `07 Writing hub` · Грамматика → `02 Grammar` · Профиль → `16 Profile`.
**Шапка:** лупа → `15 Search`, логотип → `01 Home`.

| Откуда (экран → элемент) | Куда |
|---|---|
| 01 Home → карточка «Reading» / «Writing» / «Грамматика» | 11 / 07 / 02 |
| 01 Home → «Кездейсоқ сұрақтар» | 05 Quiz · question |
| 02 Grammar → «Perfect шақтары» | 03 Topic |
| 03 Topic → строка «Present Perfect» | 04 Lesson |
| 03 Topic → «Тақырып бойынша тест» | 05 Quiz · question |
| 04 Lesson → бейдж «6 мин» или прокрутка вниз (кнопка «Бастау» в приложении) | 05 Quiz · question |
| 05 Quiz → «Келесі» | 06 Quiz · result |
| 06 Result → «Қайта өту» / «Сабаққа оралу» | 05 / 04 |
| 07 Writing hub → «Electricity generation by source» | 08 Writing task |
| 08 Writing task → «Жауап жазу» | 09 Essay editor |
| 09 Essay editor → «Тексеру» | 10 Essay feedback |
| 10 Feedback → «Сабақты қайталау: …» | 04 Lesson (как пример урока) |
| 11 Reading hub → «Gardens in the Sky» | 12 Passage · questions |
| 11 Reading hub → «Academic Reading Test 1» | 14 Mock test · rules |
| 12 Passage → вкладка «Мәтін» (или таймер) | 13 Review |
| 14 Mock → «Тестті бастау» | 12 Passage · questions |
| 15 Search → «Passive voice: form and use» | 04 Lesson |
| 16 Profile → «Тіркелу» | 17 Sign up |
| Стрелка «назад» в PageHeader | предыдущий экран сценария (03→02, 04→03, 05/06→04, 08→07, 09→08, 10→09, 12/13/14→11, 15→01, 17→16) |
| D1 Home (desktop) → «Reading» в верхнем меню | D2 Reading passage |

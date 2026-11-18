import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowRight, BookOpenText, Heart, PenLine, Plus, Search, SpellCheck, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useA11y } from '@/lib/A11yProvider';
import { setLang, type Lang } from '@/i18n';
import { PageHeader } from '@/components/layout/PageHeader';
import { Logo } from '@/components/layout/Logo';
import { Button, ButtonLink, IconButton } from '@/components/ui/Button';
import { PasswordField, Select, TextArea, TextField } from '@/components/ui/Field';
import { Checkbox, Chip, FavoriteToggle, Segmented, Slider, Switch } from '@/components/ui/Choice';
import { Alert, Badge, Card, CardLink, EmptyState, LevelBadge, ListItem, ProgressBar, Skeleton } from '@/components/ui/Display';
import { Tabs } from '@/components/ui/Tabs';
import { Dialog } from '@/components/ui/Dialog';
import { AnswerOption, QuestionDot, TimerDisplay } from '@/components/ui/Quiz';
import { LessonBlocks } from '@/components/lesson/LessonBlocks';
import type { Block } from '@/content/blocks';
import { countWords } from '@/lib/text';

const SWATCHES = [
  ['primary', '--primary'],
  ['primary-dark', '--primary-dark'],
  ['accent (декор)', '--accent'],
  ['accent-text', '--accent-text'],
  ['text', '--text'],
  ['text-2', '--text-2'],
  ['bg', '--bg'],
  ['surface', '--surface'],
  ['border', '--border'],
  ['border-strong', '--border-strong'],
  ['success', '--success'],
  ['error', '--error'],
] as const;

const SAMPLE_BLOCKS: Block[] = [
  {
    type: 'rule',
    title: 'Present Perfect',
    formula: 'have / has + past participle',
    body: 'We use the present perfect for a past action with a **result now**, or for a period that continues **up to now** (with *since*, *for*, *so far*).',
  },
  {
    type: 'examples',
    items: [
      { en: 'Global energy demand **has risen** steadily since 2000.' },
      { en: 'Several studies **have examined** the link between sleep and memory.', note: 'Academic style: no exact time → present perfect' },
    ],
  },
  {
    type: 'table',
    caption: 'Form',
    headers: ['Subject', 'Positive', 'Negative', 'Question'],
    rows: [
      ['I / you / we / they', 'have worked', 'have not worked', 'Have they worked?'],
      ['he / she / it', 'has worked', 'has not worked', 'Has it worked?'],
    ],
  },
  {
    type: 'mistakes',
    items: [{ wrong: 'The population has increased in 2015.', right: 'The population increased in 2015.', why: 'A finished time (*in 2015*) needs the past simple.' }],
  },
  { type: 'tip', body: 'In Task 1, use the past simple for dates in the past; use the present perfect only in the overview if the trend continues to now.' },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="scroll-mt-4">
      <h2 id={id} className="mb-3 border-b border-border pb-2 text-xl font-extrabold">
        {title}
      </h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function Specimen({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-mono text-sm font-semibold text-text-2">{name}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export default function UiKitPage() {
  const { t, i18n } = useTranslation();
  const { settings, update } = useA11y();
  const [fav, setFav] = useState(true);
  const [sw, setSw] = useState(true);
  const [chips, setChips] = useState<string[]>(['Education']);
  const [tab, setTab] = useState('text');
  const [dialog, setDialog] = useState(false);
  const [essay, setEssay] = useState('Some people believe that university education should be free.');
  const [choice, setChoice] = useState('b');

  const sections = [
    ['brand', 'Brand'],
    ['colors', t('uikit.colors')],
    ['type', t('uikit.typography')],
    ['buttons', t('uikit.buttons')],
    ['forms', t('uikit.forms')],
    ['selection', t('uikit.selection')],
    ['feedback', t('uikit.feedback')],
    ['lists', t('uikit.lists')],
    ['quiz', t('uikit.quiz')],
    ['nav', t('uikit.navigation')],
    ['lesson', t('uikit.lesson')],
    ['overlays', t('uikit.overlays')],
    ['states', t('uikit.states')],
  ];

  return (
    <div className="flex flex-col gap-10">
      <div>
        <PageHeader title={t('uikit.title')} subtitle={t('uikit.intro')} back="/" />
        <nav aria-label={t('uikit.title')} className="card p-4">
          <ul className="flex flex-wrap gap-2">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex min-h-12 items-center rounded-xl bg-surface-2 px-3 font-semibold no-underline">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <Card className="flex flex-col gap-4">
        <Segmented
          legend={t('theme.label')}
          name="uikit-theme"
          value={settings.theme}
          onChange={(v) => update({ theme: v })}
          options={[
            { value: 'light', label: t('theme.light') },
            { value: 'dark', label: t('theme.dark') },
            { value: 'system', label: t('theme.system') },
          ]}
        />
        <Segmented
          legend={t('lang.label')}
          name="uikit-lang"
          value={i18n.language as Lang}
          onChange={(v) => void setLang(v)}
          options={[
            { value: 'kk', label: t('lang.kk') },
            { value: 'ru', label: t('lang.ru') },
          ]}
        />
      </Card>

      <Section id="brand" title="Brand">
        <Specimen name="Logo variant=full">
          <Logo />
        </Specimen>
        <Specimen name="Logo variant=mark (48 / 64 / 96)">
          <Logo variant="mark" size={48} />
          <Logo variant="mark" size={64} />
          <Logo variant="mark" size={96} />
        </Specimen>
      </Section>

      <Section id="colors" title={t('uikit.colors')}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SWATCHES.map(([name, v]) => (
            <li key={v} className="card overflow-hidden p-0">
              <div aria-hidden className="h-14 border-b border-border" style={{ background: `var(${v})` }} />
              <p className="px-3 py-2 font-mono text-sm font-semibold">{name}</p>
            </li>
          ))}
        </ul>
        <p className="text-sm text-text-2">Radius: 16 px (cards), 12 px (controls). Touch targets ≥ 48 px.</p>
      </Section>

      <Section id="type" title={t('uikit.typography')}>
        <Card className="flex flex-col gap-3">
          <p className="text-3xl font-extrabold">Manrope 800 · 30 / Heading 1</p>
          <p className="text-2xl font-extrabold">Manrope 800 · 24 / Heading 2</p>
          <p className="text-xl font-bold">Manrope 700 · 20 / Heading 3</p>
          <p className="text-base">Manrope 400 · 16 / Body — {t('app.tagline')}</p>
          <p className="text-sm text-text-2">Manrope 400 · 14 / Caption</p>
          <p lang="en" className="reading-text">
            Source Serif 4 · 17 / Passage — Urban green spaces have been linked to lower stress levels, although researchers
            disagree about the size of the effect.
          </p>
          <p lang="en" style={{ fontFamily: 'Atkinson Hyperlegible' }}>
            Atkinson Hyperlegible · accessibility option — Il1 O0 rn m
          </p>
        </Card>
      </Section>

      <Section id="buttons" title={t('uikit.buttons')}>
        <Specimen name="Button variant">
          <Button>{t('uikit.primary')}</Button>
          <Button variant="secondary">{t('uikit.secondary')}</Button>
          <Button variant="ghost">{t('uikit.ghost')}</Button>
          <Button variant="danger" leftIcon={<Trash2 aria-hidden className="size-5" />}>
            {t('uikit.danger')}
          </Button>
        </Specimen>
        <Specimen name="Button size=lg · fullWidth · icon">
          <Button size="lg" fullWidth rightIcon={<ArrowRight aria-hidden className="size-5" />}>
            {t('common.start')}
          </Button>
        </Specimen>
        <Specimen name="Button state">
          <Button loading loadingLabel={t('common.loading')}>
            {t('common.check')}
          </Button>
          <Button disabled>{t('common.next')}</Button>
          <ButtonLink to="/ui-kit" variant="secondary">
            ButtonLink
          </ButtonLink>
        </Specimen>
        <Specimen name="IconButton variant (aria-label обязателен)">
          <IconButton label={t('nav.search')} icon={<Search />} />
          <IconButton label={t('common.save')} icon={<Plus />} variant="secondary" />
          <IconButton label={t('common.save')} icon={<Plus />} variant="primary" />
          <FavoriteToggle pressed={fav} onToggle={() => setFav((f) => !f)} label={t('common.favoriteAdd', { title: 'Present Perfect' })} />
          <FavoriteToggle pressed={false} onToggle={() => {}} label={t('common.favoriteAdd', { title: 'Articles' })} />
        </Specimen>
      </Section>

      <Section id="forms" title={t('uikit.forms')}>
        <Card className="grid gap-5 md:grid-cols-2">
          <TextField label={t('form.email')} type="email" autoComplete="email" placeholder="name@mail.kz" />
          <TextField label={t('form.name')} hint="Display name" optional />
          <TextField label={t('form.email')} type="email" defaultValue="name@mail" error={t('errors.email')} />
          <TextField label="Disabled" disabled defaultValue="IELTS Academic" />
          <PasswordField label={t('form.password')} autoComplete="new-password" />
          <PasswordField label={t('form.password')} defaultValue="1234" error={t('errors.passwordMin')} />
          <Select
            label="Target band"
            defaultValue="7"
            options={['5.5', '6', '6.5', '7', '7.5', '8'].map((v) => ({ value: v, label: v }))}
          />
          <TextArea
            label={t('form.essay')}
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            footer={
              <p className="text-sm font-semibold text-text-2" aria-live="off">
                {t('form.words', { count: countWords(essay) })} / 250
              </p>
            }
            className="md:col-span-2"
          />
        </Card>
      </Section>

      <Section id="selection" title={t('uikit.selection')}>
        <Card className="flex flex-col gap-4">
          <Switch label={t('a11y.highContrast')} checked={settings.highContrast} onChange={(v) => update({ highContrast: v })} />
          <Switch label={t('a11y.extraTime')} hint={t('a11y.extraTimeHint')} checked={sw} onChange={setSw} />
          <Switch label="Disabled" checked={false} onChange={() => {}} disabled />
          <Checkbox label="Checkbox — I agree" defaultChecked />
          <Slider
            label={t('a11y.textSize')}
            min={100}
            max={200}
            step={10}
            value={settings.textScale}
            onChange={(v) => update({ textScale: v })}
            format={(v) => `${v} %`}
          />
          <Segmented
            legend={t('a11y.lineHeight')}
            name="uikit-lh"
            value={settings.lineHeight}
            onChange={(v) => update({ lineHeight: v })}
            options={[
              { value: 1.55, label: t('a11y.lineHeightNormal') },
              { value: 1.8, label: t('a11y.lineHeightRelaxed') },
              { value: 2.1, label: t('a11y.lineHeightLoose') },
            ]}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chip">
            {['Education', 'Technology', 'Environment', 'Health'].map((c) => (
              <Chip
                key={c}
                pressed={chips.includes(c)}
                onClick={() => setChips((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))}
              >
                {c}
              </Chip>
            ))}
          </div>
        </Card>
      </Section>

      <Section id="feedback" title={t('uikit.feedback')}>
        <Alert tone="info" title="Info">
          {t('common.comingSoon')}
        </Alert>
        <Alert tone="success" title={t('common.correct')}>
          11 / 13
        </Alert>
        <Alert tone="warning" title={t('offline.title')} action={<Button variant="secondary">{t('common.retry')}</Button>}>
          {t('offline.text')}
        </Alert>
        <Alert tone="error" title={t('errors.title')}>
          {t('errors.text')}
        </Alert>
        <Specimen name="Badge tone">
          <Badge>neutral</Badge>
          <Badge tone="primary">primary</Badge>
          <Badge tone="success">success</Badge>
          <Badge tone="error">error</Badge>
          <Badge tone="warning">warning</Badge>
          <Badge tone="accent">accent</Badge>
        </Specimen>
        <Specimen name="LevelBadge">
          <LevelBadge level="A2" />
          <LevelBadge level="B1" />
          <LevelBadge level="B2" />
          <LevelBadge level="C1" />
        </Specimen>
        <Card className="flex flex-col gap-4">
          <ProgressBar label="Present tenses" value={4} max={6} />
          <ProgressBar label="Reading" value={13} max={13} tone="success" />
        </Card>
        <Specimen name="TimerDisplay (normal / ≤ 5 min)">
          <TimerDisplay secondsLeft={40 * 60} />
          <TimerDisplay secondsLeft={4 * 60 + 12} />
        </Specimen>
      </Section>

      <Section id="lists" title={t('uikit.lists')}>
        <div className="grid gap-3 md:grid-cols-2">
          <CardLink to="/reading" icon={<BookOpenText />} title="Reading" description="TFNG, matching headings, …" meta={t('common.minutes', { count: 20 })} />
          <CardLink to="/writing" icon={<PenLine />} title="Writing" description="Task 1 · Task 2" meta={t('common.lessonsCount', { count: 18 })} />
        </div>
        <Card padded={false}>
          <ul>
            <ListItem
              to="/grammar"
              leading={<SpellCheck />}
              title="Present Perfect"
              subtitle={t('common.minutes', { count: 6 })}
              badge={<LevelBadge level="B1" />}
              trailing={<FavoriteToggle pressed={fav} onToggle={() => setFav((f) => !f)} label={t('common.favoriteAdd', { title: 'Present Perfect' })} />}
            />
            <ListItem to="/grammar" leading="2" title="Present Perfect Continuous" subtitle={t('common.minutes', { count: 5 })} badge={<LevelBadge level="B2" />} />
            <ListItem to="/grammar" leading={<Heart />} title={t('nav.favorites')} />
          </ul>
        </Card>
      </Section>

      <Section id="quiz" title={t('uikit.quiz')}>
        <fieldset className="flex flex-col gap-2">
          <legend lang="en" className="mb-2 font-semibold">
            AnswerOption — choose (interactive)
          </legend>
          {[
            ['a', 'has increased'],
            ['b', 'increased'],
            ['c', 'was increasing'],
          ].map(([v, l], i) => (
            <AnswerOption key={v} name="uikit-q" value={v} label={l} marker={'ABC'[i]} state={choice === v ? 'selected' : 'idle'} onSelect={setChoice} />
          ))}
        </fieldset>
        <fieldset className="flex flex-col gap-2">
          <legend lang="en" className="mb-2 font-semibold">
            AnswerOption — review states
          </legend>
          <AnswerOption name="uikit-r" value="a" label="has increased" marker="A" state="incorrect" disabled />
          <AnswerOption name="uikit-r" value="b" label="increased" marker="B" state="missed" disabled />
          <AnswerOption name="uikit-r2" value="c" label="increased" marker="B" state="correct" disabled />
        </fieldset>
        <Specimen name="QuestionDot state">
          <QuestionDot n={1} state="empty" label="1" />
          <QuestionDot n={2} state="answered" label="2" current />
          <QuestionDot n={3} state="correct" label={`3 — ${t('common.correct')}`} />
          <QuestionDot n={4} state="incorrect" label={`4 — ${t('common.incorrect')}`} />
        </Specimen>
      </Section>

      <Section id="nav" title={t('uikit.navigation')}>
        <p className="text-text-2">TabBar (bottom &lt; 1024 px, top ≥ 1024 px), PageHeader + back, SkipLink (Tab).</p>
        <Tabs
          label="Passage"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'text', label: t('reading.textTab'), panel: <p lang="en" className="reading-text">Paragraph A. Cities have always…</p> },
            { id: 'questions', label: t('reading.questionsTab'), panel: <p lang="en">Questions 1–13</p> },
          ]}
        />
      </Section>

      <Section id="lesson" title={t('uikit.lesson')}>
        <LessonBlocks blocks={SAMPLE_BLOCKS} />
      </Section>

      <Section id="overlays" title={t('uikit.overlays')}>
        <div>
          <Button variant="secondary" onClick={() => setDialog(true)}>
            {t('uikit.openDialog')}
          </Button>
        </div>
        <Dialog
          open={dialog}
          onClose={() => setDialog(false)}
          role="alertdialog"
          title={t('uikit.dialogTitle')}
          description={t('uikit.dialogText')}
          actions={
            <>
              <Button variant="secondary" onClick={() => setDialog(false)}>
                {t('common.cancel')}
              </Button>
              <Button onClick={() => setDialog(false)}>{t('common.finish')}</Button>
            </>
          }
        />
      </Section>

      <Section id="states" title={t('uikit.states')}>
        <Card>
          <EmptyState icon={<Heart />} title={t('uikit.emptyTitle')} text={t('uikit.emptyText')} action={<ButtonLink to="/grammar">{t('nav.grammar')}</ButtonLink>} />
        </Card>
        <Card>
          <Skeleton lines={4} />
        </Card>
      </Section>
    </div>
  );
}

import { BookOpenText, ClipboardList, PenLine, Shuffle, SpellCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CardLink, LevelBadge, ListItem, SectionTitle } from '@/components/ui/Display';
import { useCategories, useCategoryTitle, useLessonsByIds, useMockTest, usePassages, useWritingTasks } from '@/data/hooks';
import { links } from '@/data/links';
import { MOCK_QUESTIONS } from '@/content/bundle';
import { PixelIcon, RetroBadge } from '@/components/retro/RetroBits';

const START_HERE = ['writing-test-overview', 'reading-test-overview', 'task2-overview', 'task1-overview'];

export default function HomePage() {
  const { t } = useTranslation();
  const categories = useCategories();
  const tasks = useWritingTasks();
  const passages = usePassages();
  const mock = useMockTest();
  const start = useLessonsByIds(START_HERE);
  const catTitle = useCategoryTitle();

  const grammarCount = categories.data?.filter((c) => c.section === 'grammar').length;
  const startLessons = START_HERE.map((id) => start.data?.find((l) => l.id === id)).filter((l) => !!l);
  const catById = new Map((categories.data ?? []).map((c) => [c.id, c]));

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col items-center gap-2 text-center">
        <div className="flex items-end gap-2">
          <PixelIcon name="star" size={28} motion="twinkle" />
          <h1 className="text-2xl font-bold sm:text-3xl">{t('home.title')}</h1>
          <PixelIcon name="star" size={20} motion="twinkle" />
        </div>
        <p className="max-w-xl text-base">
          {t('home.subtitle')} <RetroBadge kind="free" />
        </p>
        <hr className="mt-2 w-2/3" />
      </section>

      <section aria-labelledby="home-sections">
        <SectionTitle id="home-sections">{t('home.sections')}</SectionTitle>
        <div className="grid gap-3">
          <CardLink
            to="/reading"
            icon={<BookOpenText />}
            title={
              <>
                Reading <RetroBadge kind="hot" />
              </>
            }
            description={t('home.readingText')}
            meta={passages.data ? t('home.passagesCount', { count: passages.data.length }) : undefined}
          />
          <CardLink
            to="/writing"
            icon={<PenLine />}
            title="Writing"
            description={t('home.writingText')}
            meta={tasks.data ? t('home.tasksCount', { count: tasks.data.length }) : undefined}
          />
          <CardLink
            to="/grammar"
            icon={<SpellCheck />}
            title={t('nav.grammar')}
            description={t('home.grammarText')}
            meta={grammarCount ? t('home.topicsCount', { count: grammarCount }) : undefined}
          />
        </div>
      </section>

      <section aria-labelledby="home-practice">
        <SectionTitle id="home-practice">{t('home.practice')}</SectionTitle>
        <CardLink
          to="/quiz/random"
          icon={<Shuffle />}
          title={
            <>
              {t('quiz.randomTitle')} <RetroBadge kind="free" />
            </>
          }
          description={t('quiz.randomText', { count: 10 })}
        />
      </section>

      {startLessons.length > 0 && (
        <section aria-labelledby="home-start">
          <SectionTitle id="home-start">{t('home.startHere')}</SectionTitle>
          <ul className="card p-1">
            {startLessons.map((l, i) => {
              const c = catById.get(l.category_id);
              if (!c) return null;
              return (
                <ListItem
                  key={l.id}
                  to={links.lesson(l, c)}
                  leading={i + 1}
                  title={<span lang="en">{l.title}</span>}
                  subtitle={`${catTitle(c)} · ${t('common.minutes', { count: l.read_minutes })}`}
                  badge={<LevelBadge level={l.level} />}
                />
              );
            })}
          </ul>
        </section>
      )}

      {mock.data && (
        <section aria-labelledby="home-mock">
          <SectionTitle id="home-mock">{t('home.mockTitle')}</SectionTitle>
          <CardLink
            to="/reading/mock"
            icon={<ClipboardList />}
            title={
              <>
                <span lang="en">{mock.data.title}</span> <RetroBadge kind="new" />
              </>
            }
            description={t('home.mockText')}
            meta={`${t('common.questionsCount', { count: MOCK_QUESTIONS })} · ${t('common.minutes', { count: mock.data.minutes })}`}
          />
        </section>
      )}
    </div>
  );
}

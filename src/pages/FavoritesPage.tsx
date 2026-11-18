import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { FavoriteToggle } from '@/components/ui/Choice';
import { EmptyState, LevelBadge, ListItem } from '@/components/ui/Display';
import { CategoryIcon } from '@/components/CategoryIcon';
import { useCategories, useCategoryTitle, useFavorites, useLessonsByIds, useToggleFavorite } from '@/data/hooks';
import { links } from '@/data/links';
import { LoadError, PageLoading } from './states';

/**
 * Saved lessons. Un-♡-ing keeps the row on screen (focus stays put and the action can be undone);
 * it disappears the next time the page is opened.
 */
export default function FavoritesPage() {
  const { t } = useTranslation();
  const favs = useFavorites();
  const [shownIds, setShownIds] = useState<string[] | null>(null);
  if (shownIds === null && favs.data) setShownIds(favs.data.map((f) => f.lesson_id));
  const lessons = useLessonsByIds(shownIds ?? []);
  const cats = useCategories();
  const toggle = useToggleFavorite();
  const catTitle = useCategoryTitle();

  const body = () => {
    if (favs.isPending || shownIds === null || lessons.isPending || cats.isPending) return <PageLoading />;
    if (favs.isError || lessons.isError || cats.isError) return <LoadError onRetry={() => void favs.refetch().then(() => lessons.refetch())} />;
    const byId = new Map(lessons.data.map((l) => [l.id, l]));
    const rows = shownIds.map((id) => byId.get(id)).filter((l) => !!l);
    if (!rows.length)
      return (
        <EmptyState
          icon={<Heart />}
          title={t('favorites.emptyTitle')}
          text={t('favorites.emptyText')}
          action={<ButtonLink to="/grammar">{t('favorites.browse')}</ButtonLink>}
        />
      );
    const favSet = new Set((favs.data ?? []).map((f) => f.lesson_id));
    return (
      <ul className="card p-1">
        {rows.map((l) => {
          const c = cats.data.find((x) => x.id === l.category_id);
          if (!c) return null;
          const on = favSet.has(l.id);
          return (
            <ListItem
              key={l.id}
              to={links.lesson(l, c)}
              leading={<CategoryIcon name={c.icon} />}
              title={<span lang="en">{l.title}</span>}
              subtitle={catTitle(c)}
              badge={<LevelBadge level={l.level} />}
              trailing={
                <FavoriteToggle
                  pressed={on}
                  label={t('common.favoriteAdd', { title: l.title })}
                  onToggle={() => toggle.mutate({ lessonId: l.id, on: !on })}
                />
              }
            />
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <PageHeader title={t('nav.favorites')} back />
      {body()}
    </>
  );
}

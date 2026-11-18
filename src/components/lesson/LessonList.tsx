import { useTranslation } from 'react-i18next';
import type { CategoryRow, LessonRow } from '@/content/schema';
import { FavoriteToggle } from '@/components/ui/Choice';
import { LevelBadge, ListItem } from '@/components/ui/Display';
import { useFavorites, useToggleFavorite } from '@/data/hooks';
import { links } from '@/data/links';

/** Numbered list of lessons with a ♡ toggle next to each (sibling, not nested in the link). */
export function LessonList({ lessons, category, label }: { lessons: LessonRow[]; category: CategoryRow; label?: string }) {
  const { t } = useTranslation();
  const favs = useFavorites();
  const toggle = useToggleFavorite();
  const favSet = new Set((favs.data ?? []).map((f) => f.lesson_id));

  return (
    <ul className="card p-1" aria-label={label}>
      {lessons.map((l, i) => {
        const on = favSet.has(l.id);
        return (
          <ListItem
            key={l.id}
            to={links.lesson(l, category)}
            leading={i + 1}
            title={<span lang="en">{l.title}</span>}
            subtitle={t('common.minutes', { count: l.read_minutes })}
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
}

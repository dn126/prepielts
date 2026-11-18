import { BookOpen } from 'lucide-react';
import { CATEGORY_ICONS } from './category-icons';

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = CATEGORY_ICONS[name] ?? BookOpen;
  return <Icon aria-hidden className={className} />;
}

import { ChartColumn, ChartLine, ChartPie, FileText, Layers, Map as MapIcon, Table2, Workflow, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { WritingTaskRow } from '@/content/schema';
import { ListItem } from '@/components/ui/Display';
import { links } from '@/data/links';

const TYPE_ICONS: Record<string, LucideIcon> = {
  line: ChartLine,
  bar: ChartColumn,
  pie: ChartPie,
  table: Table2,
  process: Workflow,
  map: MapIcon,
  mixed: Layers,
};

export function TaskTypeIcon({ type, className }: { type: string; className?: string }) {
  const Icon = TYPE_ICONS[type] ?? FileText;
  return <Icon aria-hidden className={className} />;
}

/** Short English title of a task: chart title for Task 1, first sentence of the prompt for Task 2. */
function taskTitle(task: WritingTaskRow): string {
  if (task.chart_data && 'title' in task.chart_data) return task.chart_data.title;
  return task.prompt.split('\n')[0];
}

export function TaskList({ tasks, label }: { tasks: WritingTaskRow[]; label?: string }) {
  const { t } = useTranslation();
  return (
    <ul className="card p-1" aria-label={label}>
      {tasks.map((task) => (
        <ListItem
          key={task.id}
          to={links.writingTask(task.id)}
          leading={<TaskTypeIcon type={task.type} />}
          title={<span lang="en">{taskTitle(task)}</span>}
          subtitle={`${t(`task.type.${task.type}`)} · ${t(`task.topic.${task.topic}`)}`}
        />
      ))}
    </ul>
  );
}

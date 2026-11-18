import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import categories from '../../../content/categories.json';
import { CATEGORY_ICONS } from '@/components/category-icons';
import { LessonBlocks } from '@/components/lesson/LessonBlocks';
import type { ChartData } from '@/content/schema';
import { contentRows, renderWithData } from '@/test/render';
import { TaskChart } from './TaskChart';

const chartOf = (id: string) => contentRows().writing_tasks.find((t) => t.id === id)!.chart_data as ChartData;

describe('TaskChart', () => {
  it('line chart: legend names, hypothetical label and a data table with every value', async () => {
    render(<TaskChart data={chartOf('t1-line-transport')} />);
    expect(screen.getByText('Шартты деректер')).toBeInTheDocument();
    const legend = screen.getByRole('list', { name: 'Шартты белгілер' });
    expect(within(legend).getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Car', 'Bus', 'Bicycle']);
    await userEvent.click(screen.getByText('Деректерді кесте түрінде көрсету'));
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(1 + 5);
    const row2010 = within(table).getByRole('row', { name: /2010/ });
    expect(within(row2010).getAllByRole('cell').map((c) => c.textContent)).toEqual(['140', '70', '25']);
  });

  it('pie legend carries the values as text (not colour only)', () => {
    render(<TaskChart data={chartOf('t1-pie-energy')} />);
    const legends = screen.getAllByRole('list', { name: 'Шартты белгілер' });
    expect(legends).toHaveLength(2);
    expect(within(legends[1]).getByText('Wind and solar').parentElement).toHaveTextContent('Wind and solar30%');
  });

  it('process: numbered steps and the cycle note', () => {
    render(<TaskChart data={chartOf('t1-process-glass')} />);
    expect(screen.getByText('Collection')).toBeInTheDocument();
    expect(screen.getByText('Filling and delivery')).toBeInTheDocument();
    expect(screen.getByText(/процесс қайта басталады/)).toBeInTheDocument();
  });

  it('map: features are placed in their compass zones', () => {
    render(<TaskChart data={chartOf('t1-map-village')} />);
    const after = screen.getByRole('region', { name: '2025' });
    const south = within(after).getByText('Оңтүстік', { selector: 'p' }).parentElement!;
    expect(south).toHaveTextContent('Sports centre');
  });

  it('mixed: renders both parts', () => {
    render(<TaskChart data={chartOf('t1-mixed-water')} />);
    expect(screen.getByRole('heading', { name: /Average daily water use per person/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /How household water was used/ })).toBeInTheDocument();
  });
});

describe('category icons', () => {
  it('every icon named in categories.json has a component', () => {
    for (const c of categories) expect(CATEGORY_ICONS[c.icon], c.icon).toBeDefined();
  });
});

describe('guide blocks', () => {
  it('renders steps, structure, phrases, checklist and a sample with its task prompt', async () => {
    renderWithData(
      <LessonBlocks
        blocks={[
          { type: 'steps', items: ['Read the question.', 'Plan.'] },
          { type: 'structure', items: [{ label: 'Introduction', text: 'Paraphrase.' }, { label: 'Overview', text: 'Main trends.' }] },
          { type: 'phrases', title: 'Useful phrases', items: ['In my view, …', 'Overall, …'] },
          { type: 'checklist', items: ['150 words', 'An overview'] },
          { type: 'sample', task_id: 't2-food-waste', body: 'One two three four.' },
        ]}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Қадамдар' })).toBeInTheDocument();
    expect(screen.getByText('Introduction')).toBeInTheDocument();
    expect(screen.getByText('In my view, …')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Тексеру тізімі' })).toBeInTheDocument();
    expect(screen.getByText('4 сөз')).toBeInTheDocument();
    expect(await screen.findByText(/a large amount of food is thrown away/)).toBeInTheDocument();
  });
});

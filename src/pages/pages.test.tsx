import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { routes } from '@/App';
import { renderRoute } from '@/test/render';

describe('screens', () => {
  it('grammar topic lists its lessons in order', async () => {
    renderRoute(routes, '/grammar/perfect-tenses');
    expect(await screen.findByRole('heading', { level: 1, name: 'Perfect шақтары' })).toBeInTheDocument();
    const links = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/grammar/perfect-tenses/'));
    expect(links[0]).toHaveAttribute('href', '/grammar/perfect-tenses/present-perfect');
  });

  it('lesson page: summary in Kazakh, blocks, ♡ saved for the guest, next lesson link', async () => {
    renderRoute(routes, '/grammar/perfect-tenses/present-perfect');
    expect(await screen.findByRole('heading', { level: 1, name: 'Present Perfect' }, { timeout: 5000 })).toBeInTheDocument();
    expect(document.querySelector('[lang="kk"]')).not.toBeNull();
    const fav = screen.getAllByRole('button', { name: 'Таңдаулыларға қосу: Present Perfect' })[0];
    expect(fav).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(fav);
    expect(fav).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('rw.data.guest')).toContain('present-perfect');
    expect(await screen.findByRole('navigation', { name: 'Сабақтар бойынша навигация' })).toHaveTextContent('Present Perfect Continuous');
  });

  it('a lesson under the wrong topic is a 404', async () => {
    renderRoute(routes, '/grammar/nouns/present-perfect');
    expect(await screen.findByRole('heading', { level: 1, name: /Бет табылмады/ })).toBeInTheDocument();
  });

  it('writing task page shows prompt, requirements and the guide', async () => {
    renderRoute(routes, '/writing/tasks/t2-food-waste');
    expect(await screen.findByRole('heading', { level: 1, name: 'Task 2 · Мәселе және шешім' })).toBeInTheDocument();
    expect(screen.getByText('Кемінде 250 сөз')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /Problem and solution essays/ })).toHaveAttribute('href', '/writing/guides/task2-problem-solution');
  });
});

import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';
import { FavoriteToggle, Switch } from './Choice';
import { PasswordField, TextField } from './Field';
import { Tabs } from './Tabs';
import { AnswerOption, formatClock, TimerDisplay } from './Quiz';
import { renderInline } from '@/components/lesson/InlineMd';
import { countWords, normalizeAnswer } from '@/lib/text';

describe('Button', () => {
  it('loading disables the button and sets aria-busy', async () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingLabel="Жүктелуде" onClick={onClick}>
        Тексеру
      </Button>,
    );
    const btn = screen.getByRole('button', { name: /Тексеру/ });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('FavoriteToggle', () => {
  it('toggles aria-pressed, name stays constant', async () => {
    function Wrap() {
      const [p, setP] = useState(false);
      return <FavoriteToggle pressed={p} onToggle={() => setP(!p)} label="Таңдаулыларға қосу: Articles" />;
    }
    render(<Wrap />);
    const btn = screen.getByRole('button', { name: 'Таңдаулыларға қосу: Articles' });
    expect(btn).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('Switch', () => {
  it('is a labelled switch operable with keyboard', async () => {
    const onChange = vi.fn();
    render(<Switch label="Жоғары контраст" checked={false} onChange={onChange} />);
    const sw = screen.getByRole('switch', { name: 'Жоғары контраст' });
    sw.focus();
    await userEvent.keyboard(' ');
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('TextField', () => {
  it('links error with aria-describedby and aria-invalid', () => {
    render(<TextField label="Email" error="Email дұрыс емес" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Email дұрыс емес');
  });
  it('password visibility toggle', async () => {
    render(<PasswordField label="Құпиясөз" />);
    const input = screen.getByLabelText('Құпиясөз');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Құпиясөзді көрсету' }));
    expect(input).toHaveAttribute('type', 'text');
  });
});

describe('Tabs', () => {
  it('arrow keys move selection and focus', async () => {
    function Wrap() {
      const [v, setV] = useState('a');
      return (
        <Tabs
          label="Passage"
          value={v}
          onChange={setV}
          items={[
            { id: 'a', label: 'Мәтін', panel: <p>Text panel</p> },
            { id: 'b', label: 'Сұрақтар', panel: <p>Questions panel</p> },
          ]}
        />
      );
    }
    render(<Wrap />);
    screen.getByRole('tab', { name: 'Мәтін' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    const second = screen.getByRole('tab', { name: 'Сұрақтар' });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Questions panel');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Мәтін' })).toHaveFocus();
  });
});

describe('AnswerOption', () => {
  it('shows result as text, not only colour', () => {
    render(
      <>
        <AnswerOption name="q" value="a" label="has increased" state="incorrect" disabled />
        <AnswerOption name="q" value="b" label="increased" state="missed" disabled />
      </>,
    );
    expect(screen.getByText('Қате')).toBeInTheDocument();
    expect(screen.getByText('Дұрыс жауап')).toBeInTheDocument();
  });
});

describe('Timer', () => {
  it('formats clock', () => {
    expect(formatClock(40 * 60)).toBe('40:00');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(75 * 60)).toBe('1:15:00');
    expect(formatClock(-3)).toBe('0:00');
  });
  it('announces only at 5 minutes and at the end', () => {
    const { rerender, container } = render(<TimerDisplay secondsLeft={600} />);
    const live = container.querySelector('[aria-live="polite"]')!;
    expect(live).toHaveTextContent('');
    rerender(<TimerDisplay secondsLeft={300} />);
    expect(live).toHaveTextContent('5 минут қалды');
    rerender(<TimerDisplay secondsLeft={299} />);
    expect(live).toHaveTextContent('5 минут қалды');
    rerender(<TimerDisplay secondsLeft={0} />);
    expect(live).toHaveTextContent('Уақыт бітті');
  });
});

describe('text helpers', () => {
  it('countWords', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('  The  rate rose — sharply.  ')).toBe(4);
    expect(countWords("well-known isn't 2,000 people")).toBe(4);
  });
  it('normalizeAnswer', () => {
    expect(normalizeAnswer('  Carbon   DIOXIDE ')).toBe('carbon dioxide');
    expect(normalizeAnswer('it’s')).toBe("it's");
  });
  it('inline markdown never injects HTML', () => {
    const { container } = render(<p>{renderInline('**bold** and *it* <img src=x onerror=alert(1)>')}</p>);
    expect(container.querySelector('strong')).toHaveTextContent('bold');
    expect(container.querySelector('em')).toHaveTextContent('it');
    expect(container.querySelector('img')).toBeNull();
  });
});

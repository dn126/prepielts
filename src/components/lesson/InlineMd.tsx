import type { ReactNode } from 'react';

/**
 * Minimal, safe inline markdown → React nodes: **bold**, *italic*, `code`.
 * No HTML is ever injected.
 */
export function renderInline(src: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let i = 0;
  for (const m of src.matchAll(re)) {
    if (m.index! > last) out.push(src.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={i++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={i++} className="rounded bg-surface-2 px-1 font-mono text-[0.95em]">{tok.slice(1, -1)}</code>);
    else out.push(<em key={i++}>{tok.slice(1, -1)}</em>);
    last = m.index! + tok.length;
  }
  if (last < src.length) out.push(src.slice(last));
  return out;
}

export function InlineMd({ text }: { text: string }) {
  return <>{renderInline(text)}</>;
}

/** Paragraphs separated by blank lines. */
export function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className={className}>
          <InlineMd text={p} />
        </p>
      ))}
    </>
  );
}

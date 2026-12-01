import type { Metadata } from 'next';
import ReactMarkdown from 'react-markdown';
import { DocsFrame } from '../docs/doc-article';
import { readChangelogs } from '../../lib/release';

export const metadata: Metadata = {
  title: 'Changelog',
};

export default function ChangelogPage() {
  const notes = readChangelogs();
  return (
    <main>
      <DocsFrame current="/changelog">
        {notes.map((markdown) => (
          <ReactMarkdown key={markdown.slice(0, 40)}>{markdown}</ReactMarkdown>
        ))}
      </DocsFrame>
    </main>
  );
}

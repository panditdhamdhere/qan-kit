import ReactMarkdown, { type Components } from 'react-markdown';
import { docPages, rewriteDocHref, type DocPage } from '../../lib/docs';

const components: Components = {
  a({ href, children }) {
    const url = rewriteDocHref(href);
    const external = url.startsWith('http');
    return (
      <a href={url} rel={external ? 'noreferrer' : undefined} target={external ? '_blank' : undefined}>
        {children}
      </a>
    );
  },
};

export function DocArticle({ page, markdown }: { page: DocPage; markdown: string }) {
  const index = docPages.findIndex((item) => item.href === page.href);
  const previous = index > 0 ? docPages[index - 1] : undefined;
  const next = index < docPages.length - 1 ? docPages[index + 1] : undefined;

  return (
    <div className="docs">
      <aside>
        <p className="kicker">Docs</p>
        <nav aria-label="Docs">
          {docPages.map((item) => (
            <a key={item.href} href={item.href} aria-current={item.href === page.href ? 'page' : undefined}>
              {item.title}
            </a>
          ))}
        </nav>
      </aside>
      <article className="doc">
        <ReactMarkdown components={components}>{markdown}</ReactMarkdown>
        <nav className="pager" aria-label="Pages">
          {previous ? <a href={previous.href}>Previous · {previous.title}</a> : <span />}
          {next ? <a href={next.href}>Next · {next.title}</a> : <span />}
        </nav>
      </article>
    </div>
  );
}

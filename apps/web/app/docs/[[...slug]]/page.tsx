import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { docPages, docTitle, findDoc, readDoc } from '../../../lib/docs';
import { DocArticle } from '../doc-article';

type DocsParams = { slug?: string[] };

export function generateStaticParams(): DocsParams[] {
  return docPages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<DocsParams>;
}): Promise<Metadata> {
  const { slug = [] } = await params;
  const page = findDoc(slug);
  if (!page) return {};
  return { title: docTitle(readDoc(page), page.title) };
}

export default async function DocsPage({ params }: { params: Promise<DocsParams> }) {
  const { slug = [] } = await params;
  const page = findDoc(slug);
  if (!page) notFound();
  return (
    <main>
      <DocArticle page={page} markdown={readDoc(page)} />
    </main>
  );
}

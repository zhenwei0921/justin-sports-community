import { createFileRoute } from '@tanstack/react-router';
import { LinYuChatPanel } from '@/components/lin-yu-chat';

export const Route = createFileRoute('/_authenticated/lin-yu-chat')({
  head: () => ({ meta: [{ title: 'Lin Yu AI | JustIn Sports' }, { name: 'description', content: 'Your private conversation with the JustIn Sports community assistant.' }, { property: 'og:title', content: 'Lin Yu AI | JustIn Sports' }, { property: 'og:description', content: 'Explore sports and communities with Lin Yu AI.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: () => <section className="site-container section"><div className="mx-auto flex h-[min(800px,calc(100dvh-180px))] min-h-96 max-w-3xl flex-col border border-border rounded-md"><LinYuChatPanel /></div></section>,
});
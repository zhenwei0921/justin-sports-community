import { createFileRoute, Link, type ErrorComponentProps } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { EventPage } from '@/components/event-page';
import { getEventPublic } from '@/lib/event-registration.functions';

export const Route = createFileRoute('/events/$id')({
  validateSearch: (s: Record<string, unknown>): { checkin?: string; ticket?: string } => ({
    ...(typeof s['checkin'] === 'string' && s['checkin'] ? { checkin: s['checkin'].slice(0, 40) } : {}),
    ...(s['ticket'] ? { ticket: '1' } : {}),
  }),
  loader: ({ params }) => getEventPublic({ data: { id: params.id } }),
  head: ({ loaderData }) => {
    const e = loaderData?.event;
    const title = e ? `${e.title} | JustIn Sports` : 'Event | JustIn Sports';
    const description = e ? `${e.date} · ${e.place}. ${e.description}`.slice(0, 155) : 'Event details, attendees and sign-up on JustIn Sports.';
    return { meta: [
      { title }, { name: 'description', content: description },
      { property: 'og:title', content: title }, { property: 'og:description', content: description },
      { property: 'og:type', content: 'article' }, { name: 'twitter:card', content: 'summary_large_image' },
      ...(e ? [] : [{ name: 'robots', content: 'noindex' }]),
    ] };
  },
  errorComponent: EventError,
  notFoundComponent: () => <section className="site-container section"><h1 className="section-heading">Event not found</h1><Button asChild variant="outline"><Link to="/arena">Back to Arena</Link></Button></section>,
  component: EventRoute,
});

function EventError({ error }: ErrorComponentProps) {
  return <section className="site-container section"><h1 className="section-heading">This event could not be loaded</h1><p className="text-muted-foreground">{error instanceof Error ? error.message : 'Please try again.'}</p><Button asChild variant="outline"><Link to="/arena">Back to Arena</Link></Button></section>;
}

function EventRoute() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const initial = Route.useLoaderData();
  return <EventPage key={id} id={id} initial={initial} checkin={search.checkin ?? ''} openTicket={!!search.ticket} />;
}

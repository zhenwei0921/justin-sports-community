import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/lin-yu')({
  server: { handlers: { POST: async ({ request }) => {
    const { handleLinYu } = await import('@/lib/ai/lin-yu.server');
    return handleLinYu(request);
  } } },
});
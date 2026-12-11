import { createFileRoute, redirect } from '@tanstack/react-router';

// Videos now live in place under Community → Video, so the old separate list page just goes there.
export const Route = createFileRoute('/community_/videos')({
  beforeLoad: () => { throw redirect({ to: '/community' }); },
});

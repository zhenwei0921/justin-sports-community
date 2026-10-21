import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { sports } from '@/lib/catalog';

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it('keeps all 25 requested sports available', () => {
    expect(sports).toHaveLength(25);
    expect(new Set(sports.map(s => s.id)).size).toBe(25);
  });
  it.each(['/sports', '/sports/swimming', '/arena', '/about', '/members/lin-yu', '/community', '/community/videos', '/members/lin-yu/about', '/store'])('matches the page for %s', path => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes(path).at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

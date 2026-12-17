export const appCreateActions = ['post', 'reel', 'event', 'club', 'product'] as const;
export type AppCreateAction = typeof appCreateActions[number];

export const arenaTabs = ['sport', 'club', 'academy', 'activity', 'tournament', 'class', 'programme', 'venue', 'store'] as const;
export type ArenaTab = typeof arenaTabs[number];
export const defaultArenaTab: ArenaTab = 'activity';

export function shouldOpenCommunity(pathname: string, appMode: boolean) {
  return appMode && pathname === '/';
}

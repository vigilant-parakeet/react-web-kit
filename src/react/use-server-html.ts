'use client';

import { useSyncExternalStore } from 'react';

/**
 * Whether this render produces server HTML or hydrates it. Server rendering and hydration read the server
 * snapshot; a client-only render and every render after hydration read the client one.
 */
export function useServerHtml(): boolean {
  return useSyncExternalStore(neverChanges, inClient, inServerHtml);
}

function neverChanges(): () => void {
  return unsubscribed;
}

function unsubscribed(): void {}

function inClient(): boolean {
  return false;
}

function inServerHtml(): boolean {
  return true;
}

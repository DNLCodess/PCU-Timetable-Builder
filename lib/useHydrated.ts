import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * False during SSR / initial hydration, true once running on the client. Used to
 * defer rendering of localStorage-backed (persisted) store data until after
 * hydration, avoiding a server/client markup mismatch. Implemented with
 * useSyncExternalStore so it needs no setState-in-effect.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

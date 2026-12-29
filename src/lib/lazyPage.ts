import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import { isStaleChunkError, reloadForStaleChunk } from "./staleChunkReload";

// React.lazy is typed with ComponentType<any>; page props vary across routes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyPage<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(() =>
    loader().catch((error: unknown) => {
      if (isStaleChunkError(error) && reloadForStaleChunk()) {
        return new Promise<{ default: T }>(() => undefined);
      }
      throw error;
    }),
  );
}

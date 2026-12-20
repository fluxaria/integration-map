'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface Crumb {
  label: string;
  href?: string;
}

interface BreadcrumbsContextValue {
  crumbs: Crumb[];
  setCrumbs: (crumbs: Crumb[]) => void;
}

const BreadcrumbsContext = createContext<BreadcrumbsContextValue | null>(null);

interface BreadcrumbsProviderProps {
  children: ReactNode;
}

export function BreadcrumbsProvider({ children }: BreadcrumbsProviderProps) {
  const [crumbs, setCrumbsState] = useState<Crumb[]>([]);
  // Same trail, same state: a view that republishes identical crumbs must
  // not trigger a render, or the effect below would loop.
  const setCrumbs = useCallback((next: Crumb[]) => {
    setCrumbsState((current) =>
      JSON.stringify(current) === JSON.stringify(next) ? current : next,
    );
  }, []);
  const value = useMemo(() => ({ crumbs, setCrumbs }), [crumbs, setCrumbs]);
  return <BreadcrumbsContext.Provider value={value}>{children}</BreadcrumbsContext.Provider>;
}

export function useCrumbs(): Crumb[] {
  return useContext(BreadcrumbsContext)?.crumbs ?? [];
}

/**
 * Views own their trail. Deriving it from the pathname would lose the
 * parents (a version URL does not say which project or organization it
 * belongs to), so each view publishes the full chain once it knows the
 * names. Serialised to a string so a view can pass a fresh array each
 * render without re-triggering the effect.
 */
export function useBreadcrumbs(crumbs: Crumb[]): void {
  // Only the stable setter goes into the deps: the context value itself
  // changes with every crumb update and would re-run the effect forever.
  const setCrumbs = useContext(BreadcrumbsContext)?.setCrumbs;
  const key = JSON.stringify(crumbs);
  useEffect(() => {
    setCrumbs?.(JSON.parse(key) as Crumb[]);
  }, [setCrumbs, key]);
}

'use client';

import { useCallback, useState } from 'react';

interface UseEditorRows {
  isExpanded: (uid: string) => boolean;
  toggle: (uid: string) => void;
  expand: (uids: string[]) => void;
  isAutoId: (uid: string) => boolean;
  setAutoId: (uid: string, auto: boolean) => void;
}

// Per-editor UI state keyed by row uid: which cards are open and which
// rows still derive their id from the name. Neither belongs in the form
// values, so they would not be sent to the API nor make the form dirty.
export function useEditorRows(): UseEditorRows {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [autoIds, setAutoIds] = useState<ReadonlySet<string>>(() => new Set());

  const isExpanded = useCallback((uid: string) => expanded.has(uid), [expanded]);
  const toggle = useCallback((uid: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  }, []);
  const expand = useCallback((uids: string[]) => {
    if (uids.length === 0) return;
    setExpanded((current) => {
      if (uids.every((uid) => current.has(uid))) return current;
      const next = new Set(current);
      for (const uid of uids) next.add(uid);
      return next;
    });
  }, []);

  const isAutoId = useCallback((uid: string) => autoIds.has(uid), [autoIds]);
  const setAutoId = useCallback((uid: string, auto: boolean) => {
    setAutoIds((current) => {
      if (current.has(uid) === auto) return current;
      const next = new Set(current);
      if (auto) next.add(uid);
      else next.delete(uid);
      return next;
    });
  }, []);

  return { isExpanded, toggle, expand, isAutoId, setAutoId };
}

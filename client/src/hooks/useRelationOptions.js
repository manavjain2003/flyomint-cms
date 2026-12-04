import { useEffect, useState } from 'react';
import { resourceService } from '../services/resourceService.js';

const CACHE_MS = 60_000;
const SEARCH_DEBOUNCE_MS = 250;
const cache = new Map();

/**
 * Loads the documents of a collection to fill a dropdown. Results are cached briefly.
 * Pass `search` to let the server filter (so large lists are not cut off at the page limit).
 * Returns { options, loading, error } so the form can tell "no records" from "failed to load".
 */
export function useRelationOptions(collection, search = '') {
  const key = `${collection}|${search}`;
  const [state, setState] = useState(() => ({ options: cache.get(key)?.items ?? [], loading: !cache.has(key), error: '' }));

  useEffect(() => {
    const cached = cache.get(key);
    if (cached && Date.now() - cached.at < CACHE_MS) {
      setState({ options: cached.items, loading: false, error: '' });
      return undefined;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    const timer = setTimeout(() => {
      resourceService.list(collection, { limit: 500, ...(search && { search }) })
        .then(({ items }) => {
          cache.set(key, { items, at: Date.now() });
          if (!cancelled) setState({ options: items, loading: false, error: '' });
        })
        .catch((err) => {
          if (!cancelled) setState({ options: [], loading: false, error: err?.message || 'Could not load the list.' });
        });
    }, search ? SEARCH_DEBOUNCE_MS : 0);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [collection, search, key]);

  return state;
}

import React, { useState } from 'react';
import { useRelationOptions } from '../../hooks/useRelationOptions.js';

const labelOf = (field, doc) => (field.optionLabel ? field.optionLabel(doc) : doc.name ?? doc.title);

/** Pick one document of another collection (e.g. a city). Stores its id. Type to search. */
export function RelationSelect({ field, value, onChange, disabled }) {
  const [search, setSearch] = useState('');
  const { options, loading, error } = useRelationOptions(field.collection, search.trim());
  const [selected, setSelected] = useState(null);

  // Keep the chosen record in the list even when the search hides it.
  const known = options.find((doc) => doc.id === value) ?? (selected?.id === value ? selected : null);
  const list = known && !options.some((doc) => doc.id === known.id) ? [known, ...options] : options;
  const empty = !loading && !error && list.length === 0;
  const noun = field.itemName || 'record';

  return (
    <div className="space-y-2">
      <input type="search" className="form-input" placeholder="Type to search…" value={search} disabled={disabled}
        aria-label={`Search ${field.label ?? field.name}`} onChange={(event) => setSearch(event.target.value)} />
      <select id={field.name} className="form-input" disabled={disabled} value={value || ''}
        onChange={(event) => {
          setSelected(options.find((doc) => doc.id === event.target.value) ?? null);
          onChange(event.target.value || null);
        }}>
        <option value="">{loading ? 'Loading…' : 'Select…'}</option>
        {list.map((doc) => <option key={doc.id} value={doc.id}>{labelOf(field, doc)}</option>)}
      </select>
      {error && <p role="alert" className="text-xs text-rose-600">Could not load the list: {error} Reload the page or sign in again.</p>}
      {empty && (
        <p className="text-xs text-amber-700">
          {search ? `No ${noun} matches “${search}”.` : `No ${field.collection} found yet. Add some in the ${field.collection} section first, or bulk upload them.`}
        </p>
      )}
    </div>
  );
}

/** Pick several documents of another collection. Stores an array of ids. */
export function RelationMultiSelect({ field, value = [], onChange, disabled }) {
  const { options, error } = useRelationOptions(field.collection);
  const [filter, setFilter] = useState('');
  const visible = options.filter((doc) => labelOf(field, doc).toLowerCase().includes(filter.toLowerCase()));

  const toggle = (id) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);

  return (
    <div className="rounded-lg border border-slate-300 bg-white p-2">
      <input className="form-input mb-2" placeholder="Filter…" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <div className="max-h-40 space-y-1 overflow-y-auto">
        {visible.map((doc) => (
          <label key={doc.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-brand" disabled={disabled} checked={value.includes(doc.id)} onChange={() => toggle(doc.id)} />
            {labelOf(field, doc)}
          </label>
        ))}
        {error && <p role="alert" className="text-xs text-rose-600">Could not load the list: {error}</p>}
        {!error && visible.length === 0 && <p className="text-xs text-slate-500">Nothing found.</p>}
      </div>
      <p className="mt-2 text-xs text-slate-500">{value.length} selected</p>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ResourceEditor from '../../components/content/ResourceEditor.jsx';
import { resourceService } from '../../services/resourceService.js';
import { footer } from '../../resources/settings.js';
import { menus } from '../../resources/content.js';

const TABS = [
  { key: 'main', label: 'Main menu (header)' },
  { key: 'footer', label: 'Footer (links, contact, logos)' },
];

/** One screen for the header menu and everything in the website footer. */
export default function NavigationPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'footer' ? 'footer' : 'main';
  const [mainMenuId, setMainMenuId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    resourceService.list('menus', { limit: 20 })
      .then((result) => {
        const list = result.items ?? result;
        setMainMenuId(list.find((menu) => menu.name === 'main')?.id ?? null);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <div role="tablist" aria-label="Menus and footer" className="mb-6 flex flex-wrap gap-2 border-b border-slate-200">
        {TABS.map((item) => (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={tab === item.key}
            onClick={() => setParams(item.key === 'main' ? {} : { tab: item.key })}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${tab === item.key ? 'border-brand text-brand' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'footer' && <ResourceEditor key="footer" resource={footer} embedded />}
      {tab === 'main' && (mainMenuId
        ? <ResourceEditor key="main-menu" resource={menus} id={mainMenuId} embedded />
        : <p className="text-sm text-slate-500">{error || 'Loading the main menu…'}</p>)}
    </div>
  );
}

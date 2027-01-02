import React, { useEffect, useMemo } from 'react';
import Link from './Link';
import { useXFactorRows } from '../utils/xfactor';
import { crumbsFor, breadcrumbLd, syllabusName, pyqPaperName } from '../utils/seo';

// Breadcrumb trail shown quietly at the bottom of inner pages, just above the footer, plus the matching data for Google on every page.
const LD_ID = 'seo-breadcrumbs-jsonld';
const OLD_IDS = ['ca-breadcrumbs-jsonld', 'resource-breadcrumbs-jsonld'];

function Trail({ path, lastName, navigate }) {
  const crumbs = useMemo(() => crumbsFor(path, lastName), [path, lastName]);

  useEffect(() => {
    OLD_IDS.forEach((id) => document.getElementById(id)?.remove());
    let el = document.getElementById(LD_ID);
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = LD_ID;
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(breadcrumbLd(crumbs));
    return () => { document.getElementById(LD_ID)?.remove(); };
  }, [crumbs]);

  // Main pages (Home > XFactor) are already in the menu, so the strip is shown only on inner pages.
  // Google still gets the trail for every page from the data above.
  if (crumbs.length < 3) return null;

  return (
    <nav aria-label="Breadcrumb" className="bg-[#FEFAF0] px-4 sm:px-6 lg:px-8">
      <ol className="max-w-7xl mx-auto flex items-center gap-1.5 py-2 text-[11px] text-[#7A6B5D] overflow-x-auto whitespace-nowrap list-none m-0" style={{ scrollbarWidth: 'none' }}>
        {crumbs.map((c, i) => {
          const isLast = i === crumbs.length - 1;
          return (
            <li key={c.path} className={`flex items-center gap-1.5 ${isLast ? 'min-w-[7rem]' : 'shrink-0'}`}>
              {i > 0 && <span aria-hidden="true" className="opacity-60">›</span>}
              {isLast ? (
                <span aria-current="page" className="truncate">{c.name}</span>
              ) : (
                <Link to={c.path} navigate={navigate} className="text-[#7A6B5D] no-underline hover:text-[#8C3A27] hover:underline underline-offset-4 py-1">{c.name}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function XFactorTrail({ path, slug, navigate }) {
  const { rows } = useXFactorRows();
  const v = rows.find((r) => r.slug === slug);
  return <Trail path={path} lastName={v ? v.title : ''} navigate={navigate} />;
}

const findTitle = (list, slug) => {
  const x = (list || []).find((r) => String(r.slug || r.Slug || '').toLowerCase() === slug);
  return x ? String(x.Title || x.title || '').trim() : '';
};

export default function Breadcrumbs({ path, cmsData, landing, navigate }) {
  const p = String(path || '/').split('?')[0].split('#')[0].toLowerCase().replace(/\/+$/, '') || '/';
  if (p === '/') return null;
  const slug = p.split('/').pop();
  if (p.startsWith('/xfactor/') && p !== '/xfactor/all') return <XFactorTrail path={p} slug={slug} navigate={navigate} />;

  let lastName = '';
  if (landing) lastName = landing.h1;
  else if (p.startsWith('/current-affairs/')) lastName = findTitle(cmsData?.currentAffairs, slug);
  else if (p.startsWith('/resources/')) {
    lastName = findTitle(cmsData?.resources, slug);
    if (lastName && p.includes('/upsc-syllabus/')) lastName = syllabusName(lastName);
    else if (lastName && p.includes('/pyqs/')) lastName = pyqPaperName(lastName);
  }
  return <Trail path={p} lastName={lastName} navigate={navigate} />;
}

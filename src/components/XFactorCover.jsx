import React, { useEffect, useState } from 'react';
import { getSecondaryImageUrl } from '../utils/urlUtils';

// Picture for an XFactor item: YouTube thumbnail if it has a video, otherwise the banner from its content.
// If there is no picture (or it does not load), a designed cover in the series colours is shown.
const COLORS = {
  beyond: ['#E8A33D', '#2A1E18', '#8C3A27'],
  daap: ['#8C3A27', '#FEFAF0', '#E8A33D'],
  vijaya: ['#2A1E18', '#E8A33D', '#8C3A27'],
};
const NAMES = { beyond: 'Beyond Your Preparation', daap: 'DAAP', vijaya: 'Vijayapatham' };

export default function XFactorCover({ item, large = false, className = '' }) {
  const list = item.video
    // both sizes are 16:9, so there are no black bars (hqdefault has them)
    ? [...(large ? ['maxresdefault'] : []), 'mqdefault'].map((s) => `https://i.ytimg.com/vi/${item.video.id}/${s}.jpg`)
    : item.image ? Array.from(new Set([item.image, getSecondaryImageUrl(item.image)])).filter(Boolean) : [];
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); }, [item.slug]);

  if (n < list.length) {
    return (
      <img key={list[n]} src={list[n]} alt="" loading={large ? 'eager' : 'lazy'} referrerPolicy="no-referrer"
        onLoad={(e) => { if (item.video && e.currentTarget.naturalWidth <= 120) setN(n + 1); /* YouTube's grey "no picture" image */ }}
        onError={() => setN(n + 1)} className={`absolute inset-0 w-full h-full object-cover ${className}`} />
    );
  }
  const [bg, fg, accent] = COLORS[item.section] || COLORS.beyond;
  return (
    <span aria-hidden="true" className={`absolute inset-0 overflow-hidden flex items-end ${className}`} style={{ background: bg, color: fg, containerType: 'inline-size' }}>
      <span className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)', backgroundSize: '16px 16px' }} />
      <span className="absolute leading-none" style={{ right: '4%', top: '4%', fontSize: '42cqw', fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700, color: accent, transform: 'rotate(-8deg)' }}>X</span>
      <span className="relative p-[6%] leading-tight" style={{ fontSize: '8.5cqw', fontFamily: 'var(--font-hand), Kalam, cursive', fontWeight: 700 }}>{NAMES[item.section]}</span>
    </span>
  );
}

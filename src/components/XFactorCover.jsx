import React, { useEffect, useState } from 'react';
import { getSecondaryImageUrl } from '../utils/urlUtils';

// Picture for an XFactor item, in this order:
//   YouTube picture (tall one for a Short) -> banner from the content -> designed cover in the series colours.
// wide: the frame is landscape. A tall picture is then shown whole, over a blurred copy of itself.
const COLORS = {
  beyond: ['#E8A33D', '#2A1E18', '#8C3A27'],
  daap: ['#8C3A27', '#FEFAF0', '#E8A33D'],
  vijaya: ['#2A1E18', '#E8A33D', '#8C3A27'],
};
const NAMES = { beyond: 'Beyond Your Preparation', daap: 'DAAP', vijaya: 'Vijayapatham' };

export default function XFactorCover({ item, large = false, wide = true, className = '' }) {
  const yt = (n) => `https://i.ytimg.com/vi/${item.video.id}/${n}.jpg`;
  const list = [
    // oar2 = YouTube's tall picture (Shorts only). The others are 16:9, so there are no black bars.
    ...(item.video ? [...(item.video.short ? ['oar2', 'maxresdefault'] : large ? ['maxresdefault'] : []), 'mqdefault'].map(yt) : []),
    ...(item.image ? [item.image, getSecondaryImageUrl(item.image)] : []),
  ].filter((u, i, a) => u && a.indexOf(u) === i);
  const [n, setN] = useState(0);
  useEffect(() => { setN(0); }, [item.slug]);

  if (n < list.length) {
    const src = list[n];
    const tall = wide && src.includes('/oar2.jpg');
    const next = () => setN((k) => (k === n ? n + 1 : k));
    const common = { alt: '', loading: large ? 'eager' : 'lazy', referrerPolicy: 'no-referrer', draggable: false };
    return (
      <>
        {tall && <img {...common} src={src} aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" style={{ filter: 'blur(18px) brightness(.65)', transform: 'scale(1.2)' }} />}
        <img key={src} {...common} src={src}
          onLoad={(e) => { if (src.includes('ytimg.com') && e.currentTarget.naturalWidth <= 120) next(); /* YouTube's grey "no picture" image */ }}
          onError={next}
          className={`absolute inset-0 w-full h-full ${tall ? 'object-contain' : 'object-cover'} ${className}`} />
      </>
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

import React, { useState } from 'react';

// Click-to-play YouTube video: loads the player only when clicked, so the page stays fast
export default function YouTubeLite({ id, title, portrait = false }) {
  const [play, setPlay] = useState(false);
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-[3px] border-[#2A1E18] bg-black" style={{ aspectRatio: portrait ? '9 / 16' : '16 / 9', boxShadow: '6px 6px 0 #8C3A27' }}>
      {play ? (
        <iframe
          className="absolute inset-0 w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlay(true)} aria-label={`Play video: ${title}`} className="absolute inset-0 w-full h-full group cursor-pointer">
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt={title} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 bg-black/25 group-hover:bg-black/10 transition-colors" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-20 h-20 rounded-full bg-[#8C3A27] border-[3px] border-[#FEFAF0] shadow-lg group-hover:scale-110 transition-transform">
            <svg viewBox="0 0 24 24" className="w-9 h-9 ml-1" fill="#FEFAF0"><path d="M8 5v14l11-7z" /></svg>
          </span>
        </button>
      )}
    </div>
  );
}

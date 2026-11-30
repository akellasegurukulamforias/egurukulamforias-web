import React, { useState, useEffect } from 'react';
import { ExternalLink, Play, ListVideo, Lock, Unlock } from 'lucide-react';
import { YOUTUBE_VIDEOS, PLAYLISTS, SHORTS, SHORT_IDS, CHANNEL_URL } from '../data/youtubeVideos';

const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

// Tablet styled like the YouTube app. Landscape videos play on the tablet;
// Shorts (and short-only playlists) automatically switch to a portrait phone frame.
export default function PhoneVideoPlayer({ items, kicker, heading, sub, id: sectionId, embedded = false, activeKey } = {}) {
  // Custom mode: `items` = [{ id, title, short }] (e.g. links added in the sheet). No tabs, no channel playlists.
  const custom = Array.isArray(items) && items.length > 0;
  const videos = custom ? items : YOUTUBE_VIDEOS;
  const isShort = (v) => !!(v && (v.short || SHORT_IDS.has(v.id)));
  const [current, setCurrent] = useState(videos[0]);
  const [playing, setPlaying] = useState(false);
  const [tab, setTab] = useState('videos'); // 'videos' | 'shorts' | 'playlists'
  const [playlist, setPlaylist] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (unlocked) return undefined;
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, [unlocked]);

  // Parent can pick a video (e.g. from the "Watch video" button on an update): play it and unlock
  useEffect(() => {
    if (!activeKey) return;
    const v = videos.find((x) => x.id === activeKey.id);
    if (v) { setPlaylist(null); setCurrent(v); setPlaying(true); setUnlocked(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey]);

  const choose = (v) => { setPlaylist(null); setCurrent(v); setPlaying(true); };
  const choosePlaylist = (pl) => { setPlaylist(pl); setPlaying(true); };

  const portrait = playlist ? (SHORT_IDS.has(playlist.cover) && playlist.count <= 10) : isShort(current);
  const title = playlist ? playlist.title : current.title;
  const coverId = playlist ? playlist.cover : current.id;
  const src = playlist
    ? `https://www.youtube-nocookie.com/embed/videoseries?list=${playlist.id}&autoplay=1&rel=0&playsinline=1`
    : `https://www.youtube-nocookie.com/embed/${current.id}?autoplay=1&rel=0&playsinline=1`;

  const player = (
    <div className="relative w-full h-full bg-black">
      {playing ? (
        <iframe key={(playlist ? playlist.id : current.id) + (portrait ? 'p' : 'l')} className="absolute inset-0 w-full h-full" src={src} title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title}`} className="absolute inset-0 w-full h-full group">
          <img src={`https://i.ytimg.com/vi/${coverId}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 bg-black/30 group-hover:bg-black/15 transition" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-[#FF0000] flex items-center justify-center group-hover:scale-110 transition">
            <Play size={28} fill="white" className="ml-1" />
          </span>
        </button>
      )}
    </div>
  );

  return (
    <section id={sectionId} className={embedded ? '' : custom ? 'py-10 px-4 sm:px-6 lg:px-8' : 'py-14 md:py-20 px-4 sm:px-6 lg:px-8'}>
      {!embedded && <div className="max-w-6xl mx-auto text-center space-y-3 mb-10">
        <p className="text-xs font-bold tracking-[0.3em] text-[#8C3A27]">{kicker || 'WATCH · LEARN · REPEAT'}</p>
        <h2 className="font-['Caveat'] text-5xl md:text-6xl font-bold text-[#2A1E18] leading-tight">{heading || 'Learn on our YouTube channel'}</h2>
        <p className="font-['Kalam'] text-xl text-[#5C4028]">{sub || 'Pick any video, short or playlist and watch it right here, just like the YouTube app.'}</p>
      </div>}

      <div className="max-w-5xl mx-auto rounded-[28px] md:rounded-[40px] bg-[#1b1b1f] p-2.5 md:p-4 border-[3px] border-[#2A1E18]" style={{ boxShadow: '10px 10px 0 #8C3A27' }}>
        <div className={`relative rounded-[20px] md:rounded-[28px] overflow-hidden bg-[#0f0f0f] text-white flex flex-col h-auto md:h-[min(640px,84vh)] ${unlocked ? '' : 'max-h-[520px] md:max-h-none'}`}>
          {/* Lock screen: tap to unlock */}
          <button
            type="button"
            onClick={() => setUnlocked(true)}
            aria-label="Tap to unlock the video player"
            aria-hidden={unlocked}
            tabIndex={unlocked ? -1 : 0}
            className="absolute inset-0 z-30 flex flex-col items-center justify-between py-8 md:py-10 text-white cursor-pointer overflow-hidden"
            style={{
              opacity: unlocked ? 0 : 1,
              transform: unlocked ? 'translateY(-8%) scale(1.03)' : 'none',
              pointerEvents: unlocked ? 'none' : 'auto',
              transition: 'opacity .55s ease, transform .55s ease',
              background: 'linear-gradient(160deg, #2A1E18 0%, #4a2a1f 55%, #8C3A27 120%)',
            }}
          >
            <img src={thumb(videos[0].id)} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover opacity-25 blur-md scale-110" />
            <div className="relative flex flex-col items-center text-center px-6">
              <Lock size={18} className="opacity-80 mb-2" />
              <div className="text-6xl md:text-7xl font-light tracking-tight leading-none" style={{ color: '#fff' }}>
                {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false })}
              </div>
              <div className="mt-2 text-sm md:text-base text-white/80">
                {now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
              </div>
            </div>
            <div className="relative flex flex-col items-center gap-3 px-6 text-center">
              <span className="w-14 h-14 rounded-full bg-white/15 border border-white/30 flex items-center justify-center backdrop-blur-sm">
                <Play size={22} fill="#fff" />
              </span>
              <div className="font-['Caveat'] text-3xl md:text-4xl font-bold" style={{ color: '#fff' }}>IAS For All</div>
              <div className="text-xs text-white/70">{custom ? 'Latest videos' : 'Videos · Shorts · Playlists'}</div>
              <div className="mt-2 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white text-[#2A1E18] text-sm font-bold animate-pulse">
                <Unlock size={15} /> Tap to unlock
              </div>
            </div>
          </button>
          {/* App bar */}
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#8C3A27] flex items-center justify-center font-bold text-sm shrink-0">e</span>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight truncate" style={{ color: '#fff' }}>IAS For All</div>
                <div className="text-[11px] text-white/60 leading-tight">@IASForAll</div>
              </div>
            </div>
            <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white text-black text-xs font-bold">
              Subscribe <ExternalLink size={12} />
            </a>
          </div>

          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            {/* Player area */}
            <div className="md:flex-1 min-w-0 min-h-0 p-3 md:p-4 flex flex-col">
              {portrait ? (
                <div className="flex justify-center md:flex-1 md:min-h-0">
                  {/* Portrait phone frame (Shorts) */}
                  <div className="relative rounded-[30px] bg-black border-[6px] border-[#2a2a30] overflow-hidden shadow-[0_0_0_2px_#000]"
                    style={{ aspectRatio: '9 / 16', height: 'min(460px, 62vh)', maxHeight: '100%' }}>
                    <span className="absolute top-1.5 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full bg-black z-10 pointer-events-none" />
                    {player}
                  </div>
                </div>
              ) : (
                <div className="w-full rounded-xl overflow-hidden" style={{ aspectRatio: '16 / 9' }}>{player}</div>
              )}
              <h3 className="mt-3 text-base md:text-lg font-bold leading-snug line-clamp-2 shrink-0" style={{ color: '#fff' }}>{title}</h3>
              <p className="text-xs text-white/60 mt-1 shrink-0">
                {playlist ? `Playlist · ${playlist.count} ${playlist.count === 1 ? 'video' : 'videos'} · use next/previous in the player` : portrait ? 'IAS For All · Short' : `IAS For All${current.dur ? ' · ' + current.dur : ''}`}
              </p>
            </div>

            {/* List column */}
            <div className="md:w-[340px] lg:w-[380px] min-h-0 flex flex-col border-t md:border-t-0 md:border-l border-white/10 h-[420px] md:h-auto md:flex-none">
              {!custom && <div className="px-3 pt-2 pb-1 flex gap-2 shrink-0" role="tablist">
                {[['videos', 'Videos'], ['shorts', 'Shorts'], ['playlists', 'Playlists']].map(([k, label]) => (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${tab === k ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                    {label}
                  </button>
                ))}
              </div>}
              <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-3 pt-3" style={{ scrollbarWidth: 'thin' }}>
                {(custom || tab === 'videos') && (
                  <div className="space-y-1.5">
                    {videos.map((v) => (
                      <button key={v.id} type="button" onClick={() => choose(v)}
                        className={`w-full flex gap-2.5 p-1.5 rounded-lg text-left transition ${!playlist && current.id === v.id ? 'bg-white/15' : 'hover:bg-white/10'}`}>
                        <span className="relative shrink-0 w-[140px] rounded-md overflow-hidden bg-black" style={{ aspectRatio: '16 / 9' }}>
                          <img src={thumb(v.id)} alt="" loading="lazy" className="w-full h-full object-cover" />
                          {v.dur && <span className="absolute bottom-1 right-1 px-1 rounded bg-black/80 text-[10px] font-semibold">{v.dur}</span>}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold leading-snug line-clamp-3">{v.title}</span>
                          <span className="block text-[11px] text-white/55 mt-1">IAS For All</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {!custom && tab === 'shorts' && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {SHORTS.map((v) => (
                      <button key={v.id} type="button" onClick={() => choose(v)} title={v.title}
                        className={`relative rounded-lg overflow-hidden bg-black text-left ${!playlist && current.id === v.id ? 'ring-2 ring-white' : 'hover:opacity-90'}`} style={{ aspectRatio: '9 / 16' }}>
                        <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 p-1.5 pt-6 bg-gradient-to-t from-black/90 to-transparent text-[10px] font-semibold leading-tight line-clamp-3">{v.title}</span>
                      </button>
                    ))}
                  </div>
                )}
                {!custom && tab === 'playlists' && (
                  <div className="space-y-1.5">
                    {PLAYLISTS.map((pl) => (
                      <button key={pl.id} type="button" onClick={() => choosePlaylist(pl)}
                        className={`w-full flex gap-2.5 p-1.5 rounded-lg text-left transition ${playlist?.id === pl.id ? 'bg-white/15' : 'hover:bg-white/10'}`}>
                        <span className="relative shrink-0 w-[140px] rounded-md overflow-hidden bg-black" style={{ aspectRatio: '16 / 9' }}>
                          <img src={thumb(pl.cover)} alt="" loading="lazy" className="w-full h-full object-cover" />
                          <span className="absolute inset-y-0 right-0 w-[38%] bg-black/75 flex flex-col items-center justify-center text-[11px] font-bold">
                            <ListVideo size={16} />
                            <span>{pl.count}</span>
                          </span>
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold leading-snug line-clamp-3">{pl.title}</span>
                          <span className="block text-[11px] text-white/55 mt-1">Playlist · {pl.count} {pl.count === 1 ? 'video' : 'videos'}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {!custom && <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="block text-center text-xs underline text-white/70 py-3">See all videos on YouTube</a>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useState } from 'react';

export default function HeroImage() {
  const sources = [
    '/images/hero-1440.webp',
    '/images/Hero_Section.png',
    '/images/Hero_Section.webp',
    '/images/Hero_Section.jpg',
    '/images/hero_section.png',
    '/images/hero_section.webp',
    '/images/hero_section.jpg'
  ];

  const [sourceIndex, setSourceIndex] = useState(0);

  const handleError = () => {
    if (sourceIndex < sources.length - 1) {
      setSourceIndex(prev => prev + 1);
    }
  };

  return (
    <div className="hero-image-container relative flex justify-center items-center w-full h-full min-h-[380px]">
      <img
        src={sources[sourceIndex]}
        srcSet={sourceIndex === 0 ? '/images/hero-720.webp 720w, /images/hero-1080.webp 1080w, /images/hero-1440.webp 1440w' : undefined}
        sizes="(min-width: 1280px) 720px, (min-width: 1024px) 50vw, 94vw"
        alt="Gurukulam Learning"
        width="1440" height="1075" fetchpriority="high" decoding="async"
        onError={handleError}
        className="w-full h-auto max-w-[720px] object-contain hero-blend-image"
      />
    </div>
  );
}

import Image from 'next/image';
import React, { useEffect, useRef, useState } from 'react';
import { cleanImageUrl } from '@/utilities/utils';

const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'ogg', 'mkv', 'avi'];

const isVideoUrl = (url: string) => {
  const path = url.split('?')[0].toLowerCase();
  return VIDEO_EXTENSIONS.includes(path.split('.').pop() || '');
};

export interface CardMedia {
  type: 'image' | 'video';
  url: string;
}

type MediaItem = { name?: string; image?: string | null; video?: string | null; multiple_images?: string[] | null };

/**
 * The media a product card can swipe through, in the product page's order: `video`, then
 * `multiple_images` (images or videos). Falls back to the main image when there is none.
 */
export const getCardMediaList = (item: MediaItem): CardMedia[] => {
  const urls = [item.video, ...(Array.isArray(item.multiple_images) ? item.multiple_images : [])]
    .map((url) => cleanImageUrl(url))
    .filter(Boolean);
  const unique = urls.filter((url, index) => urls.indexOf(url) === index);
  if (unique.length > 0) return unique.map((url) => ({ type: isVideoUrl(url) ? 'video' : 'image', url }));
  const image = cleanImageUrl(item.image);
  return image ? [{ type: 'image', url: image }] : [];
};

// Plays muted and looped only while it is the visible slide of a card that is on screen
export const CardVideo = ({ url, poster, label }: { url: string; poster?: string; label: string }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.6 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [url]);

  return (
    <video
      ref={videoRef}
      src={url}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
      className="absolute inset-0 w-full h-full object-cover"
    />
  );
};

interface ItemCardMediaProps {
  item: MediaItem;
  sizes?: string;
}

// Fills its (relative) parent. With more than one media it swipes (scroll-snap), with dots and,
// where the device can hover (mouse/trackpad), arrows on hover. Controls stop the click so they don't open the product.
const ItemCardMedia = ({ item, sizes = '(max-width: 768px) 50vw, 25vw' }: ItemCardMediaProps) => {
  const media = getCardMediaList(item);
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const alt = item.name || 'product image';
  const poster = cleanImageUrl(item.image) || undefined;

  if (media.length === 0) {
    return <Image src="/logo.svg" alt={alt} fill sizes={sizes} style={{ objectFit: 'cover' }} />;
  }

  const goTo = (event: React.MouseEvent, target: number) => {
    event.preventDefault();
    event.stopPropagation();
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(0, Math.min(media.length - 1, target));
    track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
  };

  const onScroll = () => {
    const track = trackRef.current;
    if (track && track.clientWidth > 0) setIndex(Math.round(track.scrollLeft / track.clientWidth));
  };

  return (
    <div className="absolute inset-0">
      <div
        ref={trackRef}
        onScroll={media.length > 1 ? onScroll : undefined}
        className="w-full h-full flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {media.map((entry, position) => (
          <div key={entry.url} className="relative shrink-0 w-full h-full snap-start snap-always">
            {entry.type === 'video' ? (
              <CardVideo url={entry.url} poster={poster} label={alt} />
            ) : (
              <Image
                src={entry.url}
                alt={position === 0 ? alt : `${alt} ${position + 1}`}
                fill
                sizes={sizes}
                loading={position === 0 ? undefined : 'lazy'}
                style={{ objectFit: 'cover' }}
              />
            )}
          </div>
        ))}
      </div>

      {media.length > 1 && (
        <>
          {/* dots */}
          <div className="absolute bottom-[.6vw] mob:bottom-[2vw] left-1/2 -translate-x-1/2 flex gap-[.3vw] mob:gap-[1vw] pointer-events-none">
            {media.map((entry, position) => (
              <span
                key={entry.url}
                className={`h-[.4vw] mob:h-[1.4vw] rounded-full transition-all ${
                  position === index ? 'w-[1vw] mob:w-[3.4vw] bg-white' : 'w-[.4vw] mob:w-[1.4vw] bg-white/60'
                }`}
              />
            ))}
          </div>

          {/* arrows: only on devices that can hover, so touch taps never hit them */}
          {index > 0 && (
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(event) => goTo(event, index - 1)}
              className="hidden [@media(hover:hover)]:flex absolute left-[.5vw] top-1/2 -translate-y-1/2 w-[1.8vw] h-[1.8vw] rounded-full bg-white/90 shadow items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#231F20" strokeWidth="2.5">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          )}
          {index < media.length - 1 && (
            <button
              type="button"
              aria-label="Next photo"
              onClick={(event) => goTo(event, index + 1)}
              className="hidden [@media(hover:hover)]:flex absolute right-[.5vw] top-1/2 -translate-y-1/2 w-[1.8vw] h-[1.8vw] rounded-full bg-white/90 shadow items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#231F20" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default ItemCardMedia;

import Image from 'next/image';
import React, { useEffect, useRef } from 'react';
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

/**
 * The media a product card shows: the first of the item's media, in the same order as the product
 * page (`video`, then `multiple_images`, which can hold images or videos), else the main image.
 */
export const getCardMedia = (item: {
  image?: string | null;
  video?: string | null;
  multiple_images?: string[] | null;
}) => {
  const first = cleanImageUrl(
    item.video || (Array.isArray(item.multiple_images) ? item.multiple_images.find(Boolean) : null)
  );
  if (first) return { type: isVideoUrl(first) ? 'video' : 'image', url: first } as CardMedia;
  const image = cleanImageUrl(item.image);
  return image ? ({ type: 'image', url: image } as CardMedia) : null;
};

interface ItemCardMediaProps {
  item: { name?: string; image?: string | null; video?: string | null; multiple_images?: string[] | null };
  sizes?: string;
}

// Fills its (relative) parent. Videos play muted and looped only while the card is on screen.
const ItemCardMedia = ({ item, sizes = '(max-width: 768px) 50vw, 25vw' }: ItemCardMediaProps) => {
  const media = getCardMedia(item);
  const videoRef = useRef<HTMLVideoElement>(null);
  const alt = item.name || 'product image';

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [media?.url]);

  if (media?.type === 'video') {
    const poster = cleanImageUrl(item.image) || undefined;
    return (
      <video
        ref={videoRef}
        src={media.url}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={alt}
        className="absolute inset-0 w-full h-full object-cover"
      />
    );
  }

  return <Image src={media?.url || '/logo.svg'} alt={alt} fill sizes={sizes} style={{ objectFit: 'cover' }} />;
};

export default ItemCardMedia;

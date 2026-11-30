import React from 'react';
import { Film, Play } from 'lucide-react';
import { detectMediaKind, getEmbedVideoUrl, getVideoThumbnailUrl } from '../../lib/mediaUtils';

interface MediaRendererProps {
  src?: string;
  alt?: string;
  mediaType?: 'image' | 'video';
  mode?: 'thumbnail' | 'player';
  className?: string;
  showVideoBadge?: boolean;
  controls?: boolean;
  autoPlay?: boolean;
}

/**
 * Unified image, HTML5 video, and YouTube/Vimeo embed renderer used across public and admin views.
 */
export const MediaRenderer: React.FC<MediaRendererProps> = ({
  src,
  alt = '',
  mediaType,
  mode = 'thumbnail',
  className = 'w-full h-full object-contain',
  showVideoBadge = true,
  controls = true,
  autoPlay = false,
}) => {
  const kind = detectMediaKind(src, mediaType);

  if (!src) return null;

  if (mode === 'player') {
    if (kind === 'embed') {
      const embedUrl = getEmbedVideoUrl(src);
      if (embedUrl) {
        return (
          <iframe
            src={embedUrl}
            title={alt || 'Project Video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            onClick={(e) => e.stopPropagation()}
            className={className}
          />
        );
      }
    }

    if (kind === 'video') {
      return (
        <video
          src={src}
          controls={controls}
          autoPlay={autoPlay}
          playsInline
          onClick={(e) => e.stopPropagation()}
          className={className}
        />
      );
    }

    return <img src={src} alt={alt} decoding="async" className={className} />;
  }

  // Thumbnail Mode
  if (kind === 'image') {
    return <img src={src} alt={alt} loading="lazy" decoding="async" className={className} />;
  }

  const ytThumb = kind === 'embed' ? getVideoThumbnailUrl(src) : null;

  return (
    <div className="relative w-full h-full bg-[#F5F6F8] overflow-hidden">
      {kind === 'video' ? (
        <video
          src={src}
          muted
          playsInline
          preload="metadata"
          className={className}
        />
      ) : ytThumb ? (
        <img src={ytThumb} alt={alt} loading="lazy" decoding="async" className={className} />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#F5F6F8] text-[#626B75] gap-2">
          <Film className="w-8 h-8 text-[#FF6B18]/70" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Video Stream</span>
        </div>
      )}

      {showVideoBadge && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="w-11 h-11 rounded-full bg-white/95 border border-[#FF6B18] text-[#171717] flex items-center justify-center shadow-lg">
            <Play className="w-4 h-4 fill-[#FF6B18] text-[#FF6B18] ml-0.5" />
          </span>
        </div>
      )}
    </div>
  );
};

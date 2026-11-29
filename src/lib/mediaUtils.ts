export type MediaKind = 'image' | 'video' | 'embed';

const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|ogg|ogv|mkv)(?:$|[?#])/i;

/**
 * Extracts a YouTube video ID from standard watch, short, shorts, or embed URLs.
 */
export function parseYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id || null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        return parsed.searchParams.get('v');
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live'].includes(parts[0])) {
        return parts[1];
      }
    }
  } catch {
    // Non-URL strings (like data URLs) are not YouTube links
  }
  return null;
}

/**
 * Extracts a Vimeo video ID from standard Vimeo URLs.
 */
export function parseVimeoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/(?:video\/)?(\d+)/);
      return match ? match[1] : null;
    }
  } catch {
    // Ignore invalid URLs
  }
  return null;
}

/**
 * Converts YouTube or Vimeo links into safe iframe embed URLs.
 */
export function getEmbedVideoUrl(url?: string): string | null {
  if (!url) return null;
  const ytId = parseYouTubeId(url);
  if (ytId) {
    return `https://www.youtube-nocookie.com/embed/${ytId}?rel=0`;
  }
  const vimeoId = parseVimeoId(url);
  if (vimeoId) {
    return `https://player.vimeo.com/video/${vimeoId}`;
  }
  return null;
}

/**
 * Returns a preview thumbnail URL for YouTube links when available.
 */
export function getVideoThumbnailUrl(url?: string): string | null {
  if (!url) return null;
  const ytId = parseYouTubeId(url);
  if (ytId) {
    return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  }
  return null;
}

/**
 * Classifies a media URL / explicit type into image, native video, or embed player.
 */
export function detectMediaKind(url?: string, explicitType?: 'image' | 'video'): MediaKind {
  if (!url) return explicitType === 'video' ? 'video' : 'image';
  if (getEmbedVideoUrl(url)) return 'embed';
  if (explicitType === 'video') return 'video';
  if (url.startsWith('data:video/') || VIDEO_EXT_REGEX.test(url)) return 'video';
  return 'image';
}

/**
 * Returns true if the media entry represents a video or embedded video stream.
 */
export function isVideoMedia(url?: string, explicitType?: 'image' | 'video'): boolean {
  return detectMediaKind(url, explicitType) !== 'image';
}

/**
 * Checks whether an uploaded File is a supported video format.
 */
export function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg|ogv|mkv)$/i.test(file.name);
}

/**
 * Checks whether an uploaded File is a supported image format.
 */
export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|bmp|svg)$/i.test(file.name);
}

/**
 * Counts photos and videos on a project consistently across cards, admin rows, and detail pages.
 */
export function getProjectMediaCounts(project: {
  photos?: Array<{ url: string; mediaType?: 'image' | 'video' }>;
  media?: string[];
}): { photoCount: number; videoCount: number; totalCount: number } {
  if (project.photos && project.photos.length > 0) {
    const videoCount = project.photos.filter((p) => isVideoMedia(p.url, p.mediaType)).length;
    const photoCount = project.photos.length - videoCount;
    return { photoCount, videoCount, totalCount: project.photos.length };
  }
  const fallbackTotal = project.media?.length ? project.media.length + 1 : 1;
  return { photoCount: fallbackTotal, videoCount: 0, totalCount: fallbackTotal };
}

/**
 * Formats a concise media count string (e.g. "6 Photos" or "6 Photos · 1 Video").
 */
export function formatMediaCountLabel(photoCount: number, videoCount: number): string {
  const photoPart = `${photoCount} ${photoCount === 1 ? 'Photo' : 'Photos'}`;
  if (videoCount <= 0) return photoPart;
  const videoPart = `${videoCount} ${videoCount === 1 ? 'Video' : 'Videos'}`;
  return `${photoPart} · ${videoPart}`;
}

/**
 * Generates responsive image URLs for Unsplash CDN while returning Supabase Storage or other URLs unchanged.
 */
export function getResponsiveImageUrl(url: string, targetWidth = 960): string {
  if (!url || !url.includes('images.unsplash.com')) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set('w', String(targetWidth));
    if (!parsed.searchParams.has('auto')) parsed.searchParams.set('auto', 'format');
    if (!parsed.searchParams.has('fit')) parsed.searchParams.set('fit', 'crop');
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Converts a browser data: URL into a binary File instance for Supabase Storage migration.
 */
export function dataUrlToFile(dataUrl: string, baseName = 'migrated-media'): File | null {
  try {
    const [header, base64Data] = dataUrl.split(',');
    if (!header || !base64Data) return null;
    const mimeMatch = header.match(/data:([^;]+);base64/i);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const ext = (mime.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], `${baseName}.${ext}`, { type: mime });
  } catch {
    return null;
  }
}

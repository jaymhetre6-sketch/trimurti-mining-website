import { createClient } from '@supabase/supabase-js';
import { CompanyProfile, GalleryItem, NewsItem, Project, Service, StorageBucketName } from '../types';
import {
  INITIAL_COMPANY_PROFILE,
  INITIAL_GALLERY,
  INITIAL_NEWS,
  INITIAL_PROJECTS,
  INITIAL_SERVICES,
} from './seedData';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isLiveSupabase = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project')
);

export const supabase = isLiveSupabase ? createClient(supabaseUrl, supabaseAnonKey) : null;

export const STORAGE_BUCKETS: Record<'PROJECTS' | 'DIRECTORS' | 'SITE', StorageBucketName> = {
  PROJECTS: 'project-media',
  DIRECTORS: 'director-photos',
  SITE: 'site-media',
};

export const STORAGE_KEYS = {
  PROJECTS: 'trimurti_projects',
  SERVICES: 'trimurti_services',
  GALLERY: 'trimurti_gallery',
  NEWS: 'trimurti_news',
  ENQUIRIES: 'trimurti_enquiries',
  AUDIT: 'trimurti_audit_logs',
  COMPANY_PROFILE: 'trimurti_company_profile',
  SESSION: 'trimurti_admin_session',
};

const DEAD_UNSPLASH_URL =
  'https://images.unsplash.com/photo-1541888946425-d0fbb18615f3?auto=format&fit=crop&w=1400&q=85';
export const FALLBACK_HERO_PHOTO_URL =
  'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1400&q=85';

export function getFromStorage<T>(key: string, defaultVal: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : defaultVal;
  } catch {
    return defaultVal;
  }
}

export function saveToStorage<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {
    console.error('Storage save error:', err);
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error(
        'Browser local storage limit reached. Configure Supabase Storage environment variables for unlimited large-scale photo uploads.'
      );
    }
  }
}

export function assertSupabaseOk(error: { message: string } | null, context: string): void {
  if (error) {
    throw new Error(`Supabase ${context} failed: ${error.message}`);
  }
}

export async function withTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs = 8000,
  context = 'request'
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s (${context}).`));
    }, timeoutMs);
  });
  try {
    return await Promise.race([Promise.resolve(promise), timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function initLocalStorage(): void {
  const existingProjects = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, []);
  if (existingProjects.length === 0) {
    saveToStorage(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  } else {
    let updatedNeeded = false;
    const migrated = existingProjects.map((p) => {
      let next = p;
      const seed = INITIAL_PROJECTS.find((ip) => ip.id === next.id || ip.slug === next.slug);
      if (!next.photos || next.photos.length === 0) {
        if (seed?.photos) {
          updatedNeeded = true;
          next = { ...next, photos: seed.photos };
        }
      }
      if (next.photos?.some((ph) => ph.url === DEAD_UNSPLASH_URL)) {
        updatedNeeded = true;
        next = {
          ...next,
          photos: next.photos.map((ph) =>
            ph.url === DEAD_UNSPLASH_URL
              ? {
                  ...ph,
                  url: seed?.photos?.find((sp) => sp.id === ph.id)?.url || FALLBACK_HERO_PHOTO_URL,
                }
              : ph
          ),
        };
      }
      if (next.media?.includes(DEAD_UNSPLASH_URL)) {
        updatedNeeded = true;
        next = {
          ...next,
          media: next.media.map((m) => (m === DEAD_UNSPLASH_URL ? FALLBACK_HERO_PHOTO_URL : m)),
        };
      }
      return next;
    });
    if (updatedNeeded) {
      saveToStorage(STORAGE_KEYS.PROJECTS, migrated);
    }
  }

  const existingServices = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, []);
  if (existingServices.length === 0) {
    saveToStorage(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
  } else if (existingServices.some((s) => s.image_url === DEAD_UNSPLASH_URL)) {
    saveToStorage(
      STORAGE_KEYS.SERVICES,
      existingServices.map((s) =>
        s.image_url === DEAD_UNSPLASH_URL
          ? {
              ...s,
              image_url:
                INITIAL_SERVICES.find((is) => is.id === s.id)?.image_url || FALLBACK_HERO_PHOTO_URL,
            }
          : s
      )
    );
  }

  if (!localStorage.getItem(STORAGE_KEYS.GALLERY)) {
    saveToStorage(STORAGE_KEYS.GALLERY, INITIAL_GALLERY);
  }

  const existingNews = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, []);
  if (existingNews.length === 0) {
    saveToStorage(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  } else if (existingNews.some((n) => n.cover_url === DEAD_UNSPLASH_URL)) {
    saveToStorage(
      STORAGE_KEYS.NEWS,
      existingNews.map((n) =>
        n.cover_url === DEAD_UNSPLASH_URL
          ? {
              ...n,
              cover_url:
                INITIAL_NEWS.find((inw) => inw.id === n.id)?.cover_url || FALLBACK_HERO_PHOTO_URL,
            }
          : n
      )
    );
  }

  if (!localStorage.getItem(STORAGE_KEYS.AUDIT)) {
    saveToStorage(STORAGE_KEYS.AUDIT, [
      {
        id: 'audit-01',
        action: 'SYSTEM_INIT',
        entity: 'System',
        entity_id: 'trimurti-core',
        details: { message: 'Local persistence initialized with verified baseline data' },
        created_at: new Date().toISOString(),
      },
    ]);
  }

  if (!localStorage.getItem(STORAGE_KEYS.COMPANY_PROFILE)) {
    saveToStorage(STORAGE_KEYS.COMPANY_PROFILE, INITIAL_COMPANY_PROFILE);
  } else {
    // Ensure required defaults remain intact without erasing user edits
    const storedProfile = getFromStorage<CompanyProfile | null>(STORAGE_KEYS.COMPANY_PROFILE, null);
    if (storedProfile && !storedProfile.details) {
      saveToStorage(STORAGE_KEYS.COMPANY_PROFILE, {
        ...INITIAL_COMPANY_PROFILE,
        ...storedProfile,
        details: INITIAL_COMPANY_PROFILE.details,
      });
    }
  }
}

if (typeof window !== 'undefined') {
  initLocalStorage();
}

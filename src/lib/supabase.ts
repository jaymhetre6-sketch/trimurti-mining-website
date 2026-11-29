import { createClient } from '@supabase/supabase-js';
import { Project, Service, GalleryItem, NewsItem, Enquiry, AuditLog, ProjectPhoto, ProjectPhotoCategory, CompanyProfile } from '../types';
import { INITIAL_PROJECTS, INITIAL_SERVICES, INITIAL_GALLERY, INITIAL_NEWS, INITIAL_COMPANY_PROFILE } from './seedData';
import { optimizeImage } from './imageOptimizer';
import { isImageFile, isVideoFile, isVideoMedia } from './mediaUtils';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isLiveSupabase = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project')
);

export const supabase = isLiveSupabase
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// ============================================================================
// LOCAL STORAGE MOCK ENGINE (Ensures complete offline/local testing functionality)
// ============================================================================
const STORAGE_KEYS = {
  PROJECTS: 'trimurti_projects',
  SERVICES: 'trimurti_services',
  GALLERY: 'trimurti_gallery',
  NEWS: 'trimurti_news',
  ENQUIRIES: 'trimurti_enquiries',
  AUDIT: 'trimurti_audit_logs',
  COMPANY_PROFILE: 'trimurti_company_profile',
  SESSION: 'trimurti_admin_session',
};

const getFromStorage = <T>(key: string, defaultVal: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultVal;
  } catch {
    return defaultVal;
  }
};

const DEAD_UNSPLASH_URL = 'https://images.unsplash.com/photo-1541888946425-d0fbb18615f3?auto=format&fit=crop&w=1400&q=85';
const REPLACEMENT_UNSPLASH_URL = 'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1400&q=85';

const saveToStorage = <T>(key: string, val: T): void => {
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
};

// Initialize seed data in storage if not present
const initLocalStorage = () => {
  const existingProjects = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, []);
  if (existingProjects.length === 0) {
    saveToStorage(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  } else {
    // Migration: ensure every existing project has rich photos array populated and no dead seed URLs
    let updatedNeeded = false;
    const migrated = existingProjects.map((p) => {
      let next = p;
      if (!next.photos || next.photos.length === 0) {
        const seed = INITIAL_PROJECTS.find((ip) => ip.id === next.id || ip.slug === next.slug);
        if (seed?.photos) {
          updatedNeeded = true;
          next = { ...next, photos: seed.photos };
        }
      }
      if (next.photos?.some((ph) => ph.url === DEAD_UNSPLASH_URL)) {
        updatedNeeded = true;
        const seed = INITIAL_PROJECTS.find((ip) => ip.id === next.id || ip.slug === next.slug);
        next = {
          ...next,
          photos: next.photos.map((ph) =>
            ph.url === DEAD_UNSPLASH_URL
              ? {
                  ...ph,
                  url: seed?.photos?.find((sp) => sp.id === ph.id)?.url || REPLACEMENT_UNSPLASH_URL,
                }
              : ph
          ),
        };
      }
      if (next.media?.includes(DEAD_UNSPLASH_URL)) {
        updatedNeeded = true;
        next = {
          ...next,
          media: next.media.map((m) => (m === DEAD_UNSPLASH_URL ? REPLACEMENT_UNSPLASH_URL : m)),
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
                INITIAL_SERVICES.find((is) => is.id === s.id)?.image_url || REPLACEMENT_UNSPLASH_URL,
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
                INITIAL_NEWS.find((inw) => inw.id === n.id)?.cover_url || REPLACEMENT_UNSPLASH_URL,
            }
          : n
      )
    );
  }
  if (!localStorage.getItem(STORAGE_KEYS.ENQUIRIES)) {
    saveToStorage(STORAGE_KEYS.ENQUIRIES, [
      {
        id: 'enq-01',
        name: 'Rajesh Sharma',
        email: 'r.sharma@conglom-infra.in',
        phone: '+91 98230 45678',
        company: 'Apex Infrastructure Group',
        service: 'Mining Services',
        message: 'Looking for overburden removal contractor for 45-hectare quarry expansion. Need timeline estimates.',
        status: 'in_review',
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 'enq-02',
        name: 'Vikram Deshmukh',
        email: 'deshmukh.v@maharoads.org',
        phone: '+91 94220 11223',
        company: 'Corridor Logistics Ltd',
        service: 'Road Construction',
        message: 'Requirement for heavy haul road formation and culvert construction connecting mining zone to highway.',
        status: 'new',
        created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
    ]);
  }
  if (!localStorage.getItem(STORAGE_KEYS.AUDIT)) {
    saveToStorage(STORAGE_KEYS.AUDIT, [
      {
        id: 'audit-01',
        action: 'SYSTEM_INIT',
        entity: 'System',
        entity_id: 'trimurti-core',
        details: { message: 'Database initialized with authentic baseline schema' },
        created_at: new Date().toISOString(),
      },
    ]);
  }
  if (!localStorage.getItem(STORAGE_KEYS.COMPANY_PROFILE)) {
    saveToStorage(STORAGE_KEYS.COMPANY_PROFILE, INITIAL_COMPANY_PROFILE);
  }
};

if (typeof window !== 'undefined') {
  initLocalStorage();
}

// Log audit trail
export const logAudit = async (action: string, entity: string, entity_id?: string, details?: any) => {
  const logEntry: AuditLog = {
    id: `audit-${Date.now()}`,
    action,
    entity,
    entity_id,
    details,
    created_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    try {
      await supabase.from('audit_logs').insert([logEntry]);
    } catch (e) {
      console.warn('Could not write to Supabase audit_logs:', e);
    }
  }

  const logs = getFromStorage<AuditLog[]>(STORAGE_KEYS.AUDIT, []);
  saveToStorage(STORAGE_KEYS.AUDIT, [logEntry, ...logs]);
};

// ============================================================================
// DATA ACCESS API (Transparent switch between Live Supabase and Mock Storage)
// ============================================================================

// --- PROJECTS ---
export const fetchProjects = async (publicOnly = true): Promise<Project[]> => {
  if (isLiveSupabase && supabase) {
    let query = supabase.from('projects').select('*').order('order_num', { ascending: true });
    if (publicOnly) {
      query = query.eq('status', 'published');
    }
    const { data, error } = await query;
    if (!error && data) return data as Project[];
    console.warn('Supabase projects fetch error, falling back to local data:', error);
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  return publicOnly ? local.filter((p) => p.status === 'published') : local;
};

export const fetchProjectBySlug = async (slug: string): Promise<Project | null> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('projects').select('*').eq('slug', slug).single();
    if (!error && data) return data as Project;
  }
  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  return local.find((p) => p.slug === slug) || null;
};

export const fetchProjectById = async (id: string): Promise<Project | null> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('projects').select('*').eq('id', id).single();
    if (!error && data) return data as Project;
  }
  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  return local.find((p) => p.id === id) || null;
};

export const saveProject = async (project: Partial<Project>): Promise<Project> => {
  const isNew = !project.id;
  const projectPhotos = project.photos || [];

  // Keep media array in sync with photo URLs
  const mediaUrls = projectPhotos.length > 0
    ? projectPhotos.map((p) => p.url)
    : (project.media && project.media.length > 0 ? project.media : []);

  const firstImageUrl = projectPhotos.find((p) => !isVideoMedia(p.url, p.mediaType))?.url;

  const projectToSave: Project = {
    id: project.id || `p-${Date.now()}`,
    title: project.title || 'Untitled Project',
    slug: project.slug || (project.title || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    category: project.category || 'Mining Operations',
    location: project.location || '',
    client: project.client || '',
    summary: project.summary || '',
    description: project.description || '',
    scope: project.scope || [],
    equipment: project.equipment || [],
    cover_url: project.cover_url || firstImageUrl || 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85',
    media: mediaUrls,
    photos: projectPhotos,
    status: project.status || 'published',
    featured: project.featured ?? false,
    order_num: project.order_num ?? 0,
    created_at: project.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase
      .from('projects')
      .upsert(projectToSave)
      .select()
      .single();
    if (!error && data) {
      await logAudit(isNew ? 'CREATE_PROJECT' : 'UPDATE_PROJECT', 'Project', projectToSave.id, { title: projectToSave.title });
      return data as Project;
    }
    console.warn('Supabase save error, persisting locally:', error);
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  const updated = isNew
    ? [projectToSave, ...local]
    : local.map((p) => (p.id === projectToSave.id ? projectToSave : p));
  saveToStorage(STORAGE_KEYS.PROJECTS, updated);
  await logAudit(isNew ? 'CREATE_PROJECT' : 'UPDATE_PROJECT', 'Project', projectToSave.id, { title: projectToSave.title });
  return projectToSave;
};

export const deleteProject = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    await supabase.from('projects').delete().eq('id', id);
  }
  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  saveToStorage(STORAGE_KEYS.PROJECTS, local.filter((p) => p.id !== id));
  await logAudit('DELETE_PROJECT', 'Project', id);
};

// ============================================================================
// PROJECT PHOTOS MANAGEMENT (UNLIMITED MULTIPLE UPLOAD, APPEND, REORDER, CATEGORIZE)
// ============================================================================

/**
 * Appends new photos to an existing or draft project without overwriting previous photos.
 * Supports unlimited additions anytime, even after project publication.
 */
export const addProjectPhotos = async (
  projectId: string,
  newPhotos: ProjectPhoto[]
): Promise<Project | null> => {
  const project = await fetchProjectById(projectId);
  if (!project) return null;

  const existingPhotos = project.photos || [];
  const maxExistingOrder = existingPhotos.reduce((max, p) => Math.max(max, p.order || 0), 0);

  const indexedNewPhotos: ProjectPhoto[] = newPhotos.map((photo, idx) => ({
    ...photo,
    order: photo.order || maxExistingOrder + idx + 1,
  }));

  const mergedPhotos = [...existingPhotos, ...indexedNewPhotos];

  return await saveProject({
    ...project,
    photos: mergedPhotos,
  });
};

/**
 * Updates caption, description, category, or metadata for an individual photo.
 */
export const updateProjectPhoto = async (
  projectId: string,
  photoId: string,
  updates: Partial<ProjectPhoto>
): Promise<Project | null> => {
  const project = await fetchProjectById(projectId);
  if (!project || !project.photos) return null;

  const updatedPhotos = project.photos.map((p) => (p.id === photoId ? { ...p, ...updates } : p));

  return await saveProject({
    ...project,
    photos: updatedPhotos,
  });
};

/**
 * Deletes an individual photo from a project.
 */
export const deleteProjectPhoto = async (
  projectId: string,
  photoId: string
): Promise<Project | null> => {
  const project = await fetchProjectById(projectId);
  if (!project || !project.photos) return null;

  const remainingPhotos = project.photos.filter((p) => p.id !== photoId);

  // If deleted item was the cover, choose next available image or default
  let coverUrl = project.cover_url;
  if (coverUrl === project.photos.find((p) => p.id === photoId)?.url) {
    coverUrl =
      remainingPhotos.find((p) => !isVideoMedia(p.url, p.mediaType))?.url ||
      'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85';
  }

  return await saveProject({
    ...project,
    cover_url: coverUrl,
    photos: remainingPhotos,
  });
};

/**
 * Replaces a photo image file while preserving its caption, description and category.
 */
export const replaceProjectPhoto = async (
  projectId: string,
  photoId: string,
  newUrl: string,
  mediaType?: 'image' | 'video'
): Promise<Project | null> => {
  return await updateProjectPhoto(projectId, photoId, {
    url: newUrl,
    ...(mediaType ? { mediaType } : {}),
    uploaded_at: new Date().toISOString(),
  });
};

/**
 * Reorders the photos array of a project (supporting drag and drop / move controls).
 */
export const reorderProjectPhotos = async (
  projectId: string,
  orderedPhotos: ProjectPhoto[]
): Promise<Project | null> => {
  const project = await fetchProjectById(projectId);
  if (!project) return null;

  const indexedPhotos = orderedPhotos.map((p, idx) => ({ ...p, order: idx + 1 }));

  return await saveProject({
    ...project,
    photos: indexedPhotos,
  });
};

// --- SERVICES ---
export const fetchServices = async (): Promise<Service[]> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('services').select('*').order('order_num', { ascending: true });
    if (!error && data) return data as Service[];
  }
  return getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
};

export const saveService = async (service: Partial<Service>): Promise<Service> => {
  const isNew = !service.id;
  const toSave: Service = {
    id: service.id || `s-${Date.now()}`,
    order_num: service.order_num || '01',
    title: service.title || 'Untitled Service',
    slug: service.slug || (service.title || 'service').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: service.description || '',
    details: service.details || '',
    icon: service.icon || 'HardHat',
    image_url: service.image_url || 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1400&q=85',
    is_active: service.is_active ?? true,
  };

  if (isLiveSupabase && supabase) {
    const { data } = await supabase.from('services').upsert(toSave).select().single();
    if (data) return data as Service;
  }

  const local = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
  const updated = isNew
    ? [...local, toSave]
    : local.map((s) => (s.id === toSave.id ? toSave : s));
  saveToStorage(STORAGE_KEYS.SERVICES, updated);
  await logAudit(isNew ? 'CREATE_SERVICE' : 'UPDATE_SERVICE', 'Service', toSave.id, { title: toSave.title });
  return toSave;
};

export const deleteService = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    await supabase.from('services').delete().eq('id', id);
  }
  const local = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
  saveToStorage(STORAGE_KEYS.SERVICES, local.filter((s) => s.id !== id));
  await logAudit('DELETE_SERVICE', 'Service', id);
};

// --- GALLERY ---
export const fetchGallery = async (): Promise<GalleryItem[]> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('gallery').select('*').order('order_num', { ascending: true });
    if (!error && data) return data as GalleryItem[];
  }
  return getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, INITIAL_GALLERY);
};

export const saveGalleryItem = async (item: Partial<GalleryItem>): Promise<GalleryItem> => {
  const isNew = !item.id;
  const resolvedUrl =
    item.image_url ||
    'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85';
  const toSave: GalleryItem = {
    id: item.id || `g-${Date.now()}`,
    title: item.title || 'Untitled Media',
    category: item.category || 'Mining Operations',
    image_url: resolvedUrl,
    media_type: item.media_type || (isVideoMedia(resolvedUrl) ? 'video' : 'image'),
    caption: item.caption || '',
    is_featured: item.is_featured ?? false,
    order_num: item.order_num ?? 0,
    created_at: item.created_at || new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('gallery').upsert(toSave).select().single();
    if (!error && data) return data as GalleryItem;
    // Fallback if gallery table has not yet migrated the media_type column
    const { media_type: _omit, ...legacyRow } = toSave;
    const { data: legacyData } = await supabase.from('gallery').upsert(legacyRow).select().single();
    if (legacyData) return { ...(legacyData as GalleryItem), media_type: toSave.media_type };
  }

  const local = getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, INITIAL_GALLERY);
  const updated = isNew ? [toSave, ...local] : local.map((g) => (g.id === toSave.id ? toSave : g));
  saveToStorage(STORAGE_KEYS.GALLERY, updated);
  await logAudit(isNew ? 'CREATE_GALLERY' : 'UPDATE_GALLERY', 'Gallery', toSave.id);
  return toSave;
};

export const deleteGalleryItem = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    await supabase.from('gallery').delete().eq('id', id);
  }
  const local = getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, INITIAL_GALLERY);
  saveToStorage(STORAGE_KEYS.GALLERY, local.filter((g) => g.id !== id));
  await logAudit('DELETE_GALLERY', 'Gallery', id);
};

// --- NEWS ---
export const fetchNews = async (publicOnly = true): Promise<NewsItem[]> => {
  if (isLiveSupabase && supabase) {
    let query = supabase.from('news').select('*').order('published_at', { ascending: false });
    if (publicOnly) {
      query = query.eq('is_published', true);
    }
    const { data, error } = await query;
    if (!error && data) return data as NewsItem[];
  }
  const local = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  return publicOnly ? local.filter((n) => n.is_published) : local;
};

export const saveNewsItem = async (news: Partial<NewsItem>): Promise<NewsItem> => {
  const isNew = !news.id;
  const toSave: NewsItem = {
    id: news.id || `n-${Date.now()}`,
    title: news.title || 'Untitled Update',
    slug: news.slug || (news.title || 'news').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    excerpt: news.excerpt || '',
    content: news.content || '',
    cover_url: news.cover_url || REPLACEMENT_UNSPLASH_URL,
    category: news.category || 'Operational Update',
    published_at: news.published_at || new Date().toISOString(),
    is_published: news.is_published ?? true,
    created_at: news.created_at || new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { data } = await supabase.from('news').upsert(toSave).select().single();
    if (data) return data as NewsItem;
  }

  const local = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  const updated = isNew ? [toSave, ...local] : local.map((n) => (n.id === toSave.id ? toSave : n));
  saveToStorage(STORAGE_KEYS.NEWS, updated);
  await logAudit(isNew ? 'CREATE_NEWS' : 'UPDATE_NEWS', 'News', toSave.id);
  return toSave;
};

export const deleteNewsItem = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    await supabase.from('news').delete().eq('id', id);
  }
  const local = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  saveToStorage(STORAGE_KEYS.NEWS, local.filter((n) => n.id !== id));
  await logAudit('DELETE_NEWS', 'News', id);
};

// --- ENQUIRIES (SUBMITTED PUBLICLY, ADMIN ONLY VIEW) ---
export const submitEnquiry = async (enquiry: Omit<Enquiry, 'id' | 'status' | 'created_at'>): Promise<boolean> => {
  const newEnquiry: Enquiry = {
    ...enquiry,
    id: `enq-${Date.now()}`,
    status: 'new',
    created_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { error } = await supabase.from('enquiries').insert([newEnquiry]);
    if (!error) return true;
    console.warn('Supabase enquiry insert failed, storing locally:', error);
  }

  const local = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  saveToStorage(STORAGE_KEYS.ENQUIRIES, [newEnquiry, ...local]);
  return true;
};

export const fetchEnquiries = async (): Promise<Enquiry[]> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('enquiries').select('*').order('created_at', { ascending: false });
    if (!error && data) return data as Enquiry[];
  }
  return getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
};

export const updateEnquiryStatus = async (id: string, status: Enquiry['status']): Promise<void> => {
  if (isLiveSupabase && supabase) {
    await supabase.from('enquiries').update({ status }).eq('id', id);
  }
  const local = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  saveToStorage(
    STORAGE_KEYS.ENQUIRIES,
    local.map((e) => (e.id === id ? { ...e, status } : e))
  );
  await logAudit('UPDATE_ENQUIRY_STATUS', 'Enquiry', id, { status });
};

export const deleteEnquiry = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    await supabase.from('enquiries').delete().eq('id', id);
  }
  const local = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  saveToStorage(STORAGE_KEYS.ENQUIRIES, local.filter((e) => e.id !== id));
  await logAudit('DELETE_ENQUIRY', 'Enquiry', id);
};

// --- AUDIT LOGS ---
export const fetchAuditLogs = async (): Promise<AuditLog[]> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100);
    if (!error && data) return data as AuditLog[];
  }
  return getFromStorage<AuditLog[]>(STORAGE_KEYS.AUDIT, []);
};

// --- COMPANY PROFILE & LEADERSHIP ---
export const fetchCompanyProfile = async (): Promise<CompanyProfile> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase
      .from('company_profile')
      .select('data')
      .eq('id', 'main')
      .single();
    if (!error && data?.data) {
      return data.data as CompanyProfile;
    }
  }
  return getFromStorage<CompanyProfile>(STORAGE_KEYS.COMPANY_PROFILE, INITIAL_COMPANY_PROFILE);
};

export const saveCompanyProfile = async (profile: CompanyProfile): Promise<CompanyProfile> => {
  const profileToSave: CompanyProfile = {
    ...profile,
    directors: [...(profile.directors || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    updated_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase
      .from('company_profile')
      .upsert({
        id: 'main',
        data: profileToSave,
        updated_at: profileToSave.updated_at,
      })
      .select('data')
      .single();
    if (!error && data?.data) {
      saveToStorage(STORAGE_KEYS.COMPANY_PROFILE, data.data as CompanyProfile);
      await logAudit('UPDATE_COMPANY_PROFILE', 'CompanyProfile', 'main', {
        companyName: profileToSave.companyName,
      });
      return data.data as CompanyProfile;
    }
    console.warn('Supabase company_profile save failed, persisting locally:', error);
  }

  saveToStorage(STORAGE_KEYS.COMPANY_PROFILE, profileToSave);
  await logAudit('UPDATE_COMPANY_PROFILE', 'CompanyProfile', 'main', {
    companyName: profileToSave.companyName,
  });
  return profileToSave;
};

// --- STORAGE UPLOAD WITH OPTIMIZATION ---
export const uploadMediaFile = async (
  file: File,
  shouldOptimize = true,
  onProgress?: (percent: number) => void
): Promise<string> => {
  const isVid = isVideoFile(file);
  const isImg = isImageFile(file);

  // Validate file type
  if (!isImg && !isVid) {
    throw new Error('Only image and video files (JPG, PNG, WEBP, MP4, WEBM, MOV) are permitted.');
  }

  let fileToUpload = file;
  let fallbackDataUrl = '';

  onProgress?.(15);

  if (shouldOptimize && isImg) {
    try {
      const optimized = isLiveSupabase
        ? await optimizeImage(file, 1920, 1200, 0.85)
        : await optimizeImage(file, 1280, 900, 0.72);
      fileToUpload = optimized.file;
      fallbackDataUrl = optimized.dataUrl;
      onProgress?.(45);
    } catch (optErr) {
      console.warn('Image optimization skipped, using original file:', optErr);
    }
  }

  // File size validation post-optimization (images up to 10MB; videos up to 50MB on live storage)
  const maxBytes = isVid ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (fileToUpload.size > maxBytes) {
    throw new Error(
      isVid
        ? 'Video file exceeds 50MB upload limit. For larger videos, use "Add Video URL" (YouTube, Vimeo, or external MP4 link).'
        : 'Image file exceeds 10MB limit even after compression.'
    );
  }

  const fileExt = fileToUpload.name.split('.').pop() || (isVid ? 'mp4' : 'jpg');
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const filePath = `uploads/${fileName}`;

  if (isLiveSupabase && supabase) {
    onProgress?.(70);
    const { error: uploadError } = await supabase.storage
      .from('trimurti-media')
      .upload(filePath, fileToUpload, { cacheControl: '3600', upsert: false });

    if (!uploadError) {
      onProgress?.(100);
      const { data } = supabase.storage.from('trimurti-media').getPublicUrl(filePath);
      return data.publicUrl;
    }
    console.warn('Supabase storage upload error, falling back to base64 preview:', uploadError);
  }

  if (isVid && fileToUpload.size > 3.5 * 1024 * 1024) {
    throw new Error(
      'Local demo storage supports direct video files up to 3.5MB. Use "Add Video URL" (YouTube/Vimeo/MP4) or connect Supabase Storage for up to 50MB video files.'
    );
  }

  onProgress?.(90);

  // Fallback to Data URL for offline testing
  if (fallbackDataUrl) {
    onProgress?.(100);
    return fallbackDataUrl;
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      onProgress?.(100);
      resolve(reader.result as string);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(fileToUpload);
  });
};

/**
 * Uploads a single project photo or video and returns a structured ProjectPhoto item
 */
export const uploadSingleProjectPhoto = async (
  file: File,
  category: ProjectPhotoCategory,
  caption?: string,
  description?: string,
  onProgress?: (percent: number) => void
): Promise<ProjectPhoto> => {
  const url = await uploadMediaFile(file, true, onProgress);
  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    url,
    mediaType: isVideoFile(file) ? 'video' : 'image',
    category,
    caption: caption || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
    description: description || '',
    order: 0,
    uploaded_at: new Date().toISOString(),
  };
};

/**
 * Creates a ProjectPhoto media entry from an external video link (MP4, YouTube, Vimeo)
 */
export const createProjectVideoItem = (
  url: string,
  category: ProjectPhotoCategory,
  caption?: string,
  description?: string
): ProjectPhoto => ({
  id: `video-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
  url: url.trim(),
  mediaType: 'video',
  category,
  caption: caption?.trim() || 'Site Operations Video',
  description: description?.trim() || '',
  order: 0,
  uploaded_at: new Date().toISOString(),
});

// ============================================================================
// AUTHENTICATION HELPER
// ============================================================================
export const adminAuth = {
  async signIn(email: string, pass: string): Promise<{ success: boolean; error?: string }> {
    if (isLiveSupabase && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: pass,
      });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    }

    // Local Demo / Offline admin credentials
    if (
      (email.trim().toLowerCase() === 'admin@trimurti.com' || email.trim().toLowerCase() === 'trimurtimininginfrastructure@gmail.com') &&
      pass === 'Trimurti@2026'
    ) {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({ email, loggedInAt: new Date().toISOString() }));
      return { success: true };
    }

    return {
      success: false,
      error: 'Invalid credentials or access is not authorized. For demo access use admin@trimurti.com / Trimurti@2026',
    };
  },

  async signOut(): Promise<void> {
    if (isLiveSupabase && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  async getSession(): Promise<{ authenticated: boolean; email?: string }> {
    if (isLiveSupabase && supabase) {
      const { data } = await supabase.auth.getSession();
      if (data?.session) {
        return { authenticated: true, email: data.session.user.email };
      }
      return { authenticated: false };
    }

    try {
      const session = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (session) {
        const parsed = JSON.parse(session);
        return { authenticated: true, email: parsed.email };
      }
    } catch {}
    return { authenticated: false };
  },

  async resetPassword(email: string): Promise<{ success: boolean; error?: string }> {
    if (isLiveSupabase && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin`,
      });
      if (error) return { success: false, error: error.message };
      return { success: true };
    }
    return { success: true };
  },
};

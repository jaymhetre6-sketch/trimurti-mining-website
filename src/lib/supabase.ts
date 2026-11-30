import {
  AuditLog,
  CompanyProfile,
  DirectorProfile,
  Enquiry,
  GalleryItem,
  NewsItem,
  Project,
  ProjectPhoto,
  ProjectPhotoCategory,
  Service,
  StorageBucketName,
} from '../types';
import { optimizeImage } from './imageOptimizer';
import { isImageFile, isVideoFile, isVideoMedia } from './mediaUtils';
import {
  INITIAL_COMPANY_PROFILE,
  INITIAL_GALLERY,
  INITIAL_NEWS,
  INITIAL_PROJECTS,
  INITIAL_SERVICES,
} from './seedData';
import {
  assertSupabaseOk,
  FALLBACK_HERO_PHOTO_URL,
  getFromStorage,
  isLiveSupabase,
  saveToStorage,
  STORAGE_BUCKETS,
  STORAGE_KEYS,
  supabase,
  withTimeout,
} from './supabaseClient';

export { isLiveSupabase, supabase, STORAGE_BUCKETS };
export {
  inspectLocalMigrationData,
  migrateLocalStorageToSupabase,
} from './supabaseMigration';

export interface UploadedMediaResult {
  url: string;
  storageBucket: StorageBucketName;
  storagePath: string;
  fileSize: number;
  width?: number;
  height?: number;
  mediaType: 'image' | 'video';
}

interface RawProjectImageRow {
  id: string;
  project_id: string;
  storage_bucket?: StorageBucketName;
  storage_path?: string;
  url: string;
  media_type?: 'image' | 'video';
  caption?: string;
  description?: string;
  category: ProjectPhotoCategory;
  order_num?: number;
  file_size?: number;
  width?: number | null;
  height?: number | null;
  uploaded_at?: string;
}

interface RawCompanySettingsRow {
  id: string;
  company_name: string;
  tagline: string;
  introduction: string;
  about_company: string;
  nature_of_business: string;
  mining_and_infra_activities: string;
  vision: string;
  mission: string;
  core_values: Array<{ title: string; description: string }>;
  quality_and_safety_commitment: string;
  legal_name: string;
  company_type: string;
  business_sector: string;
  registered_office_address: string;
  cin: string;
  incorporation_date: string;
  official_email: string;
  contact_number: string;
  website: string;
  updated_at?: string;
}

interface RawDirectorRow {
  id: string;
  name: string;
  designation: string;
  ownership_percent: number;
  photo_url?: string;
  photo_storage_path?: string;
  bio?: string;
  email?: string;
  phone?: string;
  order_num?: number;
  is_published?: boolean;
}

const DEFAULT_PROJECT_COVER =
  'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85';

function mapRawProjectImage(row: RawProjectImageRow): ProjectPhoto {
  return {
    id: row.id,
    project_id: row.project_id,
    url: row.url,
    storage_bucket: row.storage_bucket || STORAGE_BUCKETS.PROJECTS,
    storage_path: row.storage_path || '',
    mediaType: row.media_type || (isVideoMedia(row.url) ? 'video' : 'image'),
    caption: row.caption || '',
    description: row.description || '',
    category: row.category || 'Work in Progress',
    order: row.order_num ?? 0,
    file_size: row.file_size ?? 0,
    width: row.width ?? undefined,
    height: row.height ?? undefined,
    uploaded_at: row.uploaded_at || new Date().toISOString(),
  };
}

function mapSupabaseProject(row: any): Project {
  const normalizedImages: ProjectPhoto[] = Array.isArray(row.project_images)
    ? [...row.project_images]
        .sort((a: RawProjectImageRow, b: RawProjectImageRow) => (a.order_num ?? 0) - (b.order_num ?? 0))
        .map(mapRawProjectImage)
    : [];

  const legacyPhotos: ProjectPhoto[] = Array.isArray(row.photos) ? row.photos : [];
  const resolvedPhotos = normalizedImages.length > 0 ? normalizedImages : legacyPhotos;

  return {
    ...row,
    photos: resolvedPhotos,
    media:
      resolvedPhotos.length > 0
        ? resolvedPhotos.map((ph) => ph.url)
        : Array.isArray(row.media)
        ? row.media
        : [],
  } as Project;
}

function mapCompanyRowsToProfile(
  settings: RawCompanySettingsRow,
  directorRows: RawDirectorRow[]
): CompanyProfile {
  const directors: DirectorProfile[] = [...directorRows]
    .sort((a, b) => (a.order_num ?? 0) - (b.order_num ?? 0))
    .map((d, idx) => ({
      id: d.id,
      name: d.name,
      designation: d.designation || 'Director',
      ownershipPercent: Number(d.ownership_percent) || 0,
      photoUrl: d.photo_url || '',
      photoStoragePath: d.photo_storage_path || '',
      bio: d.bio || '',
      email: d.email || '',
      phone: d.phone || '',
      order: d.order_num ?? idx + 1,
      isPublished: d.is_published ?? true,
    }));

  return {
    companyName: settings.company_name || INITIAL_COMPANY_PROFILE.companyName,
    tagline: settings.tagline || INITIAL_COMPANY_PROFILE.tagline,
    introduction: settings.introduction || '',
    aboutCompany: settings.about_company || '',
    natureOfBusiness: settings.nature_of_business || '',
    miningAndInfraActivities: settings.mining_and_infra_activities || '',
    vision: settings.vision || '',
    mission: settings.mission || '',
    coreValues: Array.isArray(settings.core_values) ? settings.core_values : [],
    qualityAndSafetyCommitment: settings.quality_and_safety_commitment || '',
    directors,
    details: {
      legalName: settings.legal_name || '',
      companyType: settings.company_type || '',
      businessSector: settings.business_sector || '',
      registeredOfficeAddress: settings.registered_office_address || '',
      cin: settings.cin || '',
      incorporationDate: settings.incorporation_date || '',
      officialEmail: settings.official_email || '',
      contactNumber: settings.contact_number || '',
      website: settings.website || '',
    },
    updated_at: settings.updated_at,
  };
}

export async function deleteStorageObject(
  bucket: StorageBucketName | undefined,
  storagePath: string | undefined
): Promise<void> {
  if (!isLiveSupabase || !supabase || !bucket || !storagePath) return;
  try {
    const { error } = await supabase.storage.from(bucket).remove([storagePath]);
    if (error) {
      console.warn(`Could not remove stale storage object (${bucket}/${storagePath}):`, error.message);
    }
  } catch (err) {
    console.warn('Storage delete warning:', err);
  }
}

export async function logAudit(
  action: string,
  entity: string,
  entity_id?: string,
  details?: any
): Promise<void> {
  const logEntry: AuditLog = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action,
    entity,
    entity_id,
    details,
    created_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    try {
      await supabase.from('audit_logs').insert([logEntry]);
    } catch (err) {
      console.warn('Audit log write skipped:', err);
    }
    return;
  }

  const logs = getFromStorage<AuditLog[]>(STORAGE_KEYS.AUDIT, []);
  saveToStorage(STORAGE_KEYS.AUDIT, [logEntry, ...logs].slice(0, 200));
}

// ============================================================================
// PROJECTS & NORMALIZED PROJECT IMAGES
// ============================================================================

export const fetchProjects = async (publicOnly = true): Promise<Project[]> => {
  if (isLiveSupabase && supabase) {
    try {
      let query = supabase
        .from('projects')
        .select('*, project_images(*)')
        .order('order_num', { ascending: true });

      if (publicOnly) {
        query = query.eq('status', 'published');
      }

      const { data, error } = await withTimeout(query, 8000, 'load projects');
      if (!error && data) {
        return data.map(mapSupabaseProject);
      }

      // Fallback query if project_images table hasn't been created yet
      let legacyQuery = supabase.from('projects').select('*').order('order_num', { ascending: true });
      if (publicOnly) {
        legacyQuery = legacyQuery.eq('status', 'published');
      }
      const { data: legacyData, error: legacyErr } = await withTimeout(legacyQuery, 8000, 'load projects');
      if (!legacyErr && legacyData) {
        return legacyData as Project[];
      }
      console.warn('Supabase projects fetch error, using local fallback:', error?.message);
    } catch (err) {
      console.warn('Supabase projects fetch failed or timed out, using local fallback:', err);
    }
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  return publicOnly ? local.filter((p) => p.status === 'published') : local;
};

export const fetchProjectBySlug = async (slug: string): Promise<Project | null> => {
  if (isLiveSupabase && supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('projects')
          .select('*, project_images(*)')
          .eq('slug', slug)
          .maybeSingle(),
        8000,
        'load project details'
      );

      if (!error && data) {
        return mapSupabaseProject(data);
      }

      const { data: legacyData } = await withTimeout(
        supabase
          .from('projects')
          .select('*')
          .eq('slug', slug)
          .maybeSingle(),
        8000,
        'load project details'
      );
      if (legacyData) return legacyData as Project;
    } catch (err) {
      console.warn('Supabase project detail fetch failed, checking local fallback:', err);
    }
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  return local.find((p) => p.slug === slug) || null;
};

export const fetchProjectById = async (id: string): Promise<Project | null> => {
  if (isLiveSupabase && supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('projects')
          .select('*, project_images(*)')
          .eq('id', id)
          .maybeSingle(),
        8000,
        'load project by id'
      );

      if (!error && data) {
        return mapSupabaseProject(data);
      }

      const { data: legacyData } = await withTimeout(
        supabase
          .from('projects')
          .select('*')
          .eq('id', id)
          .maybeSingle(),
        8000,
        'load project by id'
      );
      if (legacyData) return legacyData as Project;
    } catch (err) {
      console.warn('Supabase fetchProjectById failed, checking local fallback:', err);
    }
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  return local.find((p) => p.id === id) || null;
};

export const saveProject = async (project: Partial<Project>): Promise<Project> => {
  const isNew = !project.id;
  const projectPhotos = project.photos || [];
  const mediaUrls =
    projectPhotos.length > 0
      ? projectPhotos.map((p) => p.url)
      : project.media && project.media.length > 0
      ? project.media
      : [];

  const firstImageUrl = projectPhotos.find((p) => !isVideoMedia(p.url, p.mediaType))?.url;
  const id = project.id || `p-${Date.now()}`;
  const slug =
    project.slug ||
    (project.title || 'project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const projectToSave: Project = {
    id,
    title: project.title || 'Untitled Project',
    slug,
    category: project.category || 'Mining Operations',
    location: project.location || '',
    client: project.client || '',
    summary: project.summary || '',
    description: project.description || '',
    scope: project.scope || [],
    equipment: project.equipment || [],
    cover_url: project.cover_url || firstImageUrl || DEFAULT_PROJECT_COVER,
    cover_storage_path: project.cover_storage_path || '',
    media: mediaUrls,
    photos: projectPhotos,
    status: project.status || 'published',
    featured: project.featured ?? false,
    order_num: project.order_num ?? 0,
    created_at: project.created_at || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const dbRow = {
      id: projectToSave.id,
      title: projectToSave.title,
      slug: projectToSave.slug,
      category: projectToSave.category,
      location: projectToSave.location,
      client: projectToSave.client,
      summary: projectToSave.summary,
      description: projectToSave.description,
      scope: projectToSave.scope,
      equipment: projectToSave.equipment,
      cover_url: projectToSave.cover_url,
      cover_storage_path: projectToSave.cover_storage_path || '',
      media: projectToSave.media,
      photos: projectToSave.photos,
      status: projectToSave.status,
      featured: projectToSave.featured,
      order_num: projectToSave.order_num,
    };

    const { data, error } = await supabase.from('projects').upsert(dbRow).select().single();
    assertSupabaseOk(error, 'save project');

    await logAudit(isNew ? 'CREATE_PROJECT' : 'UPDATE_PROJECT', 'Project', projectToSave.id, {
      title: projectToSave.title,
    });

    const refreshed = await fetchProjectById(projectToSave.id);
    return refreshed || (data as Project);
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  const updated = isNew
    ? [projectToSave, ...local]
    : local.map((p) => (p.id === projectToSave.id ? projectToSave : p));
  saveToStorage(STORAGE_KEYS.PROJECTS, updated);
  await logAudit(isNew ? 'CREATE_PROJECT' : 'UPDATE_PROJECT', 'Project', projectToSave.id, {
    title: projectToSave.title,
  });
  return projectToSave;
};

export const deleteProject = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    // Collect any storage paths before deleting DB rows so binaries are cleaned cleanly
    const existing = await fetchProjectById(id);
    const { error } = await supabase.from('projects').delete().eq('id', id);
    assertSupabaseOk(error, 'delete project');

    if (existing?.cover_storage_path) {
      await deleteStorageObject(STORAGE_BUCKETS.PROJECTS, existing.cover_storage_path);
    }
    if (existing?.photos) {
      for (const ph of existing.photos) {
        if (ph.storage_path) {
          await deleteStorageObject(ph.storage_bucket || STORAGE_BUCKETS.PROJECTS, ph.storage_path);
        }
      }
    }
    await logAudit('DELETE_PROJECT', 'Project', id);
    return;
  }

  const local = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, INITIAL_PROJECTS);
  saveToStorage(
    STORAGE_KEYS.PROJECTS,
    local.filter((p) => p.id !== id)
  );
  await logAudit('DELETE_PROJECT', 'Project', id);
};

async function syncProjectMediaColumns(projectId: string): Promise<Project | null> {
  const project = await fetchProjectById(projectId);
  if (!project || !isLiveSupabase || !supabase) return project;

  const photos = [...(project.photos || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const media = photos.map((p) => p.url);
  const firstImage = photos.find((p) => !isVideoMedia(p.url, p.mediaType))?.url;
  const coverUrl =
    project.cover_url && project.cover_url !== DEFAULT_PROJECT_COVER
      ? project.cover_url
      : firstImage || DEFAULT_PROJECT_COVER;

  const { error } = await supabase
    .from('projects')
    .update({
      media,
      cover_url: coverUrl,
      photos,
    })
    .eq('id', projectId);

  assertSupabaseOk(error, 'sync project media');
  return await fetchProjectById(projectId);
}

/**
 * Appends new photos/videos to a project in normalized project_images without overwriting previous photos.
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
    project_id: projectId,
    order: photo.order || maxExistingOrder + idx + 1,
  }));

  if (isLiveSupabase && supabase) {
    // Batch inserts in chunks of 50 rows so 100+ photo uploads stay lightweight and atomic per chunk
    const CHUNK_SIZE = 50;
    for (let i = 0; i < indexedNewPhotos.length; i += CHUNK_SIZE) {
      const chunk = indexedNewPhotos.slice(i, i + CHUNK_SIZE).map((p) => ({
        id: p.id,
        project_id: projectId,
        storage_bucket: p.storage_bucket || STORAGE_BUCKETS.PROJECTS,
        storage_path: p.storage_path || '',
        url: p.url,
        media_type: p.mediaType || (isVideoMedia(p.url) ? 'video' : 'image'),
        caption: p.caption || '',
        description: p.description || '',
        category: p.category || 'Work in Progress',
        order_num: p.order,
        file_size: p.file_size ?? 0,
        width: p.width ?? null,
        height: p.height ?? null,
        uploaded_at: p.uploaded_at || new Date().toISOString(),
      }));

      const { error } = await supabase.from('project_images').upsert(chunk);
      assertSupabaseOk(error, 'save project images');
    }

    await logAudit('ADD_PROJECT_PHOTOS', 'ProjectImages', projectId, {
      count: indexedNewPhotos.length,
    });
    return await syncProjectMediaColumns(projectId);
  }

  return await saveProject({
    ...project,
    photos: [...existingPhotos, ...indexedNewPhotos],
  });
};

export const updateProjectPhoto = async (
  projectId: string,
  photoId: string,
  updates: Partial<ProjectPhoto>
): Promise<Project | null> => {
  if (isLiveSupabase && supabase) {
    const patch: Record<string, any> = {};
    if (updates.url !== undefined) patch.url = updates.url;
    if (updates.storage_bucket !== undefined) patch.storage_bucket = updates.storage_bucket;
    if (updates.storage_path !== undefined) patch.storage_path = updates.storage_path;
    if (updates.mediaType !== undefined) patch.media_type = updates.mediaType;
    if (updates.caption !== undefined) patch.caption = updates.caption;
    if (updates.description !== undefined) patch.description = updates.description;
    if (updates.category !== undefined) patch.category = updates.category;
    if (updates.order !== undefined) patch.order_num = updates.order;
    if (updates.file_size !== undefined) patch.file_size = updates.file_size;
    if (updates.width !== undefined) patch.width = updates.width;
    if (updates.height !== undefined) patch.height = updates.height;
    if (updates.uploaded_at !== undefined) patch.uploaded_at = updates.uploaded_at;

    const { error } = await supabase
      .from('project_images')
      .update(patch)
      .eq('id', photoId)
      .eq('project_id', projectId);
    assertSupabaseOk(error, 'update project photo');
    return await syncProjectMediaColumns(projectId);
  }

  const project = await fetchProjectById(projectId);
  if (!project || !project.photos) return null;

  const updatedPhotos = project.photos.map((p) => (p.id === photoId ? { ...p, ...updates } : p));
  return await saveProject({
    ...project,
    photos: updatedPhotos,
  });
};

export const deleteProjectPhoto = async (
  projectId: string,
  photoId: string
): Promise<Project | null> => {
  const project = await fetchProjectById(projectId);
  if (!project || !project.photos) return null;

  const targetPhoto = project.photos.find((p) => p.id === photoId);
  const remainingPhotos = project.photos.filter((p) => p.id !== photoId);

  if (isLiveSupabase && supabase) {
    const { error } = await supabase
      .from('project_images')
      .delete()
      .eq('id', photoId)
      .eq('project_id', projectId);
    assertSupabaseOk(error, 'delete project photo');

    if (targetPhoto?.storage_path) {
      await deleteStorageObject(
        targetPhoto.storage_bucket || STORAGE_BUCKETS.PROJECTS,
        targetPhoto.storage_path
      );
    }

    // Recompute cover_url if deleted photo was cover
    if (targetPhoto && project.cover_url === targetPhoto.url) {
      const nextCover =
        remainingPhotos.find((p) => !isVideoMedia(p.url, p.mediaType))?.url || DEFAULT_PROJECT_COVER;
      await supabase.from('projects').update({ cover_url: nextCover }).eq('id', projectId);
    }

    await logAudit('DELETE_PROJECT_PHOTO', 'ProjectImages', photoId, { projectId });
    return await syncProjectMediaColumns(projectId);
  }

  let coverUrl = project.cover_url;
  if (targetPhoto && coverUrl === targetPhoto.url) {
    coverUrl =
      remainingPhotos.find((p) => !isVideoMedia(p.url, p.mediaType))?.url || DEFAULT_PROJECT_COVER;
  }

  return await saveProject({
    ...project,
    cover_url: coverUrl,
    photos: remainingPhotos,
  });
};

export const replaceProjectPhoto = async (
  projectId: string,
  photoId: string,
  replacement: string | UploadedMediaResult,
  explicitMediaType?: 'image' | 'video'
): Promise<Project | null> => {
  const existingProject = await fetchProjectById(projectId);
  const existingPhoto = existingProject?.photos?.find((p) => p.id === photoId);

  const nextUrl = typeof replacement === 'string' ? replacement : replacement.url;
  const nextBucket =
    typeof replacement === 'string'
      ? existingPhoto?.storage_bucket
      : replacement.storageBucket;
  const nextPath =
    typeof replacement === 'string' ? existingPhoto?.storage_path : replacement.storagePath;
  const nextType =
    explicitMediaType ||
    (typeof replacement === 'string' ? undefined : replacement.mediaType);

  const updated = await updateProjectPhoto(projectId, photoId, {
    url: nextUrl,
    ...(nextBucket ? { storage_bucket: nextBucket } : {}),
    ...(nextPath !== undefined ? { storage_path: nextPath } : {}),
    ...(nextType ? { mediaType: nextType } : {}),
    ...(typeof replacement !== 'string'
      ? {
          file_size: replacement.fileSize,
          width: replacement.width,
          height: replacement.height,
        }
      : {}),
    uploaded_at: new Date().toISOString(),
  });

  // Delete replaced asset in Supabase Storage cleanly
  if (
    isLiveSupabase &&
    existingPhoto?.storage_path &&
    existingPhoto.storage_path !== nextPath
  ) {
    await deleteStorageObject(
      existingPhoto.storage_bucket || STORAGE_BUCKETS.PROJECTS,
      existingPhoto.storage_path
    );
  }

  return updated;
};

export const reorderProjectPhotos = async (
  projectId: string,
  orderedPhotos: ProjectPhoto[]
): Promise<Project | null> => {
  const indexedPhotos = orderedPhotos.map((p, idx) => ({ ...p, order: idx + 1 }));

  if (isLiveSupabase && supabase) {
    const CHUNK_SIZE = 50;
    for (let i = 0; i < indexedPhotos.length; i += CHUNK_SIZE) {
      const chunk = indexedPhotos.slice(i, i + CHUNK_SIZE).map((p) => ({
        id: p.id,
        project_id: projectId,
        storage_bucket: p.storage_bucket || STORAGE_BUCKETS.PROJECTS,
        storage_path: p.storage_path || '',
        url: p.url,
        media_type: p.mediaType || (isVideoMedia(p.url) ? 'video' : 'image'),
        caption: p.caption || '',
        description: p.description || '',
        category: p.category || 'Work in Progress',
        order_num: p.order,
        file_size: p.file_size ?? 0,
        width: p.width ?? null,
        height: p.height ?? null,
        uploaded_at: p.uploaded_at || new Date().toISOString(),
      }));

      const { error } = await supabase.from('project_images').upsert(chunk);
      assertSupabaseOk(error, 'reorder project photos');
    }

    return await syncProjectMediaColumns(projectId);
  }

  const project = await fetchProjectById(projectId);
  if (!project) return null;

  return await saveProject({
    ...project,
    photos: indexedPhotos,
  });
};

// ============================================================================
// SERVICES
// ============================================================================

export const fetchServices = async (): Promise<Service[]> => {
  if (isLiveSupabase && supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase.from('services').select('*').order('order_num', { ascending: true }),
        8000,
        'load services'
      );
      if (!error && data) return data as Service[];
      if (error) console.warn('Supabase services fetch error:', error.message);
    } catch (err) {
      console.warn('Supabase services fetch failed, using local fallback:', err);
    }
  }
  return getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
};

export const saveService = async (service: Partial<Service>): Promise<Service> => {
  const isNew = !service.id;
  const toSave: Service = {
    id: service.id || `s-${Date.now()}`,
    order_num: service.order_num || '01',
    title: service.title || 'Untitled Service',
    slug:
      service.slug ||
      (service.title || 'service').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: service.description || '',
    details: service.details || '',
    icon: service.icon || 'HardHat',
    image_url: service.image_url || DEFAULT_PROJECT_COVER,
    is_active: service.is_active ?? true,
  };

  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('services').upsert(toSave).select().single();
    assertSupabaseOk(error, 'save service');
    await logAudit(isNew ? 'CREATE_SERVICE' : 'UPDATE_SERVICE', 'Service', toSave.id, {
      title: toSave.title,
    });
    return data as Service;
  }

  const local = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
  const updated = isNew
    ? [...local, toSave]
    : local.map((s) => (s.id === toSave.id ? toSave : s));
  saveToStorage(STORAGE_KEYS.SERVICES, updated);
  await logAudit(isNew ? 'CREATE_SERVICE' : 'UPDATE_SERVICE', 'Service', toSave.id, {
    title: toSave.title,
  });
  return toSave;
};

export const deleteService = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    const { error } = await supabase.from('services').delete().eq('id', id);
    assertSupabaseOk(error, 'delete service');
    await logAudit('DELETE_SERVICE', 'Service', id);
    return;
  }

  const local = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, INITIAL_SERVICES);
  saveToStorage(
    STORAGE_KEYS.SERVICES,
    local.filter((s) => s.id !== id)
  );
  await logAudit('DELETE_SERVICE', 'Service', id);
};

// ============================================================================
// GALLERY
// ============================================================================

export const fetchGallery = async (): Promise<GalleryItem[]> => {
  if (isLiveSupabase && supabase) {
    try {
      const { data, error } = await withTimeout(
        supabase.from('gallery').select('*').order('order_num', { ascending: true }),
        8000,
        'load gallery'
      );
      if (!error && data) return data as GalleryItem[];
      if (error) console.warn('Supabase gallery fetch error:', error.message);
    } catch (err) {
      console.warn('Supabase gallery fetch failed, using local fallback:', err);
    }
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
    storage_bucket: item.storage_bucket || STORAGE_BUCKETS.SITE,
    storage_path: item.storage_path || '',
    media_type: item.media_type || (isVideoMedia(resolvedUrl) ? 'video' : 'image'),
    caption: item.caption || '',
    is_featured: item.is_featured ?? false,
    is_published: item.is_published ?? true,
    order_num: item.order_num ?? 0,
    created_at: item.created_at || new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('gallery').upsert(toSave).select().single();
    assertSupabaseOk(error, 'save gallery item');
    await logAudit(isNew ? 'CREATE_GALLERY' : 'UPDATE_GALLERY', 'Gallery', toSave.id);
    return data as GalleryItem;
  }

  const local = getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, INITIAL_GALLERY);
  const updated = isNew
    ? [toSave, ...local]
    : local.map((g) => (g.id === toSave.id ? toSave : g));
  saveToStorage(STORAGE_KEYS.GALLERY, updated);
  await logAudit(isNew ? 'CREATE_GALLERY' : 'UPDATE_GALLERY', 'Gallery', toSave.id);
  return toSave;
};

export const deleteGalleryItem = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    const { data: existing } = await supabase
      .from('gallery')
      .select('storage_bucket, storage_path')
      .eq('id', id)
      .maybeSingle();

    const { error } = await supabase.from('gallery').delete().eq('id', id);
    assertSupabaseOk(error, 'delete gallery item');

    if (existing?.storage_path) {
      await deleteStorageObject(
        (existing.storage_bucket as StorageBucketName) || STORAGE_BUCKETS.SITE,
        existing.storage_path
      );
    }
    await logAudit('DELETE_GALLERY', 'Gallery', id);
    return;
  }

  const local = getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, INITIAL_GALLERY);
  saveToStorage(
    STORAGE_KEYS.GALLERY,
    local.filter((g) => g.id !== id)
  );
  await logAudit('DELETE_GALLERY', 'Gallery', id);
};

// ============================================================================
// NEWS
// ============================================================================

export const fetchNews = async (publicOnly = true): Promise<NewsItem[]> => {
  if (isLiveSupabase && supabase) {
    try {
      let query = supabase.from('news').select('*').order('published_at', { ascending: false });
      if (publicOnly) {
        query = query.eq('is_published', true);
      }
      const { data, error } = await withTimeout(query, 8000, 'load news');
      if (!error && data) return data as NewsItem[];
      if (error) console.warn('Supabase news fetch error:', error.message);
    } catch (err) {
      console.warn('Supabase news fetch failed, using local fallback:', err);
    }
  }
  const local = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  return publicOnly ? local.filter((n) => n.is_published) : local;
};

export const saveNewsItem = async (news: Partial<NewsItem>): Promise<NewsItem> => {
  const isNew = !news.id;
  const toSave: NewsItem = {
    id: news.id || `n-${Date.now()}`,
    title: news.title || 'Untitled Update',
    slug:
      news.slug ||
      (news.title || 'news')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, ''),
    excerpt: news.excerpt || '',
    content: news.content || '',
    cover_url: news.cover_url || FALLBACK_HERO_PHOTO_URL,
    category: news.category || 'Operational Update',
    published_at: news.published_at || new Date().toISOString(),
    is_published: news.is_published ?? true,
    created_at: news.created_at || new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase.from('news').upsert(toSave).select().single();
    assertSupabaseOk(error, 'save news item');
    await logAudit(isNew ? 'CREATE_NEWS' : 'UPDATE_NEWS', 'News', toSave.id);
    return data as NewsItem;
  }

  const local = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  const updated = isNew
    ? [toSave, ...local]
    : local.map((n) => (n.id === toSave.id ? toSave : n));
  saveToStorage(STORAGE_KEYS.NEWS, updated);
  await logAudit(isNew ? 'CREATE_NEWS' : 'UPDATE_NEWS', 'News', toSave.id);
  return toSave;
};

export const deleteNewsItem = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    const { error } = await supabase.from('news').delete().eq('id', id);
    assertSupabaseOk(error, 'delete news item');
    await logAudit('DELETE_NEWS', 'News', id);
    return;
  }

  const local = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, INITIAL_NEWS);
  saveToStorage(
    STORAGE_KEYS.NEWS,
    local.filter((n) => n.id !== id)
  );
  await logAudit('DELETE_NEWS', 'News', id);
};

// ============================================================================
// CONTACT ENQUIRIES (PUBLIC INSERT ONLY; ADMIN MANAGE)
// ============================================================================

export const submitEnquiry = async (
  enquiry: Omit<Enquiry, 'id' | 'status' | 'created_at'>
): Promise<boolean> => {
  const newEnquiry: Enquiry = {
    ...enquiry,
    id: `enq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'new',
    created_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { error } = await withTimeout(
      supabase.from('contact_enquiries').insert([newEnquiry]),
      10000,
      'submit enquiry'
    );
    assertSupabaseOk(error, 'submit enquiry');
    return true;
  }

  const local = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  saveToStorage(STORAGE_KEYS.ENQUIRIES, [newEnquiry, ...local]);
  return true;
};

export const fetchEnquiries = async (): Promise<Enquiry[]> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase
      .from('contact_enquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) return data as Enquiry[];
    assertSupabaseOk(error, 'load enquiries');
  }
  return getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
};

export const updateEnquiryStatus = async (
  id: string,
  status: Enquiry['status']
): Promise<void> => {
  if (isLiveSupabase && supabase) {
    const { error } = await supabase
      .from('contact_enquiries')
      .update({ status })
      .eq('id', id);
    assertSupabaseOk(error, 'update enquiry status');
    await logAudit('UPDATE_ENQUIRY_STATUS', 'ContactEnquiry', id, { status });
    return;
  }

  const local = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  saveToStorage(
    STORAGE_KEYS.ENQUIRIES,
    local.map((e) => (e.id === id ? { ...e, status } : e))
  );
  await logAudit('UPDATE_ENQUIRY_STATUS', 'ContactEnquiry', id, { status });
};

export const deleteEnquiry = async (id: string): Promise<void> => {
  if (isLiveSupabase && supabase) {
    const { error } = await supabase.from('contact_enquiries').delete().eq('id', id);
    assertSupabaseOk(error, 'delete enquiry');
    await logAudit('DELETE_ENQUIRY', 'ContactEnquiry', id);
    return;
  }

  const local = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  saveToStorage(
    STORAGE_KEYS.ENQUIRIES,
    local.filter((e) => e.id !== id)
  );
  await logAudit('DELETE_ENQUIRY', 'ContactEnquiry', id);
};

// ============================================================================
// AUDIT LOGS
// ============================================================================

export const fetchAuditLogs = async (): Promise<AuditLog[]> => {
  if (isLiveSupabase && supabase) {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error && data) return data as AuditLog[];
  }
  return getFromStorage<AuditLog[]>(STORAGE_KEYS.AUDIT, []);
};

// ============================================================================
// COMPANY SETTINGS & DIRECTORS LEADERSHIP
// ============================================================================

export const fetchCompanyProfile = async (): Promise<CompanyProfile> => {
  if (isLiveSupabase && supabase) {
    try {
      const [{ data: settingsData, error: settingsErr }, { data: directorsData, error: dirErr }] =
        await withTimeout(
          Promise.all([
            supabase.from('company_settings').select('*').eq('id', 'main').maybeSingle(),
            supabase.from('directors').select('*').order('order_num', { ascending: true }),
          ]),
          8000,
          'load company profile'
        );

      if (!settingsErr && settingsData) {
        return mapCompanyRowsToProfile(
          settingsData as RawCompanySettingsRow,
          (!dirErr && Array.isArray(directorsData) ? directorsData : []) as RawDirectorRow[]
        );
      }
      if (settingsErr) console.warn('Supabase company profile fetch error:', settingsErr.message);
    } catch (err) {
      console.warn('Supabase company profile fetch failed, using baseline profile:', err);
    }
  }
  return getFromStorage<CompanyProfile>(STORAGE_KEYS.COMPANY_PROFILE, INITIAL_COMPANY_PROFILE);
};

export const saveCompanyProfile = async (profile: CompanyProfile): Promise<CompanyProfile> => {
  const orderedDirectors = [...(profile.directors || [])]
    .map((d, idx) => ({
      ...d,
      order: idx + 1,
    }))
    .sort((a, b) => a.order - b.order);

  const profileToSave: CompanyProfile = {
    ...profile,
    directors: orderedDirectors,
    updated_at: new Date().toISOString(),
  };

  if (isLiveSupabase && supabase) {
    const { error: settingsError } = await supabase.from('company_settings').upsert({
      id: 'main',
      company_name: profileToSave.companyName,
      tagline: profileToSave.tagline,
      introduction: profileToSave.introduction,
      about_company: profileToSave.aboutCompany,
      nature_of_business: profileToSave.natureOfBusiness,
      mining_and_infra_activities: profileToSave.miningAndInfraActivities,
      vision: profileToSave.vision,
      mission: profileToSave.mission,
      core_values: profileToSave.coreValues,
      quality_and_safety_commitment: profileToSave.qualityAndSafetyCommitment,
      legal_name: profileToSave.details.legalName,
      company_type: profileToSave.details.companyType,
      business_sector: profileToSave.details.businessSector,
      registered_office_address: profileToSave.details.registeredOfficeAddress,
      cin: profileToSave.details.cin,
      incorporation_date: profileToSave.details.incorporationDate,
      official_email: profileToSave.details.officialEmail,
      contact_number: profileToSave.details.contactNumber,
      website: profileToSave.details.website,
      is_published: true,
    });
    assertSupabaseOk(settingsError, 'save company settings');

    // Sync directors table cleanly (remove deleted directors + stale photos, upsert current ones)
    const { data: existingDirectors } = await supabase
      .from('directors')
      .select('id, photo_storage_path');

    const incomingIds = new Set(orderedDirectors.map((d) => d.id));
    const removedDirectors = (existingDirectors || []).filter(
      (ed: { id: string; photo_storage_path?: string }) => !incomingIds.has(ed.id)
    );

    if (removedDirectors.length > 0) {
      const removedIds = removedDirectors.map((r: { id: string }) => r.id);
      const { error: delError } = await supabase.from('directors').delete().in('id', removedIds);
      assertSupabaseOk(delError, 'remove deleted directors');

      for (const rem of removedDirectors) {
        if (rem.photo_storage_path) {
          await deleteStorageObject(STORAGE_BUCKETS.DIRECTORS, rem.photo_storage_path);
        }
      }
    }

    const directorRows = orderedDirectors.map((d, idx) => ({
      id: d.id,
      name: d.name,
      designation: d.designation || 'Director',
      ownership_percent: Number(d.ownershipPercent) || 0,
      photo_url: d.photoUrl || '',
      photo_storage_path: d.photoStoragePath || '',
      bio: d.bio || '',
      email: d.email || '',
      phone: d.phone || '',
      order_num: idx + 1,
      is_published: d.isPublished ?? true,
    }));

    if (directorRows.length > 0) {
      const { error: dirError } = await supabase.from('directors').upsert(directorRows);
      assertSupabaseOk(dirError, 'save directors');
    }

    await logAudit('UPDATE_COMPANY_PROFILE', 'CompanySettings', 'main', {
      companyName: profileToSave.companyName,
      directorsCount: directorRows.length,
    });

    return await fetchCompanyProfile();
  }

  saveToStorage(STORAGE_KEYS.COMPANY_PROFILE, profileToSave);
  await logAudit('UPDATE_COMPANY_PROFILE', 'CompanyProfile', 'main', {
    companyName: profileToSave.companyName,
  });
  return profileToSave;
};

// ============================================================================
// PERSISTENT SUPABASE STORAGE UPLOADS & OPTIMIZATION
// ============================================================================

export interface UploadMediaOptions {
  shouldOptimize?: boolean;
  bucket?: StorageBucketName;
  folder?: string;
  onProgress?: (percent: number) => void;
}

export const uploadMediaAsset = async (
  file: File,
  options: UploadMediaOptions = {}
): Promise<UploadedMediaResult> => {
  const {
    shouldOptimize = true,
    bucket = STORAGE_BUCKETS.PROJECTS,
    folder = 'uploads',
    onProgress,
  } = options;

  const isVid = isVideoFile(file);
  const isImg = isImageFile(file);

  if (!isImg && !isVid) {
    throw new Error('Only image and video files (JPG, PNG, WEBP, AVIF, MP4, WEBM, MOV) are permitted.');
  }

  let fileToUpload = file;
  let fallbackDataUrl = '';
  let imgWidth: number | undefined;
  let imgHeight: number | undefined;

  onProgress?.(15);

  if (shouldOptimize && isImg) {
    try {
      const optimized = isLiveSupabase
        ? await optimizeImage(file, 1920, 1200, 0.85)
        : await optimizeImage(file, 1280, 900, 0.72);
      fileToUpload = optimized.file;
      fallbackDataUrl = optimized.dataUrl;
      if (optimized.width > 0) imgWidth = optimized.width;
      if (optimized.height > 0) imgHeight = optimized.height;
      onProgress?.(45);
    } catch (optErr) {
      console.warn('Image optimization skipped, using original file:', optErr);
    }
  }

  const maxBytes = isVid ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (fileToUpload.size > maxBytes) {
    throw new Error(
      isVid
        ? 'Video file exceeds 50MB upload limit. Use "Add Video URL" (YouTube, Vimeo, or MP4 link) for larger videos.'
        : 'Image file exceeds 10MB limit even after optimization.'
    );
  }

  const fileExt = fileToUpload.name.split('.').pop() || (isVid ? 'mp4' : 'jpg');
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  const storagePath = `${cleanFolder}/${fileName}`;

  if (isLiveSupabase && supabase) {
    onProgress?.(70);
    const uploadTimeoutMs = isVid ? 60000 : 25000;
    const { error: uploadError } = await withTimeout(
      supabase.storage
        .from(bucket)
        .upload(storagePath, fileToUpload, { cacheControl: '31536000', upsert: false }),
      uploadTimeoutMs,
      `storage upload (${bucket})`
    );

    assertSupabaseOk(uploadError, `storage upload (${bucket})`);

    const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
    onProgress?.(100);
    return {
      url: data.publicUrl,
      storageBucket: bucket,
      storagePath,
      fileSize: fileToUpload.size,
      width: imgWidth,
      height: imgHeight,
      mediaType: isVid ? 'video' : 'image',
    };
  }

  // Offline / Demo fallback
  if (isVid && fileToUpload.size > 3.5 * 1024 * 1024) {
    throw new Error(
      'Local demo storage supports direct video files up to 3.5MB. Use "Add Video URL" or connect Supabase Storage for up to 50MB video files.'
    );
  }

  onProgress?.(90);

  if (fallbackDataUrl) {
    onProgress?.(100);
    return {
      url: fallbackDataUrl,
      storageBucket: bucket,
      storagePath: '',
      fileSize: fileToUpload.size,
      width: imgWidth,
      height: imgHeight,
      mediaType: 'image',
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(fileToUpload);
  });

  onProgress?.(100);
  return {
    url: dataUrl,
    storageBucket: bucket,
    storagePath: '',
    fileSize: fileToUpload.size,
    width: imgWidth,
    height: imgHeight,
    mediaType: isVid ? 'video' : 'image',
  };
};

/**
 * Convenience wrapper returning public URL directly.
 */
export const uploadMediaFile = async (
  file: File,
  shouldOptimize = true,
  onProgress?: (percent: number) => void,
  bucket: StorageBucketName = STORAGE_BUCKETS.SITE,
  folder = 'uploads'
): Promise<string> => {
  const result = await uploadMediaAsset(file, {
    shouldOptimize,
    bucket,
    folder,
    onProgress,
  });
  return result.url;
};

/**
 * Uploads a single project photo or video into the project-media bucket and returns structured metadata.
 */
export const uploadSingleProjectPhoto = async (
  file: File,
  category: ProjectPhotoCategory,
  caption?: string,
  description?: string,
  onProgress?: (percent: number) => void,
  projectId = 'general'
): Promise<ProjectPhoto> => {
  const uploaded = await uploadMediaAsset(file, {
    shouldOptimize: true,
    bucket: STORAGE_BUCKETS.PROJECTS,
    folder: `projects/${projectId}`,
    onProgress,
  });

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    project_id: projectId,
    url: uploaded.url,
    storage_bucket: uploaded.storageBucket,
    storage_path: uploaded.storagePath,
    mediaType: uploaded.mediaType,
    category,
    caption: caption || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
    description: description || '',
    order: 0,
    file_size: uploaded.fileSize,
    width: uploaded.width,
    height: uploaded.height,
    uploaded_at: new Date().toISOString(),
  };
};

export const createProjectVideoItem = (
  url: string,
  category: ProjectPhotoCategory,
  caption?: string,
  description?: string,
  projectId = ''
): ProjectPhoto => ({
  id: `video-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
  ...(projectId ? { project_id: projectId } : {}),
  url: url.trim(),
  mediaType: 'video',
  category,
  caption: caption?.trim() || 'Site Operations Video',
  description: description?.trim() || '',
  order: 0,
  uploaded_at: new Date().toISOString(),
});

// ============================================================================
// ADMIN AUTHENTICATION HELPER
// ============================================================================

async function verifyLiveAdminAccess(userId: string, email?: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const appRole = sessionData?.session?.user?.app_metadata?.role;
    if (appRole === 'admin' || appRole === 'super_admin') return true;

    const { data, error } = await supabase
      .from('admin_users')
      .select('id, email, user_id')
      .limit(1);

    if (error) {
      // If admin_users table doesn't exist yet on an older schema, allow authenticated admin gracefully
      if (error.code === '42P01' || error.code === 'PGRST205') return true;
      return false;
    }

    if (Array.isArray(data) && data.length > 0) {
      const row = data[0];
      // Automatically bind user_id if first login matched email
      if (!row.user_id && email && row.email?.toLowerCase() === email.toLowerCase()) {
        await supabase.from('admin_users').update({ user_id: userId }).eq('id', row.id);
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const adminAuth = {
  async signIn(email: string, pass: string): Promise<{ success: boolean; error?: string }> {
    if (isLiveSupabase && supabase) {
      try {
        const { data, error } = await withTimeout(
          supabase.auth.signInWithPassword({
            email: email.trim(),
            password: pass,
          }),
          10000,
          'sign in'
        );
        if (error) {
          return { success: false, error: error.message };
        }
        if (data.user) {
          const isAuthorized = await withTimeout(
            verifyLiveAdminAccess(data.user.id, data.user.email),
            8000,
            'verify admin role'
          );
          if (!isAuthorized) {
            await supabase.auth.signOut();
            return {
              success: false,
              error:
                'Your account is signed in to Auth but not listed in public.admin_users. Add this email to admin_users in Supabase SQL Editor.',
            };
          }
        }
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Authentication request failed or timed out.',
        };
      }
    }

    // Local Demo / Offline admin credentials (when VITE_SUPABASE_URL is not configured)
    if (
      (email.trim().toLowerCase() === 'admin@trimurti.com' ||
        email.trim().toLowerCase() === 'trimurtimininginfrastructure@gmail.com') &&
      pass === 'Trimurti@2026'
    ) {
      localStorage.setItem(
        STORAGE_KEYS.SESSION,
        JSON.stringify({ email, loggedInAt: new Date().toISOString() })
      );
      return { success: true };
    }

    return {
      success: false,
      error:
        'Invalid credentials or access is not authorized. For offline demo mode use admin@trimurti.com / Trimurti@2026',
    };
  },

  async signOut(): Promise<void> {
    if (isLiveSupabase && supabase) {
      try {
        await withTimeout(supabase.auth.signOut(), 6000, 'sign out');
      } catch (err) {
        console.warn('Supabase signOut warning:', err);
      }
    }
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  },

  async getSession(): Promise<{ authenticated: boolean; email?: string }> {
    if (isLiveSupabase && supabase) {
      try {
        const { data } = await withTimeout(supabase.auth.getSession(), 8000, 'verify session');
        if (data?.session?.user) {
          const isAuthorized = await withTimeout(
            verifyLiveAdminAccess(data.session.user.id, data.session.user.email),
            8000,
            'verify admin role'
          );
          if (!isAuthorized) {
            await supabase.auth.signOut();
            return { authenticated: false };
          }
          return { authenticated: true, email: data.session.user.email };
        }
      } catch (err) {
        console.warn('Admin session check error:', err);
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

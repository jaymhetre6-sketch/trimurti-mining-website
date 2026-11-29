import {
  CompanyProfile,
  Enquiry,
  GalleryItem,
  LocalMigrationResult,
  LocalMigrationSummary,
  NewsItem,
  Project,
  ProjectPhoto,
  Service,
  StorageBucketName,
} from '../types';
import { dataUrlToFile, isVideoMedia } from './mediaUtils';
import { INITIAL_COMPANY_PROFILE } from './seedData';
import {
  getFromStorage,
  isLiveSupabase,
  STORAGE_BUCKETS,
  STORAGE_KEYS,
  supabase,
} from './supabaseClient';

function countEmbeddedBase64(projects: Project[], gallery: GalleryItem[], profile: CompanyProfile | null): number {
  let count = 0;
  projects.forEach((p) => {
    if (p.cover_url?.startsWith('data:')) count++;
    (p.photos || []).forEach((ph) => {
      if (ph.url?.startsWith('data:')) count++;
    });
  });
  gallery.forEach((g) => {
    if (g.image_url?.startsWith('data:')) count++;
  });
  (profile?.directors || []).forEach((d) => {
    if (d.photoUrl?.startsWith('data:')) count++;
  });
  return count;
}

/**
 * Safely scans LocalStorage for data that can be migrated to Supabase without modifying anything.
 */
export function inspectLocalMigrationData(): LocalMigrationSummary {
  if (typeof window === 'undefined') {
    return {
      hasLocalData: false,
      projectsCount: 0,
      projectImagesCount: 0,
      servicesCount: 0,
      galleryCount: 0,
      newsCount: 0,
      enquiriesCount: 0,
      directorsCount: 0,
      embeddedBase64Count: 0,
    };
  }

  const projects = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, []);
  const services = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, []);
  const gallery = getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, []);
  const news = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, []);
  const enquiries = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  const profile = getFromStorage<CompanyProfile | null>(STORAGE_KEYS.COMPANY_PROFILE, null);

  const projectImagesCount = projects.reduce((sum, p) => sum + (p.photos?.length || 0), 0);
  const directorsCount = profile?.directors?.length || 0;
  const embeddedBase64Count = countEmbeddedBase64(projects, gallery, profile);

  const hasLocalData =
    projects.length > 0 ||
    services.length > 0 ||
    gallery.length > 0 ||
    news.length > 0 ||
    enquiries.length > 0 ||
    directorsCount > 0;

  return {
    hasLocalData,
    projectsCount: projects.length,
    projectImagesCount,
    servicesCount: services.length,
    galleryCount: gallery.length,
    newsCount: news.length,
    enquiriesCount: enquiries.length,
    directorsCount,
    embeddedBase64Count,
  };
}

async function resolveStorageUrlForMigration(
  url: string,
  bucket: StorageBucketName,
  folder: string,
  fileBaseName: string,
  result: LocalMigrationResult
): Promise<{ url: string; storagePath: string }> {
  if (!url || !url.startsWith('data:') || !supabase) {
    return { url, storagePath: '' };
  }

  const file = dataUrlToFile(url, fileBaseName);
  if (!file) {
    return { url, storagePath: '' };
  }

  const ext = file.name.split('.').pop() || 'jpg';
  const storagePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(storagePath, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    result.errors.push(`Storage upload failed for ${fileBaseName}: ${error.message}`);
    return { url, storagePath: '' };
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
  result.uploadedLocalMediaFiles += 1;
  return { url: data.publicUrl, storagePath };
}

/**
 * Safely migrates LocalStorage data into live Supabase tables & Storage buckets.
 * Existing remote records are preserved unless overwriteExisting=true; LocalStorage is never deleted automatically.
 */
export async function migrateLocalStorageToSupabase(
  options: { overwriteExisting?: boolean } = {},
  onStatus?: (message: string) => void
): Promise<LocalMigrationResult> {
  if (!isLiveSupabase || !supabase) {
    throw new Error('Live Supabase connection is not configured.');
  }

  const overwrite = Boolean(options.overwriteExisting);
  const result: LocalMigrationResult = {
    insertedProjects: 0,
    insertedProjectImages: 0,
    insertedServices: 0,
    insertedGallery: 0,
    insertedNews: 0,
    insertedEnquiries: 0,
    migratedCompanySettings: false,
    migratedDirectors: 0,
    uploadedLocalMediaFiles: 0,
    skippedExisting: 0,
    errors: [],
  };

  // 1. Fetch existing IDs so we never accidentally overwrite existing remote data
  onStatus?.('Scanning existing records in Supabase…');
  const [
    existingSettingsRes,
    existingDirectorsRes,
    existingProjectsRes,
    existingProjectImagesRes,
    existingServicesRes,
    existingGalleryRes,
    existingNewsRes,
    existingEnquiriesRes,
  ] = await Promise.all([
    supabase.from('company_settings').select('id').eq('id', 'main').maybeSingle(),
    supabase.from('directors').select('id'),
    supabase.from('projects').select('id, slug'),
    supabase.from('project_images').select('id'),
    supabase.from('services').select('id, slug'),
    supabase.from('gallery').select('id'),
    supabase.from('news').select('id, slug'),
    supabase.from('contact_enquiries').select('id'),
  ]);

  const directorIds = new Set((existingDirectorsRes.data || []).map((r: { id: string }) => r.id));
  const projectIds = new Set((existingProjectsRes.data || []).map((r: { id: string }) => r.id));
  const projectSlugs = new Set((existingProjectsRes.data || []).map((r: { slug: string }) => r.slug));
  const projectImageIds = new Set((existingProjectImagesRes.data || []).map((r: { id: string }) => r.id));
  const serviceIds = new Set((existingServicesRes.data || []).map((r: { id: string }) => r.id));
  const galleryIds = new Set((existingGalleryRes.data || []).map((r: { id: string }) => r.id));
  const newsIds = new Set((existingNewsRes.data || []).map((r: { id: string }) => r.id));
  const enquiryIds = new Set((existingEnquiriesRes.data || []).map((r: { id: string }) => r.id));

  // 2. Migrate Company Settings & Directors
  onStatus?.('Migrating company settings and leadership profiles…');
  const localProfile = getFromStorage<CompanyProfile>(STORAGE_KEYS.COMPANY_PROFILE, INITIAL_COMPANY_PROFILE);

  if (overwrite || !existingSettingsRes.data) {
    const { error } = await supabase.from('company_settings').upsert({
      id: 'main',
      company_name: localProfile.companyName,
      tagline: localProfile.tagline,
      introduction: localProfile.introduction,
      about_company: localProfile.aboutCompany,
      nature_of_business: localProfile.natureOfBusiness,
      mining_and_infra_activities: localProfile.miningAndInfraActivities,
      vision: localProfile.vision,
      mission: localProfile.mission,
      core_values: localProfile.coreValues,
      quality_and_safety_commitment: localProfile.qualityAndSafetyCommitment,
      legal_name: localProfile.details.legalName,
      company_type: localProfile.details.companyType,
      business_sector: localProfile.details.businessSector,
      registered_office_address: localProfile.details.registeredOfficeAddress,
      cin: localProfile.details.cin,
      incorporation_date: localProfile.details.incorporationDate,
      official_email: localProfile.details.officialEmail,
      contact_number: localProfile.details.contactNumber,
      website: localProfile.details.website,
      is_published: true,
    });
    if (error) {
      result.errors.push(`company_settings: ${error.message}`);
    } else {
      result.migratedCompanySettings = true;
    }
  } else {
    result.skippedExisting += 1;
  }

  for (const director of localProfile.directors || []) {
    if (!overwrite && directorIds.has(director.id)) {
      result.skippedExisting += 1;
      continue;
    }
    const uploaded = await resolveStorageUrlForMigration(
      director.photoUrl || '',
      STORAGE_BUCKETS.DIRECTORS,
      'directors',
      `director-${director.id}`,
      result
    );
    const { error } = await supabase.from('directors').upsert({
      id: director.id,
      name: director.name,
      designation: director.designation,
      ownership_percent: director.ownershipPercent,
      photo_url: uploaded.url,
      photo_storage_path: uploaded.storagePath || director.photoStoragePath || '',
      bio: director.bio || '',
      email: director.email || '',
      phone: director.phone || '',
      order_num: director.order ?? 1,
      is_published: director.isPublished ?? true,
    });
    if (error) {
      result.errors.push(`directors (${director.name}): ${error.message}`);
    } else {
      result.migratedDirectors += 1;
    }
  }

  // 3. Migrate Projects & Project Images
  onStatus?.('Migrating projects and uploading local project photos to Storage…');
  const localProjects = getFromStorage<Project[]>(STORAGE_KEYS.PROJECTS, []);
  for (const project of localProjects) {
    const existsRemotely = projectIds.has(project.id) || projectSlugs.has(project.slug);
    let targetProjectId = project.id;

    if (existsRemotely && !overwrite) {
      const matched = (existingProjectsRes.data || []).find(
        (r: { id: string; slug: string }) => r.id === project.id || r.slug === project.slug
      );
      if (matched) targetProjectId = matched.id;
      result.skippedExisting += 1;
    } else {
      const uploadedCover = await resolveStorageUrlForMigration(
        project.cover_url,
        STORAGE_BUCKETS.PROJECTS,
        `projects/${project.id}`,
        `cover-${project.id}`,
        result
      );
      const { error } = await supabase.from('projects').upsert({
        id: project.id,
        title: project.title,
        slug: project.slug,
        category: project.category,
        location: project.location || '',
        client: project.client || '',
        summary: project.summary || '',
        description: project.description || '',
        scope: project.scope || [],
        equipment: project.equipment || [],
        cover_url: uploadedCover.url,
        cover_storage_path: uploadedCover.storagePath || project.cover_storage_path || '',
        media: project.media || [],
        photos: [],
        status: project.status || 'published',
        featured: Boolean(project.featured),
        order_num: project.order_num ?? 0,
      });
      if (error) {
        result.errors.push(`projects (${project.title}): ${error.message}`);
        continue;
      }
      result.insertedProjects += 1;
    }

    const photos: ProjectPhoto[] = project.photos || [];
    for (let idx = 0; idx < photos.length; idx++) {
      const photo = photos[idx];
      if (!overwrite && projectImageIds.has(photo.id)) {
        result.skippedExisting += 1;
        continue;
      }
      const uploadedImg = await resolveStorageUrlForMigration(
        photo.url,
        STORAGE_BUCKETS.PROJECTS,
        `projects/${targetProjectId}`,
        `photo-${photo.id}`,
        result
      );
      const { error } = await supabase.from('project_images').upsert({
        id: photo.id,
        project_id: targetProjectId,
        storage_bucket: STORAGE_BUCKETS.PROJECTS,
        storage_path: uploadedImg.storagePath || photo.storage_path || '',
        url: uploadedImg.url,
        media_type: photo.mediaType || (isVideoMedia(uploadedImg.url) ? 'video' : 'image'),
        caption: photo.caption || '',
        description: photo.description || '',
        category: photo.category || 'Work in Progress',
        order_num: photo.order ?? idx + 1,
        file_size: photo.file_size ?? 0,
        width: photo.width ?? null,
        height: photo.height ?? null,
        uploaded_at: photo.uploaded_at || new Date().toISOString(),
      });
      if (error) {
        result.errors.push(`project_images (${photo.id}): ${error.message}`);
      } else {
        result.insertedProjectImages += 1;
      }
    }
  }

  // 4. Migrate Services
  onStatus?.('Migrating services…');
  const localServices = getFromStorage<Service[]>(STORAGE_KEYS.SERVICES, []);
  for (const service of localServices) {
    if (!overwrite && serviceIds.has(service.id)) {
      result.skippedExisting += 1;
      continue;
    }
    const { error } = await supabase.from('services').upsert({
      id: service.id,
      order_num: service.order_num,
      title: service.title,
      slug: service.slug,
      description: service.description,
      details: service.details || '',
      icon: service.icon || 'HardHat',
      image_url: service.image_url || '',
      is_active: service.is_active ?? true,
    });
    if (error) {
      result.errors.push(`services (${service.title}): ${error.message}`);
    } else {
      result.insertedServices += 1;
    }
  }

  // 5. Migrate Gallery
  onStatus?.('Migrating gallery items…');
  const localGallery = getFromStorage<GalleryItem[]>(STORAGE_KEYS.GALLERY, []);
  for (const item of localGallery) {
    if (!overwrite && galleryIds.has(item.id)) {
      result.skippedExisting += 1;
      continue;
    }
    const uploaded = await resolveStorageUrlForMigration(
      item.image_url,
      STORAGE_BUCKETS.SITE,
      'gallery',
      `gallery-${item.id}`,
      result
    );
    const { error } = await supabase.from('gallery').upsert({
      id: item.id,
      title: item.title,
      category: item.category,
      image_url: uploaded.url,
      storage_bucket: STORAGE_BUCKETS.SITE,
      storage_path: uploaded.storagePath || item.storage_path || '',
      media_type: item.media_type || (isVideoMedia(uploaded.url) ? 'video' : 'image'),
      caption: item.caption || '',
      is_featured: Boolean(item.is_featured),
      is_published: item.is_published ?? true,
      order_num: item.order_num ?? 0,
    });
    if (error) {
      result.errors.push(`gallery (${item.title}): ${error.message}`);
    } else {
      result.insertedGallery += 1;
    }
  }

  // 6. Migrate News
  onStatus?.('Migrating news releases…');
  const localNews = getFromStorage<NewsItem[]>(STORAGE_KEYS.NEWS, []);
  for (const article of localNews) {
    if (!overwrite && newsIds.has(article.id)) {
      result.skippedExisting += 1;
      continue;
    }
    const { error } = await supabase.from('news').upsert({
      id: article.id,
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt || '',
      content: article.content,
      cover_url: article.cover_url || '',
      category: article.category || 'Operational Update',
      published_at: article.published_at || new Date().toISOString(),
      is_published: article.is_published ?? true,
    });
    if (error) {
      result.errors.push(`news (${article.title}): ${error.message}`);
    } else {
      result.insertedNews += 1;
    }
  }

  // 7. Migrate Contact Enquiries
  onStatus?.('Migrating local contact enquiries…');
  const localEnquiries = getFromStorage<Enquiry[]>(STORAGE_KEYS.ENQUIRIES, []);
  for (const enq of localEnquiries) {
    if (!overwrite && enquiryIds.has(enq.id)) {
      result.skippedExisting += 1;
      continue;
    }
    const { error } = await supabase.from('contact_enquiries').upsert({
      id: enq.id,
      name: enq.name,
      email: enq.email,
      phone: enq.phone || '',
      company: enq.company || '',
      service: enq.service || 'Mining Services',
      message: enq.message,
      status: enq.status || 'new',
      created_at: enq.created_at || new Date().toISOString(),
    });
    if (error) {
      result.errors.push(`contact_enquiries (${enq.name}): ${error.message}`);
    } else {
      result.insertedEnquiries += 1;
    }
  }

  onStatus?.('Migration complete.');
  return result;
}

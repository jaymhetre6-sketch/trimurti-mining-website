import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchProjectBySlug } from '../lib/supabase';
import { Project, ProjectPhoto, ProjectPhotoCategory } from '../types';
import { SeoHead } from '../components/seo/SeoHead';
import { MediaRenderer } from '../components/ui/MediaRenderer';
import {
  detectMediaKind,
  isVideoMedia,
  getProjectMediaCounts,
  formatMediaCountLabel,
  getResponsiveImageUrl,
} from '../lib/mediaUtils';
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  CheckCircle2,
  Hammer,
  Shield,
  Building,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  X,
  Layers,
  Image as ImageIcon,
  Film,
} from 'lucide-react';

const CATEGORIES: ProjectPhotoCategory[] = [
  'Before Work',
  'Site Inspection',
  'Work in Progress',
  'Treatment Process',
  'After Work',
];

export const ProjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  // Gallery & Lightbox States
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (slug) {
      setLoading(true);
      fetchProjectBySlug(slug)
        .then((p) => {
          setProject(p);
          if (p && p.cover_url) {
            setSelectedPhoto(p.cover_url);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [slug]);

  // Consolidate project photos with fallback to cover_url and media
  const allProjectPhotos: ProjectPhoto[] = useMemo(() => {
    if (!project) return [];
    if (project.photos && project.photos.length > 0) {
      return [...project.photos].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    const fallbackList: ProjectPhoto[] = [];
    if (project.cover_url) {
      fallbackList.push({
        id: 'cover',
        url: project.cover_url,
        caption: project.title,
        description: project.summary || 'Project Primary Cover View',
        category: 'Work in Progress',
        order: 0,
        uploaded_at: project.created_at || new Date().toISOString(),
      });
    }
    (project.media || []).forEach((url, i) => {
      if (url && url !== project.cover_url) {
        fallbackList.push({
          id: `media-${i}`,
          url,
          caption: `${project.title} - Operational Capture ${i + 1}`,
          description: 'On-site heavy earthmoving & extraction operations',
          category: (i % 2 === 0 ? 'Site Inspection' : 'Treatment Process') as ProjectPhotoCategory,
          order: i + 1,
          uploaded_at: project.created_at || new Date().toISOString(),
        });
      }
    });
    return fallbackList;
  }, [project]);

  // Filtered photos/videos based on selected category tab
  const filteredPhotos = useMemo(() => {
    if (selectedCategory === 'All') return allProjectPhotos;
    if (selectedCategory === 'Videos') {
      return allProjectPhotos.filter((p) => isVideoMedia(p.url, p.mediaType));
    }
    return allProjectPhotos.filter((p) => p.category === selectedCategory);
  }, [allProjectPhotos, selectedCategory]);

  // Category & media counts
  const { photoCount, videoCount } = useMemo(
    () => getProjectMediaCounts({ photos: allProjectPhotos, media: project?.media }),
    [allProjectPhotos, project?.media]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: allProjectPhotos.length,
      Videos: allProjectPhotos.filter((p) => isVideoMedia(p.url, p.mediaType)).length,
    };
    CATEGORIES.forEach((cat) => {
      counts[cat] = allProjectPhotos.filter((p) => p.category === cat).length;
    });
    return counts;
  }, [allProjectPhotos]);

  const visiblePhotos = useMemo(() => {
    return filteredPhotos.slice(0, visibleCount);
  }, [filteredPhotos, visibleCount]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null) return;
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : filteredPhotos.length - 1));
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev !== null && prev < filteredPhotos.length - 1 ? prev + 1 : 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredPhotos.length]);

  // Lock body scroll when Lightbox is active
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [lightboxIndex]);

  if (loading) {
    return (
      <div className="pt-40 pb-24 min-h-screen bg-[#111318] text-center text-[#B9C0C9]">
        <div className="w-8 h-8 border-2 border-[#FF6B18] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-xs uppercase tracking-widest">Loading Project Profile…</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="pt-40 pb-24 min-h-screen bg-[#111318] text-center px-6">
        <h2 className="text-2xl font-bold text-[#F5F5F2] mb-3">Project Profile Not Found</h2>
        <p className="text-sm text-[#7A838E] mb-6">The project you requested might have been updated or moved.</p>
        <Link to="/projects" className="btn-primary text-xs">
          Return to Projects Directory
        </Link>
      </div>
    );
  }

  const currentLightboxPhoto = lightboxIndex !== null ? filteredPhotos[lightboxIndex] : null;

  return (
    <div className="pt-32 pb-24 bg-[#111318] text-[#F5F5F2] min-h-screen">
      <SeoHead
        override={{
          title: `${project.title} | Trimurti Mining and Infrastructure`,
          description:
            project.summary ||
            `${project.title} — ${project.category} execution by Trimurti Mining and Infrastructure Private Limited.`,
          path: `/projects/${project.slug}`,
          ogType: 'article',
          image: project.cover_url,
          imageAlt: `${project.title} — Trimurti Mining and Infrastructure`,
        }}
      />
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {/* Back Link */}
        <div className="pb-8">
          <button
            onClick={() => navigate('/projects')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#B9C0C9] hover:text-[#FF6B18] transition-colors uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Projects Directory
          </button>
        </div>

        {/* Project Header Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pb-12 border-b border-white/[0.08]">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-[#171A20] border border-white/10 text-[10px] font-bold uppercase tracking-wider text-[#FF6B18]">
                {project.category}
              </span>
              {project.status && (
                <span className="px-3 py-1 bg-white/[0.04] border border-white/10 text-[10px] font-semibold uppercase tracking-wider text-[#B9C0C9]">
                  Status: {project.status}
                </span>
              )}
              {allProjectPhotos.length > 0 && (
                <span className="px-3 py-1 bg-[#FF6B18]/15 border border-[#FF6B18]/30 text-[10px] font-semibold uppercase tracking-wider text-[#FF6B18] flex items-center gap-1.5">
                  {videoCount > 0 ? <Film className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />}
                  {formatMediaCountLabel(photoCount, videoCount)}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] text-[#F5F5F2]">
              {project.title}
            </h1>

            {project.summary && (
              <p className="text-base sm:text-lg text-[#B9C0C9] font-light leading-relaxed">
                {project.summary}
              </p>
            )}
          </div>

          {/* Key Facts Box */}
          <div className="lg:col-span-4 p-6 bg-[#171A20] border border-white/10 space-y-4 w-full">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#FF6B18]">
              Assignment Specifications
            </h2>

            {project.location && (
              <div className="flex items-start gap-3 text-xs">
                <MapPin className="w-4 h-4 text-[#FF6B18] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[#7A838E] text-[10px] uppercase font-semibold">Location</span>
                  <span className="text-[#F5F5F2] font-medium">{project.location}</span>
                </div>
              </div>
            )}

            {project.client && (
              <div className="flex items-start gap-3 text-xs">
                <Building className="w-4 h-4 text-[#FF6B18] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[#7A838E] text-[10px] uppercase font-semibold">Client Sector</span>
                  <span className="text-[#F5F5F2] font-medium">{project.client}</span>
                </div>
              </div>
            )}

            <div className="flex items-start gap-3 text-xs">
              <Shield className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="block text-[#7A838E] text-[10px] uppercase font-semibold">Safety Protocol</span>
                <span className="text-emerald-300 font-medium">Standard Zero-Harm Compliant</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/contact"
                className="btn-primary w-full py-3 text-xs text-center justify-center"
              >
                Request Quotation for Similar Scope
                <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>
          </div>
        </div>

        {/* Primary Hero Preview & Quick Switcher */}
        <div className="py-12 space-y-4">
          {(() => {
            const heroUrl = selectedPhoto || project.cover_url;
            const activeHeroItem = allProjectPhotos.find((p) => p.url === heroUrl);
            const isHeroVideo = isVideoMedia(heroUrl, activeHeroItem?.mediaType);

            return (
              <div className="relative h-[400px] sm:h-[550px] bg-[#171A20] border border-white/10 overflow-hidden group">
                <MediaRenderer
                  src={heroUrl}
                  alt={activeHeroItem?.caption || project.title}
                  mediaType={activeHeroItem?.mediaType}
                  mode={isHeroVideo ? 'player' : 'thumbnail'}
                  showVideoBadge={false}
                  className={
                    isHeroVideo
                      ? 'w-full h-full object-contain bg-black'
                      : 'w-full h-full object-cover transition-transform duration-700 group-hover:scale-102'
                  }
                />
                {!isHeroVideo && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                )}
                <div
                  className={
                    isHeroVideo
                      ? 'absolute top-4 right-4 z-10'
                      : 'absolute bottom-6 left-6 right-6 flex items-end justify-between'
                  }
                >
                  {!isHeroVideo && (
                    <div>
                      <span className="inline-block px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#FF6B18] text-[#111318] mb-1">
                        Primary Visual Showcase
                      </span>
                      <p className="text-sm font-semibold text-white drop-shadow-md">
                        {activeHeroItem?.caption || project.title}
                      </p>
                    </div>
                  )}
                  <button
                    onClick={() => {
                      const idx = filteredPhotos.findIndex((p) => p.url === heroUrl);
                      setLightboxIndex(idx >= 0 ? idx : 0);
                    }}
                    className="btn-secondary text-xs py-2 px-3.5 bg-black/70 backdrop-blur-sm border-white/20 text-white hover:text-[#FF6B18] inline-flex items-center gap-1.5"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Enlarge</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Reel Thumbnails if multiple */}
          {allProjectPhotos.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
              {allProjectPhotos.slice(0, 10).map((photo, i) => (
                <button
                  key={photo.id || i}
                  onClick={() => setSelectedPhoto(photo.url)}
                  className={`relative w-24 h-16 flex-shrink-0 border-2 overflow-hidden transition-all ${
                    (selectedPhoto || project.cover_url) === photo.url
                      ? 'border-[#FF6B18]'
                      : 'border-white/10 opacity-60 hover:opacity-100'
                  }`}
                  title={photo.caption || `Media ${i + 1}`}
                >
                  <MediaRenderer
                    src={photo.url}
                    alt={photo.caption || `${project.title} - ${photo.category} view ${i + 1}`}
                    mediaType={photo.mediaType}
                    mode="thumbnail"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
              {allProjectPhotos.length > 10 && (
                <a
                  href="#project-gallery"
                  className="w-24 h-16 flex-shrink-0 border border-white/10 bg-[#171A20] flex flex-col items-center justify-center text-[10px] text-[#B9C0C9] hover:text-[#FF6B18] transition-colors"
                >
                  <span>+{allProjectPhotos.length - 10}</span>
                  <span className="uppercase text-[9px]">View All</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* Narrative & Equipment Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 py-10 border-b border-white/[0.08]">
          <div className="lg:col-span-7 space-y-6">
            <h2 className="text-2xl font-bold text-[#F5F5F2] tracking-tight">
              Operational Scope & Execution Narrative
            </h2>
            <div className="text-sm sm:text-base text-[#7A838E] leading-relaxed space-y-4">
              <p>{project.description}</p>
              <p>
                Trimurti’s operational engineers coordinated directly with on-site surveying teams to ensure benchmark levels, slope gradients and dust suppression schedules were met without operational halts.
              </p>
            </div>

            {/* Scope Checklist */}
            {project.scope && project.scope.length > 0 && (
              <div className="pt-6 space-y-3">
                <h3 className="text-sm uppercase font-bold tracking-wider text-[#FF6B18]">
                  Key Deliverables Executed:
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {project.scope.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[#171A20] border border-white/[0.06] flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#FF6B18] flex-shrink-0 mt-0.5" />
                      <span className="text-xs text-[#F5F5F2]">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Plant & Machinery Deployed */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-8 bg-[#171A20] border border-white/10 space-y-4">
              <div className="flex items-center gap-2 text-[#FF6B18]">
                <Hammer className="w-5 h-5" />
                <h3 className="text-sm uppercase font-bold tracking-wider">
                  Heavy Plant & Fleet Mobilized
                </h3>
              </div>
              <p className="text-xs text-[#7A838E] leading-relaxed">
                Machinery and support equipment deployed for this assignment to ensure rigorous production rates:
              </p>
              <ul className="space-y-2 pt-2">
                {(project.equipment && project.equipment.length > 0
                  ? project.equipment
                  : [
                      '30T - 48T Heavy Hydraulic Excavators',
                      'Multi-Axle Heavy Tipper Dumpers',
                      'Crawler Dozers (Blade & Ripper equipped)',
                      'Vibratory Soil Compactor Rollers',
                      'High-Capacity Water Sprinkler Bowsers',
                    ]
                ).map((eq, i) => (
                  <li
                    key={i}
                    className="p-3 bg-[#111318] border border-white/[0.06] text-xs font-semibold text-[#F5F5F2] flex items-center gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
                    {eq}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* COMPREHENSIVE PROJECT PHOTOGRAPHS GALLERY */}
        {/* ============================================================== */}
        <div id="project-gallery" className="py-16 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#171A20] border border-white/10 text-[#FF6B18] text-xs font-bold uppercase tracking-wider mb-2">
                <Layers className="w-3.5 h-3.5" />
                <span>On-Site Photographic &amp; Video Record</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F2]">
                Project Gallery &amp; Process Documentation
              </h2>
              <p className="text-xs sm:text-sm text-[#7A838E] mt-1">
                Visual log of site photos and videos across inspection, progressive earthwork, treatment stages, and completion.
              </p>
            </div>

            <div className="text-xs text-[#B9C0C9] font-mono bg-[#171A20] px-3 py-1.5 border border-white/10 self-start md:self-auto">
              Total Media:{' '}
              <span className="text-[#FF6B18] font-bold">
                {formatMediaCountLabel(photoCount, videoCount)}
              </span>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-4">
            <button
              onClick={() => {
                setSelectedCategory('All');
                setVisibleCount(12);
              }}
              className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-all border ${
                selectedCategory === 'All'
                  ? 'bg-[#FF6B18] text-[#111318] border-[#FF6B18]'
                  : 'bg-[#171A20] text-[#B9C0C9] border-white/10 hover:border-white/30 hover:text-white'
              }`}
            >
              All Media ({categoryCounts['All'] || 0})
            </button>

            {CATEGORIES.map((cat) => {
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setVisibleCount(12);
                  }}
                  className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-all border flex items-center gap-1.5 ${
                    selectedCategory === cat
                      ? 'bg-[#FF6B18] text-[#111318] border-[#FF6B18]'
                      : 'bg-[#171A20] text-[#B9C0C9] border-white/10 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-none font-mono ${
                      selectedCategory === cat ? 'bg-black/20 text-[#111318]' : 'bg-white/5 text-[#7A838E]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {videoCount > 0 && (
              <button
                onClick={() => {
                  setSelectedCategory('Videos');
                  setVisibleCount(12);
                }}
                className={`px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-all border flex items-center gap-1.5 ${
                  selectedCategory === 'Videos'
                    ? 'bg-[#FF6B18] text-[#111318] border-[#FF6B18]'
                    : 'bg-[#171A20] text-[#B9C0C9] border-white/10 hover:border-white/30 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Videos</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-none font-mono ${
                    selectedCategory === 'Videos' ? 'bg-black/20 text-[#111318]' : 'bg-white/5 text-[#7A838E]'
                  }`}
                >
                  {videoCount}
                </span>
              </button>
            )}
          </div>

          {/* Media Grid */}
          {filteredPhotos.length === 0 ? (
            <div className="p-12 text-center bg-[#171A20] border border-white/10 text-[#7A838E]">
              <ImageIcon className="w-10 h-10 mx-auto text-[#FF6B18]/40 mb-3" />
              <p className="text-sm font-semibold text-[#F5F5F2]">No media items in {selectedCategory}</p>
              <p className="text-xs mt-1">Select another category or view all project media above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {visiblePhotos.map((photo, index) => {
                const isVideo = isVideoMedia(photo.url, photo.mediaType);
                return (
                  <div
                    key={photo.id || index}
                    onClick={() => setLightboxIndex(index)}
                    className="group relative bg-[#171A20] border border-white/10 hover:border-[#FF6B18] transition-all duration-300 overflow-hidden flex flex-col cursor-pointer"
                  >
                    {/* Media Thumbnail */}
                    <div className="aspect-[4/3] w-full overflow-hidden relative bg-[#111318]">
                      <MediaRenderer
                        src={isVideo ? photo.url : getResponsiveImageUrl(photo.url, 720)}
                        alt={photo.caption || project.title}
                        mediaType={photo.mediaType}
                        mode="thumbnail"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Category & Video Badges */}
                      <div className="absolute top-2 left-2 z-10 flex items-center gap-1">
                        <span className="inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-black/80 backdrop-blur-sm text-[#FF6B18] border border-white/10">
                          {photo.category}
                        </span>
                        {isVideo && (
                          <span className="inline-block px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-[#FF6B18] text-[#111318]">
                            VIDEO
                          </span>
                        )}
                      </div>

                      {/* Enlarge Hover Overlay */}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="px-3 py-1.5 bg-[#FF6B18] text-[#111318] text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-lg">
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>{isVideo ? 'Play Video' : 'Enlarge'}</span>
                        </span>
                      </div>
                    </div>

                  {/* Photo Info Caption */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#F5F5F2] line-clamp-1 group-hover:text-[#FF6B18] transition-colors">
                        {photo.caption || `Photograph ${index + 1}`}
                      </p>
                      {photo.description && (
                        <p className="text-[11px] text-[#7A838E] line-clamp-2 mt-1">
                          {photo.description}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 mt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-[#7A838E] font-mono">
                      <span>Phase: {photo.category}</span>
                      <span>#{index + 1}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          )}

          {/* Load More Pagination */}
          {visibleCount < filteredPhotos.length && (
            <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="btn-primary text-xs py-3 px-8 uppercase tracking-wider"
              >
                Load More Photographs (Showing {visiblePhotos.length} of {filteredPhotos.length})
              </button>
              {filteredPhotos.length > visibleCount + 12 && (
                <button
                  onClick={() => setVisibleCount(filteredPhotos.length)}
                  className="btn-secondary text-xs py-3 px-6 uppercase tracking-wider"
                >
                  Show All ({filteredPhotos.length})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* FULL-SCREEN LIGHTBOX MODAL WITH NEXT / PREV NAVIGATION */}
      {/* ============================================================== */}
      {lightboxIndex !== null && currentLightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0B0C0E]/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10 flex-shrink-0">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#FF6B18] text-[#111318]">
                {currentLightboxPhoto.category}
              </span>
              <span className="text-xs text-[#B9C0C9] hidden sm:inline">
                {project.title}
              </span>
            </div>

            {/* Counter */}
            <div className="text-xs font-mono text-[#F5F5F2]">
              Item <span className="text-[#FF6B18] font-bold">{lightboxIndex + 1}</span> of{' '}
              <span className="font-bold">{filteredPhotos.length}</span>
            </div>

            {/* Close Button */}
            <button
              onClick={() => setLightboxIndex(null)}
              className="p-2 text-[#B9C0C9] hover:text-white hover:bg-white/10 transition-colors"
              title="Close Fullscreen (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Central Image Viewport with Next/Prev Arrows */}
          <div className="relative flex-1 flex items-center justify-center p-2 sm:p-6 min-h-0 overflow-hidden">
            {/* Prev Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev !== null && prev > 0 ? prev - 1 : filteredPhotos.length - 1
                );
              }}
              className="absolute left-2 sm:left-4 z-20 p-3 bg-black/70 hover:bg-[#FF6B18] text-white hover:text-[#111318] border border-white/20 transition-all shadow-xl"
              title="Previous Photograph (Left Arrow)"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Main Full-Size Image or Video Player */}
            <div className="max-h-full max-w-full flex items-center justify-center">
              <MediaRenderer
                key={currentLightboxPhoto.id || lightboxIndex}
                src={currentLightboxPhoto.url}
                alt={currentLightboxPhoto.caption || project.title}
                mediaType={currentLightboxPhoto.mediaType}
                mode="player"
                autoPlay
                className={
                  detectMediaKind(currentLightboxPhoto.url, currentLightboxPhoto.mediaType) === 'embed'
                    ? 'w-[88vw] max-w-5xl aspect-video border border-white/10 shadow-2xl bg-black'
                    : detectMediaKind(currentLightboxPhoto.url, currentLightboxPhoto.mediaType) === 'video'
                    ? 'w-[88vw] max-w-5xl max-h-[72vh] object-contain border border-white/10 shadow-2xl bg-black'
                    : 'max-h-[68vh] sm:max-h-[72vh] max-w-[90vw] object-contain border border-white/10 shadow-2xl'
                }
              />
            </div>

            {/* Next Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev !== null && prev < filteredPhotos.length - 1 ? prev + 1 : 0
                );
              }}
              className="absolute right-2 sm:right-4 z-20 p-3 bg-black/70 hover:bg-[#FF6B18] text-white hover:text-[#111318] border border-white/20 transition-all shadow-xl"
              title="Next Photograph (Right Arrow)"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Bottom Bar: Captions & Mini Thumbnail Strip */}
          <div className="space-y-3 pt-3 border-t border-white/10 flex-shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-4xl mx-auto text-center sm:text-left">
              <div>
                <p className="text-sm font-bold text-[#F5F5F2]">
                  {currentLightboxPhoto.caption || `Photograph ${lightboxIndex + 1}`}
                </p>
                {currentLightboxPhoto.description && (
                  <p className="text-xs text-[#B9C0C9] mt-0.5">
                    {currentLightboxPhoto.description}
                  </p>
                )}
              </div>
              <span className="text-[10px] text-[#7A838E] font-mono whitespace-nowrap">
                Category: {currentLightboxPhoto.category}
              </span>
            </div>

            {/* Thumbnail Quick Picker */}
            {filteredPhotos.length > 1 && (
              <div className="flex justify-center gap-2 overflow-x-auto py-1 scrollbar-thin max-w-3xl mx-auto">
                {filteredPhotos.map((p, idx) => (
                  <button
                    key={p.id || idx}
                    onClick={() => setLightboxIndex(idx)}
                    className={`w-14 h-10 flex-shrink-0 border-2 overflow-hidden transition-all ${
                      idx === lightboxIndex
                        ? 'border-[#FF6B18] scale-105'
                        : 'border-white/10 opacity-50 hover:opacity-100'
                    }`}
                  >
                    <MediaRenderer
                      src={p.url}
                      alt={p.caption || `${project.title} preview thumbnail ${idx + 1}`}
                      mediaType={p.mediaType}
                      mode="thumbnail"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

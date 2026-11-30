import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchGallery } from '../lib/supabase';
import { GalleryItem } from '../types';
import { MediaRenderer } from '../components/ui/MediaRenderer';
import { detectMediaKind, isVideoMedia, getResponsiveImageUrl } from '../lib/mediaUtils';
import { Maximize2, X } from 'lucide-react';
import { Link } from 'react-router-dom';

export const GalleryPage: React.FC = () => {
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [category, setCategory] = useState('All');
  const [activeMedia, setActiveMedia] = useState<GalleryItem | null>(null);

  useEffect(() => {
    let active = true;
    fetchGallery()
      .then((data) => {
        if (active) setGallery(data);
      })
      .catch((err) => console.warn('Gallery page load warning:', err));
    return () => {
      active = false;
    };
  }, []);

  const categories = ['All', 'Mining Operations', 'Material Handling', 'Earthwork & Excavation', 'Road Construction', 'Videos'];

  const filtered =
    category === 'All'
      ? gallery
      : category === 'Videos'
      ? gallery.filter((item) => isVideoMedia(item.image_url, item.media_type))
      : gallery.filter(
          (item) =>
            item.category.toLowerCase().includes(category.toLowerCase()) ||
            category.toLowerCase().includes(item.category.toLowerCase())
        );

  return (
    <div className="pt-32 pb-24 bg-white text-[#171717] min-h-screen">
      {/* Page Header */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pb-12 border-b border-[#E5E7EB]">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
            <span className="text-xs font-bold tracking-[0.22em] text-[#FF6B18] uppercase">Field Documentation</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05] text-[#171717]">
            Operational <br />
            <span className="text-[#FF6B18]">gallery.</span>
          </h1>
          <p className="text-base sm:text-lg text-[#626B75] font-light leading-relaxed pt-2">
            High-resolution visual record of open-cast operations, heavy plant deployments, aggregate logistics and infrastructure construction.
          </p>
        </div>
      </section>

      {/* Filter Tabs */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pt-10">
        <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#E5E7EB]">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-all border ${
                category === cat
                  ? 'bg-[#FF6B18] text-white border-[#FF6B18]'
                  : 'bg-white text-[#626B75] border-[#E5E7EB] hover:border-[#FF6B18] hover:text-[#171717]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Media Grid */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filtered.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5, delay: (idx % 3) * 0.06 }}
                onClick={() => setActiveMedia(item)}
                className="group bg-white border border-[#E5E7EB] overflow-hidden cursor-pointer hover:border-[#FF6B18]/60 shadow-card hover:shadow-elevated transition-all flex flex-col justify-between"
              >
                <div className="relative aspect-[4/3] w-full bg-[#F5F6F8] border-b border-[#E5E7EB] overflow-hidden flex items-center justify-center p-2">
                  <MediaRenderer
                    src={isVideoMedia(item.image_url, item.media_type) ? item.image_url : getResponsiveImageUrl(item.image_url, 800)}
                    alt={item.title}
                    mediaType={item.media_type}
                    mode="thumbnail"
                    className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-[1.02]"
                  />

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 bg-white/95 text-[10px] font-bold uppercase tracking-wider text-[#FF6B18] border border-[#E5E7EB] shadow-card">
                      {item.category}
                    </span>
                    {isVideoMedia(item.image_url, item.media_type) && (
                      <span className="px-2 py-1 bg-[#FF6B18] text-[10px] font-black uppercase tracking-wider text-white">
                        VIDEO
                      </span>
                    )}
                  </div>

                  <div className="absolute top-3 right-3 p-2 bg-white/95 border border-[#E5E7EB] text-[#626B75] group-hover:bg-[#FF6B18] group-hover:text-white group-hover:border-[#FF6B18] transition-colors shadow-card">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="p-4 bg-white space-y-1">
                  <h2 className="text-sm font-bold text-[#171717] group-hover:text-[#FF6B18] transition-colors line-clamp-1">
                    {item.title}
                  </h2>
                  {item.caption && (
                    <p className="text-[11px] text-[#626B75] line-clamp-1">{item.caption}</p>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </section>

      {/* Lightbox Modal — Full image visibility with object-contain */}
      <AnimatePresence>
        {activeMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setActiveMedia(null)}
          >
            <div
              className="relative max-w-5xl w-full max-h-[90vh] flex flex-col bg-white border border-[#E5E7EB] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setActiveMedia(null)}
                className="absolute top-4 right-4 z-10 p-2 bg-white/95 text-[#626B75] hover:text-[#FF6B18] border border-[#E5E7EB] shadow-card transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Full image visible — object-contain */}
              <div className="relative h-[65vh] bg-[#F5F6F8] flex items-center justify-center p-2 sm:p-4">
                <MediaRenderer
                  src={activeMedia.image_url}
                  alt={activeMedia.title}
                  mediaType={activeMedia.media_type}
                  mode="player"
                  autoPlay
                  className={
                    detectMediaKind(activeMedia.image_url, activeMedia.media_type) === 'embed'
                      ? 'w-full h-full'
                      : 'max-w-full max-h-full object-contain'
                  }
                />
              </div>

              <div className="p-6 bg-white border-t border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B18]">
                    {activeMedia.category}
                  </span>
                  <h3 className="text-lg font-bold text-[#171717]">{activeMedia.title}</h3>
                  {activeMedia.caption && (
                    <p className="text-xs text-[#626B75] mt-1">{activeMedia.caption}</p>
                  )}
                </div>
                <Link
                  to="/contact"
                  className="btn-primary text-xs py-2.5 px-4 whitespace-nowrap"
                  onClick={() => setActiveMedia(null)}
                >
                  Contact About Operation
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

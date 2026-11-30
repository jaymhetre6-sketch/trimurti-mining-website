import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fetchProjects } from '../lib/supabase';
import { Project } from '../types';
import { getProjectMediaCounts, formatMediaCountLabel } from '../lib/mediaUtils';
import { Search, Tag, MapPin, ArrowUpRight, Filter, Image as ImageIcon } from 'lucide-react';

export const ProjectsPage: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    let active = true;
    fetchProjects(true)
      .then((data) => {
        if (active) setProjects(data);
      })
      .catch((err) => console.warn('Projects page load warning:', err));
    return () => {
      active = false;
    };
  }, []);

  const categories = ['All', 'Mining Services', 'Earthwork & Excavation', 'Material Handling', 'Road Construction'];

  const filtered = projects.filter((p) => {
    const matchesCat = category === 'All' || p.category.toLowerCase().includes(category.toLowerCase()) || category.toLowerCase().includes(p.category.toLowerCase());
    const matchesSearch = !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase()) ||
      (p.location && p.location.toLowerCase().includes(search.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="pt-32 pb-24 bg-white text-[#171717] min-h-screen">
      {/* Page Header */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pb-12 border-b border-[#E5E7EB]">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
            <span className="text-xs font-bold tracking-[0.22em] text-[#FF6B18] uppercase">
              Portfolio & Assignments
            </span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05]">
            Work in <br />
            <span className="text-[#FF6B18]">motion.</span>
          </h1>
          <p className="text-base sm:text-lg text-[#626B75] font-light leading-relaxed pt-2">
            Explore surface mining overburden excavation, bulk earthwork, highway formation, and pit logistics projects executed by TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED.
          </p>
          <p className="text-xs text-[#626B75] border-l-2 border-[#FF6B18]/50 pl-3">
            Note: Project information is displayed in accordance with client confidentiality agreements. Representative imagery is utilized where client nondisclosure governs.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/services" className="btn-secondary text-xs py-2.5 px-4">
              Explore Our Services
            </Link>
            <Link to="/about" className="btn-secondary text-xs py-2.5 px-4">
              About Trimurti
            </Link>
            <Link to="/contact" className="btn-primary text-xs py-2.5 px-4">
              Request Project Quote
            </Link>
          </div>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pt-10">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 bg-[#F5F6F8] border border-[#E5E7EB]">
          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider transition-all ${
                  category === cat
                    ? 'bg-[#FF6B18] text-white shadow-glow-orange'
                    : 'bg-white text-[#626B75] border border-[#E5E7EB] hover:border-[#FF6B18]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scope, location, keyword…"
              className="w-full bg-[#F5F6F8] border border-[#E5E7EB] pl-10 pr-4 py-2 text-xs text-[#171717] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-12">
        {filtered.length === 0 ? (
          <div className="p-16 text-center bg-[#F5F6F8] border border-[#E5E7EB] space-y-3">
            <p className="text-base font-semibold text-[#171717]">No projects match your current filter.</p>
            <p className="text-xs text-[#626B75]">Try clearing the search query or selecting "All" categories.</p>
            <button
              onClick={() => {
                setCategory('All');
                setSearch('');
              }}
              className="btn-secondary text-xs mt-4"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
            <AnimatePresence mode="popLayout">
              {filtered.map((project, idx) => (
                <motion.article
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  className="group bg-white border border-[#E5E7EB] shadow-card overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F5F6F8] border-b border-[#E5E7EB] flex items-center justify-center p-2">
                    <img
                      src={project.cover_url}
                      alt={`${project.title} — ${project.category} by TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-[1.02]"
                    />

                    <div className="absolute top-3 left-3">
                      <span className="px-3 py-1 bg-white/95 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-[#FF6B18] border border-[#E5E7EB] shadow-card">
                        {project.category}
                      </span>
                    </div>

                    {project.location && (
                      <div className="absolute top-3 right-3">
                        <span className="px-3 py-1 bg-white/95 backdrop-blur-md text-[10px] text-[#626B75] border border-[#E5E7EB] shadow-card flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#FF6B18]" />
                          {project.location}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-8 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <h2 className="text-xl sm:text-2xl font-bold text-[#171717] group-hover:text-[#FF6B18] transition-colors">
                        {project.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#626B75] leading-relaxed line-clamp-3">
                        {project.description}
                      </p>
                    </div>

                    {project.scope && project.scope.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        <span className="text-[10px] uppercase font-bold text-[#FF6B18] tracking-wider block">
                          Scope Highlights:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {project.scope.slice(0, 3).map((item, i) => (
                            <span
                              key={i}
                              className="text-[10px] px-2.5 py-1 bg-[#F5F6F8] border border-[#E5E7EB] text-[#626B75]"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-6 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-xs font-bold text-[#626B75]">
                      <div className="flex items-center gap-3">
                        <Link
                          to={`/projects/${project.slug}`}
                          className="inline-flex items-center gap-1.5 text-[#171717] group-hover:text-[#FF6B18] transition-colors"
                        >
                          <span>Full Project Profile</span>
                          <ArrowUpRight className="w-4 h-4 text-[#FF6B18]" />
                        </Link>
                        <Link
                          to={`/projects/${project.slug}#project-gallery`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F5F6F8] border border-[#E5E7EB] text-[10px] font-mono text-[#FF6B18] hover:border-[#FF6B18] transition-colors"
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>
                            {(() => {
                              const { photoCount, videoCount } = getProjectMediaCounts(project);
                              return formatMediaCountLabel(photoCount, videoCount);
                            })()}
                          </span>
                        </Link>
                      </div>

                      <Link
                        to="/contact"
                        className="text-[11px] text-[#626B75] hover:text-[#FF6B18] uppercase tracking-wider"
                      >
                        Request Quote
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
};

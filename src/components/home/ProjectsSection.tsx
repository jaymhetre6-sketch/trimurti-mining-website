import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { fetchProjects } from '../../lib/supabase';
import { Project } from '../../types';
import { getProjectMediaCounts, formatMediaCountLabel } from '../../lib/mediaUtils';
import { ArrowUpRight, MapPin, Tag, Image as ImageIcon } from 'lucide-react';

export const ProjectsSection: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  useEffect(() => {
    let active = true;
    fetchProjects(true)
      .then((data) => {
        if (active) setProjects(data);
      })
      .catch((err) => console.warn('Projects section load warning:', err));
    return () => {
      active = false;
    };
  }, []);

  const categories = ['All', 'Mining Services', 'Earthwork & Excavation', 'Material Handling', 'Road Construction'];

  const filteredProjects = selectedCategory === 'All'
    ? projects
    : projects.filter((p) => p.category.toLowerCase().includes(selectedCategory.toLowerCase()) || selectedCategory.toLowerCase().includes(p.category.toLowerCase()));

  return (
    <section id="projects" className="py-24 md:py-32 bg-white text-[#171717] relative">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {/* Section Heading & Notice */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-[#E5E7EB]">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
              <span className="text-xs font-bold tracking-[0.22em] text-[#FF6B18] uppercase">
                Selected Work
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.08] text-[#171717]">
              Work in <br />
              <span className="italic font-light text-[#FF6B18]">motion.</span>
            </h2>
          </div>
          <div className="max-w-md">
            <p className="text-xs sm:text-sm text-[#626B75] leading-relaxed border-l-2 border-[#FF6B18]/50 pl-4">
              Project information will be added following client approval. The imagery below is representative and does not depict company projects.
            </p>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 py-8 overflow-x-auto no-scrollbar">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-all duration-200 border ${
                selectedCategory === category
                  ? 'bg-[#FF6B18] text-white border-[#FF6B18] shadow-glow-orange'
                  : 'bg-white text-[#626B75] border-[#E5E7EB] hover:border-[#FF6B18] hover:text-[#171717]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project, idx) => (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, clipPath: 'inset(10% 0 10% 0)' }}
                animate={{ opacity: 1, clipPath: 'inset(0% 0 0% 0)' }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.6, delay: (idx % 2) * 0.1 }}
                className="group relative bg-white border border-[#E5E7EB] hover:border-[#FF6B18]/40 overflow-hidden flex flex-col shadow-card hover:shadow-elevated transition-all"
              >
                {/* Project Cover Image — Landscape Only */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F5F6F8] border-b border-[#E5E7EB] flex items-center justify-center p-2">
                  <img
                    src={project.cover_url}
                    alt={`${project.title} — ${project.category} project by TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-contain transition-transform duration-700 group-hover:scale-[1.02]"
                  />

                  {/* Category Pill on Image */}
                  <div className="absolute top-3 left-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-card text-[10px] uppercase tracking-wider font-bold text-[#FF6B18]">
                      <Tag className="w-3 h-3" />
                      {project.category}
                    </span>
                  </div>

                  {project.location && (
                    <div className="absolute top-3 right-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-card text-[10px] text-[#626B75] font-medium">
                        <MapPin className="w-3 h-3 text-[#FF6B18]" />
                        {project.location}
                      </span>
                    </div>
                  )}
                </div>

                {/* Project Info */}
                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-xl sm:text-2xl font-bold text-[#171717] group-hover:text-[#FF6B18] transition-colors tracking-tight">
                      {project.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#626B75] line-clamp-2 leading-relaxed">
                      {project.summary || project.description}
                    </p>
                  </div>

                  {/* Scope badges preview */}
                  {project.scope && project.scope.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {project.scope.slice(0, 2).map((item, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2.5 py-1 bg-[#F5F6F8] border border-[#E5E7EB] text-[#626B75]"
                        >
                          {item}
                        </span>
                      ))}
                      {project.scope.length > 2 && (
                        <span className="text-[10px] px-2 py-1 bg-[#F5F6F8] border border-[#E5E7EB] text-[#626B75]">
                          +{project.scope.length - 2} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Footer link to Project Details */}
                  <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-xs font-bold text-[#626B75]">
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/projects/${project.slug}`}
                        className="inline-flex items-center gap-1.5 text-[#171717] group-hover:text-[#FF6B18] transition-colors"
                      >
                        <span>View Project Details</span>
                        <ArrowUpRight className="w-4 h-4 text-[#FF6B18] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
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
                      Enquire Similar Scope
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>

        {/* View all projects button */}
        <div className="mt-14 text-center">
          <Link to="/projects" className="btn-secondary text-xs">
            Browse All Tracked &amp; Representative Projects
            <ArrowUpRight className="w-3.5 h-3.5 ml-1 text-[#FF6B18]" />
          </Link>
        </div>
      </div>
    </section>
  );
};

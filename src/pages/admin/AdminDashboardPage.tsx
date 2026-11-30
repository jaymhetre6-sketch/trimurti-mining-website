import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  adminAuth,
  isLiveSupabase,
  fetchProjects,
  saveProject,
  deleteProject,
  fetchServices,
  saveService,
  deleteService,
  fetchGallery,
  saveGalleryItem,
  deleteGalleryItem,
  fetchNews,
  saveNewsItem,
  deleteNewsItem,
  fetchEnquiries,
  updateEnquiryStatus,
  deleteEnquiry,
  fetchAuditLogs,
  fetchCompanyProfile,
  uploadMediaAsset,
  STORAGE_BUCKETS,
} from '../../lib/supabase';
import { Project, Service, GalleryItem, NewsItem, Enquiry, AuditLog, CompanyProfile } from '../../types';
import { INITIAL_COMPANY_PROFILE } from '../../lib/seedData';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { MediaRenderer } from '../../components/ui/MediaRenderer';
import { ProjectPhotosManager } from '../../components/admin/ProjectPhotosManager';
import { CompanyProfileEditor } from '../../components/admin/CompanyProfileEditor';
import { SupabaseMigrationPanel } from '../../components/admin/SupabaseMigrationPanel';
import {
  isVideoFile,
  isVideoMedia,
  getProjectMediaCounts,
  formatMediaCountLabel,
} from '../../lib/mediaUtils';
import {
  Briefcase,
  Image,
  Wrench,
  Newspaper,
  Inbox,
  Activity,
  LogOut,
  ExternalLink,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Upload,
  Eye,
  EyeOff,
  Database,
  AlertCircle,
  CheckCircle2,
  Phone,
  Mail,
  Building,
  Calendar,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [sessionLoading, setSessionLoading] = useState(true);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'projects' | 'gallery' | 'services' | 'news' | 'company' | 'enquiries' | 'sync' | 'activity'>('projects');

  // Data States
  const [projects, setProjects] = useState<Project[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(INITIAL_COMPANY_PROFILE);

  // Feedback & Loading
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Forms / Editing states
  const [editingProject, setEditingProject] = useState<Partial<Project> | null>(null);
  const [managingPhotosProject, setManagingPhotosProject] = useState<Project | null>(null);
  const [editingService, setEditingService] = useState<Partial<Service> | null>(null);
  const [editingGallery, setEditingGallery] = useState<Partial<GalleryItem> | null>(null);
  const [editingNews, setEditingNews] = useState<Partial<NewsItem> | null>(null);
  const [viewingEnquiry, setViewingEnquiry] = useState<Enquiry | null>(null);

  // Scope & Equipment raw text inputs for Project Editor
  const [scopeInput, setScopeInput] = useState('');
  const [equipmentInput, setEquipmentInput] = useState('');

  // Media upload state
  const [uploadingFile, setUploadingFile] = useState(false);

  // Verify Session
  useEffect(() => {
    let active = true;
    adminAuth
      .getSession()
      .then((res) => {
        if (!active) return;
        if (!res.authenticated) {
          navigate('/admin/login');
        } else {
          setAdminEmail(res.email || 'Admin');
          setSessionLoading(false);
          loadAllData();
        }
      })
      .catch(() => {
        if (active) navigate('/admin/login');
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  const loadAllData = async () => {
    try {
      const results = await Promise.allSettled([
        fetchProjects(false),
        fetchServices(),
        fetchGallery(),
        fetchNews(false),
        fetchEnquiries(),
        fetchAuditLogs(),
        fetchCompanyProfile(),
      ]);

      const [projRes, servRes, gallRes, newsRes, enqRes, auditRes, profileRes] = results;
      if (projRes.status === 'fulfilled') setProjects(projRes.value);
      if (servRes.status === 'fulfilled') setServices(servRes.value);
      if (gallRes.status === 'fulfilled') setGallery(gallRes.value);
      if (newsRes.status === 'fulfilled') setNews(newsRes.value);
      if (enqRes.status === 'fulfilled') setEnquiries(enqRes.value);
      if (auditRes.status === 'fulfilled') setAuditLogs(auditRes.value);
      if (profileRes.status === 'fulfilled') setCompanyProfile(profileRes.value);

      const failedCount = results.filter((r) => r.status === 'rejected').length;
      if (failedCount > 0) {
        showNotification(
          'error',
          `Loaded admin data with ${failedCount} section warning(s). Check your Supabase permissions or network connection.`
        );
      }
    } catch (err) {
      console.error('Data load error:', err);
      showNotification('error', err instanceof Error ? err.message : 'Failed to load dashboard data.');
    }
  };

  const handleLogout = async () => {
    await adminAuth.signOut();
    navigate('/admin/login');
  };

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // --- PROJECT ACTIONS ---
  const handleStartCreateProject = () => {
    setEditingProject({
      title: '',
      category: 'Mining Services',
      location: '',
      client: '',
      summary: '',
      description: '',
      cover_url: 'https://images.unsplash.com/photo-1517089596392-fb9a9033e05b?auto=format&fit=crop&w=1600&q=85',
      media: [],
      status: 'published',
      featured: false,
      order_num: projects.length + 1,
    });
    setScopeInput('');
    setEquipmentInput('');
  };

  const handleEditProject = (p: Project) => {
    setEditingProject(p);
    setScopeInput(p.scope?.join('\n') || '');
    setEquipmentInput(p.equipment?.join('\n') || '');
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject?.title) return;
    setActionLoading(true);
    try {
      const scopeArray = scopeInput.split('\n').map((s) => s.trim()).filter(Boolean);
      const eqArray = equipmentInput.split('\n').map((s) => s.trim()).filter(Boolean);

      const saved = await saveProject({
        ...editingProject,
        scope: scopeArray,
        equipment: eqArray,
      });

      setProjects((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
      });

      setEditingProject(null);
      showNotification('success', `Project "${saved.title}" saved successfully.`);
      const logs = await fetchAuditLogs();
      setAuditLogs(logs);
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteProject = async (id: string, title: string) => {
    if (!window.confirm(`Permanently remove project "${title}"?`)) return;
    setActionLoading(true);
    try {
      await deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      showNotification('success', `Project "${title}" deleted.`);
      const logs = await fetchAuditLogs();
      setAuditLogs(logs);
    } catch (err) {
      showNotification('error', 'Failed to delete project.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleTogglePublishProject = async (p: Project) => {
    setActionLoading(true);
    try {
      const updatedStatus = p.status === 'published' ? 'draft' : 'published';
      const updated = await saveProject({ ...p, status: updatedStatus });
      setProjects((prev) => prev.map((item) => (item.id === p.id ? updated : item)));
      showNotification('success', `Project status set to ${updatedStatus}.`);
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to update project status.');
    } finally {
      setActionLoading(false);
    }
  };

  // --- FILE UPLOADER HANDLER ---
  const handleFileUpload = async (file: File, target: 'projectCover' | 'projectMedia' | 'gallery' | 'news') => {
    setUploadingFile(true);
    try {
      const isProjectTarget = target === 'projectCover' || target === 'projectMedia';
      const uploaded = await uploadMediaAsset(file, {
        shouldOptimize: true,
        bucket: isProjectTarget ? STORAGE_BUCKETS.PROJECTS : STORAGE_BUCKETS.SITE,
        folder: isProjectTarget
          ? `projects/${editingProject?.id || 'covers'}`
          : target === 'gallery'
          ? 'gallery'
          : 'news',
      });

      if (target === 'projectCover' && editingProject) {
        setEditingProject({
          ...editingProject,
          cover_url: uploaded.url,
          cover_storage_path: uploaded.storagePath,
        });
      } else if (target === 'projectMedia' && editingProject) {
        setEditingProject({ ...editingProject, media: [...(editingProject.media || []), uploaded.url] });
      } else if (target === 'gallery' && editingGallery) {
        setEditingGallery({
          ...editingGallery,
          image_url: uploaded.url,
          storage_bucket: uploaded.storageBucket,
          storage_path: uploaded.storagePath,
          media_type: isVideoFile(file) ? 'video' : 'image',
        });
      } else if (target === 'news' && editingNews) {
        setEditingNews({ ...editingNews, cover_url: uploaded.url });
      }
      showNotification('success', 'File uploaded and processed successfully.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  // --- GALLERY ACTIONS ---
  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGallery?.title || !editingGallery?.image_url) return;
    setActionLoading(true);
    try {
      const saved = await saveGalleryItem(editingGallery);
      setGallery((prev) => {
        const exists = prev.some((g) => g.id === saved.id);
        return exists ? prev.map((g) => (g.id === saved.id ? saved : g)) : [saved, ...prev];
      });
      setEditingGallery(null);
      showNotification('success', 'Gallery item saved.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to save gallery item.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    if (!window.confirm('Delete this gallery media item?')) return;
    setActionLoading(true);
    try {
      await deleteGalleryItem(id);
      setGallery((prev) => prev.filter((g) => g.id !== id));
      showNotification('success', 'Gallery item removed.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete gallery item.');
    } finally {
      setActionLoading(false);
    }
  };

  // --- SERVICES ACTIONS ---
  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService?.title) return;
    setActionLoading(true);
    try {
      const saved = await saveService(editingService);
      setServices((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [...prev, saved];
      });
      setEditingService(null);
      showNotification('success', 'Service updated successfully.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to save service.');
    } finally {
      setActionLoading(false);
    }
  };

  // --- NEWS ACTIONS ---
  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNews?.title || !editingNews?.content) return;
    setActionLoading(true);
    try {
      const saved = await saveNewsItem(editingNews);
      setNews((prev) => {
        const exists = prev.some((n) => n.id === saved.id);
        return exists ? prev.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...prev];
      });
      setEditingNews(null);
      showNotification('success', 'News announcement saved.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to save news.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    if (!window.confirm('Delete this news publication?')) return;
    setActionLoading(true);
    try {
      await deleteNewsItem(id);
      setNews((prev) => prev.filter((n) => n.id !== id));
      showNotification('success', 'News item removed.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete news item.');
    } finally {
      setActionLoading(false);
    }
  };

  // --- ENQUIRY ACTIONS ---
  const handleStatusChange = async (id: string, status: Enquiry['status']) => {
    try {
      await updateEnquiryStatus(id, status);
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      showNotification('success', `Enquiry marked as ${status}.`);
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to update enquiry status.');
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    if (!window.confirm('Delete this client enquiry record?')) return;
    try {
      await deleteEnquiry(id);
      setEnquiries((prev) => prev.filter((e) => e.id !== id));
      if (viewingEnquiry?.id === id) setViewingEnquiry(null);
      showNotification('success', 'Enquiry deleted.');
    } catch (err) {
      showNotification('error', err instanceof Error ? err.message : 'Failed to delete enquiry.');
    }
  };

  if (sessionLoading) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center text-[#626B75]">
        <div className="space-y-4 text-center">
          <div className="w-8 h-8 border-2 border-[#FF6B18] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs uppercase tracking-widest">Verifying Secure Admin Authorization…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171717] flex flex-col">
      {/* Top Admin Bar */}
      <header className="h-16 bg-white border-b border-[#E5E7EB] px-6 flex items-center justify-between z-30 shadow-card">
        <div className="flex items-center gap-6">
          <BrandLogo isAdmin={true} />

          {/* Database Connection Pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-[#F5F6F8] border border-[#E5E7EB] text-[11px]">
            <Database className={`w-3.5 h-3.5 ${isLiveSupabase ? 'text-emerald-600' : 'text-[#FF6B18]'}`} />
            <span className="text-[#626B75]">
              {isLiveSupabase ? 'Supabase Database Connected' : 'Local Persistence Store'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#626B75] hover:text-[#FF6B18] transition-colors"
          >
            <span>Live Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <span className="hidden md:inline-block text-xs text-[#626B75] border-l border-[#E5E7EB] pl-4">
            Signed in as: <span className="text-[#171717] font-semibold">{adminEmail}</span>
          </span>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Admin Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Sidebar Nav */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-[#E5E7EB] p-4 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
          {[
            { id: 'projects', label: 'Projects', icon: Briefcase, count: projects.length },
            { id: 'gallery', label: 'Field Gallery', icon: Image, count: gallery.length },
            { id: 'services', label: 'Services', icon: Wrench, count: services.length },
            { id: 'news', label: 'News & Updates', icon: Newspaper, count: news.length },
            { id: 'company', label: 'Company & Leadership', icon: Building, count: companyProfile.directors.length },
            { id: 'enquiries', label: 'Client Inquiries', icon: Inbox, count: enquiries.filter((e) => e.status === 'new').length },
            { id: 'sync', label: 'Database & Sync', icon: Database },
            { id: 'activity', label: 'Audit Trail', icon: Activity, count: auditLogs.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setEditingProject(null);
                  setEditingService(null);
                  setEditingGallery(null);
                  setEditingNews(null);
                }}
                className={`flex items-center justify-between px-3.5 py-3 text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FF6B18] text-white shadow-glow-orange'
                    : 'text-[#626B75] hover:bg-[#F5F6F8] hover:text-[#171717]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </div>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-none font-mono ${
                      isActive ? 'bg-black/20 text-white' : 'bg-[#F5F6F8] text-[#626B75] border border-[#E5E7EB]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Content Body */}
        <main className="flex-1 p-6 sm:p-10 overflow-y-auto bg-[#F5F6F8]">
          {/* Notification Toast */}
          {feedback && (
            <div
              className={`p-4 mb-6 flex items-start gap-3 border transition-all ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
              )}
              <span className="text-xs font-medium">{feedback.message}</span>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: PROJECTS */}
          {/* ============================================================== */}
          {activeTab === 'projects' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
                    Projects Management
                  </h2>
                  <p className="text-xs text-[#626B75]">
                    Published projects automatically synchronize to the public website showcase.
                  </p>
                </div>
                {!editingProject && (
                  <button
                    onClick={handleStartCreateProject}
                    className="btn-primary text-xs tracking-wider"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    New Project Profile
                  </button>
                )}
              </div>

              {/* PROJECT EDITOR FORM */}
              {editingProject ? (
                <div className="p-8 bg-white border border-[#E5E7EB] shadow-card space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
                    <h3 className="text-lg font-bold text-[#171717]">
                      {editingProject.id ? 'Edit Project Profile' : 'Create New Project Profile'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      className="text-xs text-[#626B75] hover:text-[#171717]"
                    >
                      Cancel & Return
                    </button>
                  </div>

                  <form onSubmit={handleSaveProject} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                          Project Title *
                        </label>
                        <input
                          type="text"
                          required
                          value={editingProject.title || ''}
                          onChange={(e) => setEditingProject({ ...editingProject, title: e.target.value })}
                          placeholder="e.g. Surface Mining & Overburden Removal"
                          className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                          Category Sector
                        </label>
                        <select
                          value={editingProject.category || 'Mining Services'}
                          onChange={(e) => setEditingProject({ ...editingProject, category: e.target.value })}
                          className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        >
                          <option value="Mining Services">Mining Services</option>
                          <option value="Earthwork & Excavation">Earthwork & Excavation</option>
                          <option value="Material Handling">Material Handling</option>
                          <option value="Road Construction">Road Construction</option>
                          <option value="Infrastructure Development">Infrastructure Development</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                          Location
                        </label>
                        <input
                          type="text"
                          value={editingProject.location || ''}
                          onChange={(e) => setEditingProject({ ...editingProject, location: e.target.value })}
                          placeholder="e.g. Central Mining Belt"
                          className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                          Client / Sector Classification
                        </label>
                        <input
                          type="text"
                          value={editingProject.client || ''}
                          onChange={(e) => setEditingProject({ ...editingProject, client: e.target.value })}
                          placeholder="e.g. Industrial Mineral Consortium"
                          className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                        Short Summary
                      </label>
                      <input
                        type="text"
                        value={editingProject.summary || ''}
                        onChange={(e) => setEditingProject({ ...editingProject, summary: e.target.value })}
                        placeholder="Brief 1-sentence synopsis for project card preview..."
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                        Detailed Execution Narrative *
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={editingProject.description || ''}
                        onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })}
                        placeholder="Thorough description of operations, pit conditions, compaction standards..."
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>

                    {/* Scope & Equipment inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                          Scope Items (One per line)
                        </label>
                        <textarea
                          rows={4}
                          value={scopeInput}
                          onChange={(e) => setScopeInput(e.target.value)}
                          placeholder="Topsoil preservation&#10;Overburden mass excavation&#10;Bench slope stabilization"
                          className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                          Heavy Plant & Equipment Deployed (One per line)
                        </label>
                        <textarea
                          rows={4}
                          value={equipmentInput}
                          onChange={(e) => setEquipmentInput(e.target.value)}
                          placeholder="30T - 48T Heavy Excavators&#10;Multi-axle Tipper Dumpers&#10;Vibratory Soil Compactors"
                          className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                      </div>
                    </div>

                    {/* Cover Image & Upload */}
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                        Cover Photo
                      </label>
                      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                        <input
                          type="text"
                          value={editingProject.cover_url || ''}
                          onChange={(e) => setEditingProject({ ...editingProject, cover_url: e.target.value })}
                          placeholder="Image URL or upload below"
                          className="flex-1 bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                        <label className="cursor-pointer btn-secondary text-xs py-2.5 px-4 whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5 mr-1" />
                          <span>Upload File</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                handleFileUpload(e.target.files[0], 'projectCover');
                              }
                            }}
                          />
                        </label>
                      </div>

                      {editingProject.cover_url && (
                        <div className="w-48 aspect-video bg-[#F5F6F8] border border-[#E5E7EB] overflow-hidden mt-2 flex items-center justify-center p-1">
                          <img src={editingProject.cover_url} alt="" className="w-full h-full object-contain" />
                        </div>
                      )}
                    </div>

                    {/* Dedicated Project Photos & Videos Section */}
                    <div className="p-4 bg-[#F5F6F8] border border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#171717] uppercase tracking-wider flex items-center gap-2">
                          <span>Project Photos &amp; Videos</span>
                          <span className="px-2 py-0.5 bg-[#FF6B18]/15 text-[#FF6B18] text-[10px] font-mono">
                            {(() => {
                              const counts = getProjectMediaCounts({
                                photos: editingProject.photos,
                                media: editingProject.media,
                              });
                              return editingProject.photos
                                ? formatMediaCountLabel(counts.photoCount, counts.videoCount)
                                : '0 Photos';
                            })()}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#626B75] mt-0.5">
                          Multi-select unlimited photos and site videos across Before Work, Site Inspection, Work in Progress, Treatment Process, and After Work.
                        </p>
                      </div>

                      {editingProject.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            const fullProj = projects.find((p) => p.id === editingProject.id) || (editingProject as Project);
                            setManagingPhotosProject(fullProj);
                          }}
                          className="btn-secondary text-xs py-2 px-3.5 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Image className="w-3.5 h-3.5 text-[#FF6B18]" />
                          <span>Manage Photos &amp; Videos</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#626B75] italic">
                          Save project profile first to upload multiple photos or videos
                        </span>
                      )}
                    </div>

                    {/* Status & Featured */}
                    <div className="flex items-center gap-8 pt-2">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#171717]">
                        <input
                          type="checkbox"
                          checked={editingProject.status === 'published'}
                          onChange={(e) =>
                            setEditingProject({
                              ...editingProject,
                              status: e.target.checked ? 'published' : 'draft',
                            })
                          }
                          className="accent-[#FF6B18] w-4 h-4"
                        />
                        <span>Publish to Public Website</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#171717]">
                        <input
                          type="checkbox"
                          checked={editingProject.featured || false}
                          onChange={(e) => setEditingProject({ ...editingProject, featured: e.target.checked })}
                          className="accent-[#FF6B18] w-4 h-4"
                        />
                        <span>Feature on Homepage</span>
                      </label>
                    </div>

                    <div className="flex items-center gap-4 pt-4 border-t border-[#E5E7EB]">
                      <button
                        type="submit"
                        disabled={actionLoading}
                        className="btn-primary text-xs"
                      >
                        {actionLoading ? 'Saving Project…' : 'Save Project Profile'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProject(null)}
                        className="btn-secondary text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                /* PROJECTS LIST TABLE */
                <div className="bg-white border border-[#E5E7EB] shadow-card overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F5F6F8] border-b border-[#E5E7EB] text-[10px] uppercase tracking-wider text-[#626B75]">
                      <tr>
                        <th className="p-4">Cover</th>
                        <th className="p-4">Project Title</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Location</th>
                        <th className="p-4">Media</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {projects.map((project) => (
                        <tr key={project.id} className="hover:bg-[#F5F6F8]/70 transition-colors">
                          <td className="p-4">
                            <img
                              src={project.cover_url}
                              alt=""
                              className="w-20 aspect-[4/3] object-contain bg-[#F5F6F8] border border-[#E5E7EB]"
                            />
                          </td>
                          <td className="p-4 font-bold text-[#171717]">
                            {project.title}
                            {project.featured && (
                              <span className="ml-2 text-[9px] bg-[#FF6B18]/15 text-[#FF6B18] px-1.5 py-0.5 uppercase tracking-wider font-bold">
                                Featured
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-[#626B75]">{project.category}</td>
                          <td className="p-4 text-[#626B75]">{project.location || '—'}</td>
                          <td className="p-4">
                            <button
                              type="button"
                              onClick={() => setManagingPhotosProject(project)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-[#F5F6F8] border border-[#E5E7EB] hover:border-[#FF6B18] text-[#171717] hover:text-[#FF6B18] transition-colors whitespace-nowrap"
                              title="Upload or manage project photos and videos"
                            >
                              <Image className="w-3.5 h-3.5 text-[#FF6B18]" />
                              <span>
                                {(() => {
                                  const counts = getProjectMediaCounts(project);
                                  return project.photos
                                    ? formatMediaCountLabel(counts.photoCount, counts.videoCount)
                                    : '0 Photos';
                                })()}
                              </span>
                            </button>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => handleTogglePublishProject(project)}
                              className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider border ${
                                project.status === 'published'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {project.status === 'published' ? 'Published' : 'Draft'}
                            </button>
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => setManagingPhotosProject(project)}
                              className="p-1.5 text-[#626B75] hover:text-[#FF6B18] transition-colors"
                              title="Manage Photographs"
                            >
                              <Image className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEditProject(project)}
                              className="p-1.5 text-[#626B75] hover:text-[#FF6B18] transition-colors"
                              title="Edit Project"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProject(project.id, project.title)}
                              className="p-1.5 text-[#626B75] hover:text-red-600 transition-colors"
                              title="Delete Project"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: GALLERY */}
          {/* ============================================================== */}
          {activeTab === 'gallery' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
                    Field Gallery Management
                  </h2>
                  <p className="text-xs text-[#626B75]">
                    Upload and categorize heavy equipment photography and site operations.
                  </p>
                </div>
                {!editingGallery && (
                  <button
                    onClick={() =>
                      setEditingGallery({
                        title: '',
                        category: 'Mining Operations',
                        image_url: '',
                        caption: '',
                        is_featured: false,
                        order_num: gallery.length + 1,
                      })
                    }
                    className="btn-primary text-xs tracking-wider"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Media Item
                  </button>
                )}
              </div>

              {/* GALLERY ITEM EDITOR */}
              {editingGallery ? (
                <div className="p-8 bg-white border border-[#E5E7EB] shadow-card space-y-6 max-w-2xl">
                  <h3 className="text-lg font-bold text-[#171717]">
                    {editingGallery.id ? 'Edit Media Item' : 'Upload New Gallery Media'}
                  </h3>
                  <form onSubmit={handleSaveGallery} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Title *</label>
                      <input
                        type="text"
                        required
                        value={editingGallery.title || ''}
                        onChange={(e) => setEditingGallery({ ...editingGallery, title: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Category</label>
                      <select
                        value={editingGallery.category || 'Mining Operations'}
                        onChange={(e) => setEditingGallery({ ...editingGallery, category: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      >
                        <option value="Mining Operations">Mining Operations</option>
                        <option value="Material Handling">Material Handling</option>
                        <option value="Earthwork & Excavation">Earthwork & Excavation</option>
                        <option value="Road Construction">Road Construction</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">
                        Photo / Video File or URL (JPG, PNG, MP4, YouTube, Vimeo) *
                      </label>
                      <div className="flex gap-3">
                        <input
                          type="text"
                          required
                          value={editingGallery.image_url || ''}
                          onChange={(e) =>
                            setEditingGallery({
                              ...editingGallery,
                              image_url: e.target.value,
                              media_type: isVideoMedia(e.target.value) ? 'video' : 'image',
                            })
                          }
                          placeholder="Paste image/video URL (MP4, YouTube, Vimeo) or upload"
                          className="flex-1 bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                        />
                        <label className="cursor-pointer btn-secondary text-xs py-2 px-3 whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5 mr-1" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*,video/*,.mp4,.webm,.mov,.m4v"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) handleFileUpload(e.target.files[0], 'gallery');
                            }}
                          />
                        </label>
                      </div>
                      {editingGallery.image_url && (
                        <div className="w-40 h-28 border border-[#E5E7EB] overflow-hidden bg-[#F5F6F8] flex items-center justify-center p-1">
                          <MediaRenderer
                            src={editingGallery.image_url}
                            alt={editingGallery.title || ''}
                            mediaType={editingGallery.media_type}
                            mode="thumbnail"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Caption</label>
                      <input
                        type="text"
                        value={editingGallery.caption || ''}
                        onChange={(e) => setEditingGallery({ ...editingGallery, caption: e.target.value })}
                        placeholder="Brief description of field activity..."
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>

                    <div className="flex gap-4 pt-4 border-t border-[#E5E7EB]">
                      <button type="submit" disabled={actionLoading || uploadingFile} className="btn-primary text-xs disabled:opacity-50">
                        {actionLoading ? 'Saving…' : 'Save to Gallery'}
                      </button>
                      <button type="button" onClick={() => setEditingGallery(null)} className="btn-secondary text-xs">Cancel</button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                  {gallery.map((item) => (
                    <div key={item.id} className="bg-white border border-[#E5E7EB] shadow-card overflow-hidden flex flex-col justify-between">
                      <div className="relative h-48 bg-[#F5F6F8] border-b border-[#E5E7EB] flex items-center justify-center p-1">
                        <MediaRenderer
                          src={item.image_url}
                          alt={item.title}
                          mediaType={item.media_type}
                          mode="thumbnail"
                          className="w-full h-full object-contain"
                        />
                        <div className="absolute top-2 left-2 flex items-center gap-1">
                          <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 bg-white/95 border border-[#E5E7EB] text-[#FF6B18]">
                            {item.category}
                          </span>
                          {isVideoMedia(item.image_url, item.media_type) && (
                            <span className="text-[9px] uppercase font-black tracking-wider px-1.5 py-0.5 bg-[#FF6B18] text-white">
                              VIDEO
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="p-4 flex items-center justify-between">
                        <div>
                          <h4 className="text-xs font-bold text-[#171717]">{item.title}</h4>
                          {item.caption && <p className="text-[10px] text-[#626B75] line-clamp-1">{item.caption}</p>}
                        </div>
                        <button
                          onClick={() => handleDeleteGallery(item.id)}
                          className="p-1.5 text-[#626B75] hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: SERVICES */}
          {/* ============================================================== */}
          {activeTab === 'services' && (
            <div className="space-y-8">
              <div className="pb-6 border-b border-[#E5E7EB]">
                <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Services Disciplines</h2>
                <p className="text-xs text-[#626B75]">Core sectors offered to mining and infrastructure clients.</p>
              </div>

              {editingService ? (
                <div className="p-8 bg-white border border-[#E5E7EB] shadow-card space-y-6 max-w-2xl">
                  <h3 className="text-lg font-bold text-[#171717]">Edit Service Sector</h3>
                  <form onSubmit={handleSaveService} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Title</label>
                      <input
                        type="text"
                        required
                        value={editingService.title || ''}
                        onChange={(e) => setEditingService({ ...editingService, title: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Short Description</label>
                      <textarea
                        rows={3}
                        required
                        value={editingService.description || ''}
                        onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Detailed Technical Scope</label>
                      <textarea
                        rows={4}
                        value={editingService.details || ''}
                        onChange={(e) => setEditingService({ ...editingService, details: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="flex gap-4 pt-4 border-t border-[#E5E7EB]">
                      <button type="submit" disabled={actionLoading} className="btn-primary text-xs disabled:opacity-50">
                        {actionLoading ? 'Saving…' : 'Save Service'}
                      </button>
                      <button type="button" onClick={() => setEditingService(null)} className="btn-secondary text-xs">Cancel</button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {services.map((service) => (
                    <div key={service.id} className="p-6 bg-white border border-[#E5E7EB] shadow-card flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xl font-bold text-[#FF6B18] font-mono">{service.order_num}</span>
                          <button
                            onClick={() => setEditingService(service)}
                            className="p-1.5 text-[#626B75] hover:text-[#FF6B18]"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                        <h4 className="text-base font-bold text-[#171717]">{service.title}</h4>
                        <p className="text-xs text-[#626B75] leading-relaxed">{service.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: NEWS */}
          {/* ============================================================== */}
          {activeTab === 'news' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#171717]">News & Releases</h2>
                  <p className="text-xs text-[#626B75]">Publish corporate updates, fleet expansion stories, and safety protocols.</p>
                </div>
                {!editingNews && (
                  <button
                    onClick={() =>
                      setEditingNews({
                        title: '',
                        excerpt: '',
                        content: '',
                        category: 'Operational Update',
                        is_published: true,
                        cover_url: 'https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85',
                      })
                    }
                    className="btn-primary text-xs tracking-wider"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Compose Article
                  </button>
                )}
              </div>

              {editingNews ? (
                <div className="p-8 bg-white border border-[#E5E7EB] shadow-card space-y-6 max-w-2xl">
                  <h3 className="text-lg font-bold text-[#171717]">{editingNews.id ? 'Edit Article' : 'Draft New Article'}</h3>
                  <form onSubmit={handleSaveNews} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Article Title *</label>
                      <input
                        type="text"
                        required
                        value={editingNews.title || ''}
                        onChange={(e) => setEditingNews({ ...editingNews, title: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Category Tag</label>
                      <input
                        type="text"
                        value={editingNews.category || ''}
                        onChange={(e) => setEditingNews({ ...editingNews, category: e.target.value })}
                        placeholder="Fleet Expansion, Safety, etc."
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Excerpt Summary</label>
                      <textarea
                        rows={2}
                        value={editingNews.excerpt || ''}
                        onChange={(e) => setEditingNews({ ...editingNews, excerpt: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase text-[#626B75]">Full Article Content *</label>
                      <textarea
                        rows={6}
                        required
                        value={editingNews.content || ''}
                        onChange={(e) => setEditingNews({ ...editingNews, content: e.target.value })}
                        className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-4 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white"
                      />
                    </div>
                    <div className="flex gap-4 pt-4 border-t border-[#E5E7EB]">
                      <button type="submit" disabled={actionLoading} className="btn-primary text-xs disabled:opacity-50">
                        {actionLoading ? 'Publishing…' : 'Publish Article'}
                      </button>
                      <button type="button" onClick={() => setEditingNews(null)} className="btn-secondary text-xs">Cancel</button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="space-y-4">
                  {news.map((item) => (
                    <div key={item.id} className="p-6 bg-white border border-[#E5E7EB] shadow-card flex items-center justify-between">
                      <div className="space-y-1 max-w-2xl">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B18]">{item.category}</span>
                        <h4 className="text-base font-bold text-[#171717]">{item.title}</h4>
                        <p className="text-xs text-[#626B75] line-clamp-1">{item.excerpt}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setEditingNews(item)} className="p-2 text-[#626B75] hover:text-[#FF6B18]">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDeleteNews(item.id)} className="p-2 text-[#626B75] hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 5: CLIENT ENQUIRIES (PRIVATE TO ADMIN ONLY) */}
          {/* ============================================================== */}
          {activeTab === 'enquiries' && (
            <div className="space-y-8">
              <div className="pb-6 border-b border-[#E5E7EB]">
                <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Client Enquiries & Quote Requests</h2>
                <p className="text-xs text-[#626B75]">
                  Private tender requests and client specifications submitted via the website contact form.
                </p>
              </div>

              {enquiries.length === 0 ? (
                <div className="p-16 text-center bg-white border border-[#E5E7EB] shadow-card">
                  <Inbox className="w-8 h-8 text-[#9CA3AF] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#171717]">No enquiries received yet.</p>
                </div>
              ) : (
                <div className="bg-white border border-[#E5E7EB] shadow-card overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F5F6F8] border-b border-[#E5E7EB] text-[10px] uppercase tracking-wider text-[#626B75]">
                      <tr>
                        <th className="p-4">Date</th>
                        <th className="p-4">Client Name</th>
                        <th className="p-4">Contact</th>
                        <th className="p-4">Service</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {enquiries.map((enq) => (
                        <tr key={enq.id} className="hover:bg-[#F5F6F8]/70 transition-colors">
                          <td className="p-4 text-[#626B75] whitespace-nowrap">
                            {new Date(enq.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-4 font-bold text-[#171717]">
                            {enq.name}
                            {enq.company && <span className="block text-[11px] font-normal text-[#626B75]">{enq.company}</span>}
                          </td>
                          <td className="p-4 text-[#626B75]">
                            <div>{enq.email}</div>
                            {enq.phone && <div className="text-[#626B75]">{enq.phone}</div>}
                          </td>
                          <td className="p-4 text-[#FF6B18] font-semibold">{enq.service}</td>
                          <td className="p-4">
                            <select
                              value={enq.status}
                              onChange={(e) => handleStatusChange(enq.id, e.target.value as any)}
                              className="bg-[#F5F6F8] border border-[#E5E7EB] text-[10px] uppercase font-bold tracking-wider px-2 py-1 text-[#171717] focus:outline-none focus:border-[#FF6B18]"
                            >
                              <option value="new">New</option>
                              <option value="in_review">In Review</option>
                              <option value="responded">Responded</option>
                              <option value="archived">Archived</option>
                            </select>
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => setViewingEnquiry(enq)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#F5F6F8] border border-[#E5E7EB] text-[#171717] hover:border-[#FF6B18] hover:text-[#FF6B18]"
                            >
                              View Scope
                            </button>
                            <button
                              onClick={() => handleDeleteEnquiry(enq.id)}
                              className="p-1.5 text-[#626B75] hover:text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* View Scope Modal */}
              {viewingEnquiry && (
                <div
                  className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
                  onClick={() => setViewingEnquiry(null)}
                >
                  <div
                    className="bg-white border border-[#E5E7EB] shadow-2xl p-8 max-w-xl w-full space-y-5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                      <h3 className="text-lg font-bold text-[#171717]">Client Enquiry Specifications</h3>
                      <button onClick={() => setViewingEnquiry(null)} className="text-[#626B75] hover:text-[#171717]">
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-4 p-4 bg-[#F5F6F8] border border-[#E5E7EB]">
                        <div>
                          <span className="text-[10px] uppercase text-[#626B75] block">Client Name</span>
                          <span className="font-bold text-[#171717]">{viewingEnquiry.name}</span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase text-[#626B75] block">Company</span>
                          <span className="font-bold text-[#171717]">{viewingEnquiry.company || '—'}</span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase text-[#626B75] block">Email</span>
                          <a href={`mailto:${viewingEnquiry.email}`} className="text-[#FF6B18] underline">
                            {viewingEnquiry.email}
                          </a>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase text-[#626B75] block">Phone / WhatsApp</span>
                          <span className="text-[#171717]">{viewingEnquiry.phone || '—'}</span>
                        </div>
                      </div>

                      <div className="p-4 bg-[#F5F6F8] border border-[#E5E7EB] space-y-2">
                        <span className="text-[10px] uppercase text-[#FF6B18] font-bold block">
                          Submitted Project Scope & Requirements:
                        </span>
                        <p className="text-[#171717] leading-relaxed whitespace-pre-wrap">
                          {viewingEnquiry.message}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 flex justify-between items-center">
                      <a
                        href={`mailto:${viewingEnquiry.email}?subject=RE:%20Trimurti%20Project%20Scope%20Discussion`}
                        className="btn-primary text-xs py-2 px-4"
                      >
                        Reply via Email
                      </a>
                      <button
                        onClick={() => setViewingEnquiry(null)}
                        className="btn-secondary text-xs py-2 px-4"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 6: AUDIT TRAIL */}
          {/* ============================================================== */}
          {activeTab === 'activity' && (
            <div className="space-y-8">
              <div className="pb-6 border-b border-[#E5E7EB]">
                <h2 className="text-2xl font-bold tracking-tight text-[#171717]">Administrative Activity & Audit Log</h2>
                <p className="text-xs text-[#626B75]">
                  Immutable ledger of changes, creations and deletions performed on the system.
                </p>
              </div>

              <div className="bg-white border border-[#E5E7EB] shadow-card divide-y divide-[#E5E7EB]">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-4 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-0.5 bg-[#F5F6F8] border border-[#E5E7EB] text-[10px] font-mono text-[#FF6B18]">
                        {log.action}
                      </span>
                      <span className="font-semibold text-[#171717]">{log.entity}</span>
                      {log.entity_id && <span className="text-[#626B75]">({log.entity_id})</span>}
                    </div>
                    <span className="text-[#626B75] text-[11px]">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 7: COMPANY PROFILE & LEADERSHIP */}
          {/* ============================================================== */}
          {activeTab === 'company' && (
            <CompanyProfileEditor
              profile={companyProfile}
              onSaved={async (updatedProfile) => {
                setCompanyProfile(updatedProfile);
                const logs = await fetchAuditLogs();
                setAuditLogs(logs);
              }}
              onNotify={showNotification}
            />
          )}

          {/* ============================================================== */}
          {/* TAB 8: DATABASE & SAFE MIGRATION */}
          {/* ============================================================== */}
          {activeTab === 'sync' && (
            <SupabaseMigrationPanel
              onMigrationCompleted={loadAllData}
              onNotify={showNotification}
            />
          )}
        </main>
      </div>

      {/* Project Photos Management Modal */}
      {managingPhotosProject && (
        <ProjectPhotosManager
          project={managingPhotosProject}
          onProjectUpdated={(updatedProject) => {
            setProjects((prev) => prev.map((p) => (p.id === updatedProject.id ? updatedProject : p)));
            setManagingPhotosProject(updatedProject);
            if (editingProject && editingProject.id === updatedProject.id) {
              setEditingProject(updatedProject);
            }
          }}
          onClose={() => setManagingPhotosProject(null)}
        />
      )}
    </div>
  );
};

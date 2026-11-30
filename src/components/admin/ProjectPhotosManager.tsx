import React, { useState, useRef } from 'react';
import { Project, ProjectPhoto, ProjectPhotoCategory } from '../../types';
import {
  addProjectPhotos,
  updateProjectPhoto,
  deleteProjectPhoto,
  replaceProjectPhoto,
  reorderProjectPhotos,
  uploadSingleProjectPhoto,
  createProjectVideoItem,
  uploadMediaAsset,
  STORAGE_BUCKETS,
} from '../../lib/supabase';
import {
  isImageFile,
  isVideoFile,
  isVideoMedia,
  detectMediaKind,
  formatMediaCountLabel,
} from '../../lib/mediaUtils';
import { MediaRenderer } from '../ui/MediaRenderer';
import {
  Upload,
  X,
  Trash2,
  Edit2,
  Check,
  MoveUp,
  MoveDown,
  RefreshCw,
  Image as ImageIcon,
  Film,
  Link2,
  Tag,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
  AlertCircle,
  CheckCircle2,
  GripVertical,
} from 'lucide-react';

interface ProjectPhotosManagerProps {
  project: Project;
  onProjectUpdated: (updatedProject: Project) => void;
  onClose: () => void;
}

const CATEGORIES: ProjectPhotoCategory[] = [
  'Before Work',
  'Site Inspection',
  'Work in Progress',
  'Treatment Process',
  'After Work',
];

interface UploadItemProgress {
  id: string;
  name: string;
  percent: number;
  status: 'optimizing' | 'uploading' | 'completed' | 'error';
  error?: string;
}

export const ProjectPhotosManager: React.FC<ProjectPhotosManagerProps> = ({
  project,
  onProjectUpdated,
  onClose,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [targetUploadCategory, setTargetUploadCategory] = useState<ProjectPhotoCategory>('Work in Progress');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadItemProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState<ProjectPhotoCategory>('Work in Progress');
  const [previewPhotoIndex, setPreviewPhotoIndex] = useState<number | null>(null);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedPhotoId, setDraggedPhotoId] = useState<string | null>(null);
  const [dragOverPhotoId, setDragOverPhotoId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showVideoUrlForm, setShowVideoUrlForm] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoCaptionInput, setVideoCaptionInput] = useState('');
  const [videoDescInput, setVideoDescInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const photos = project.photos || [];
  const videoCount = photos.filter((p) => isVideoMedia(p.url, p.mediaType)).length;
  const imageCount = photos.length - videoCount;

  // Filtered media items
  const filteredPhotos = photos
    .filter((p) => {
      const matchCat =
        selectedCategory === 'All' ||
        (selectedCategory === 'Videos' ? isVideoMedia(p.url, p.mediaType) : p.category === selectedCategory);
      const matchSearch =
        !searchQuery ||
        (p.caption && p.caption.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchSearch;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  // Category count helper
  const getCategoryCount = (cat: string) => {
    if (cat === 'All') return photos.length;
    if (cat === 'Videos') return videoCount;
    return photos.filter((p) => p.category === cat).length;
  };

  // --- MULTI-MEDIA UPLOAD HANDLER (Concurrent Batch Queue for 10, 50, 100+ Photos & Videos) ---
  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileList = Array.from(files).filter((f) => isImageFile(f) || isVideoFile(f));
    if (fileList.length === 0) {
      setUploadError('Please select valid image (JPG, PNG, WEBP) or video (MP4, WEBM, MOV) files.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    const initialQueue: UploadItemProgress[] = fileList.map((f, i) => ({
      id: `${Date.now()}-${i}`,
      name: f.name,
      percent: 0,
      status: 'optimizing',
    }));
    setUploadQueue(initialQueue);

    const uploadedResults: Array<ProjectPhoto | null> = new Array(fileList.length).fill(null);
    const CONCURRENCY = 4;
    let nextIndex = 0;

    const worker = async () => {
      while (nextIndex < fileList.length) {
        const currentIdx = nextIndex++;
        const file = fileList[currentIdx];
        const itemProgressId = initialQueue[currentIdx].id;

        try {
          setUploadQueue((prev) =>
            prev.map((item) =>
              item.id === itemProgressId ? { ...item, status: 'uploading', percent: 15 } : item
            )
          );

          const photo = await uploadSingleProjectPhoto(
            file,
            targetUploadCategory,
            '',
            '',
            (percent) => {
              setUploadQueue((prev) =>
                prev.map((item) =>
                  item.id === itemProgressId ? { ...item, percent } : item
                )
              );
            },
            project.id
          );

          uploadedResults[currentIdx] = photo;

          setUploadQueue((prev) =>
            prev.map((item) =>
              item.id === itemProgressId ? { ...item, percent: 100, status: 'completed' } : item
            )
          );
        } catch (err) {
          setUploadQueue((prev) =>
            prev.map((item) =>
              item.id === itemProgressId
                ? {
                    ...item,
                    status: 'error',
                    error: err instanceof Error ? err.message : 'Upload failed',
                  }
                : item
            )
          );
        }
      }
    };

    const poolSize = Math.min(CONCURRENCY, fileList.length);
    await Promise.all(Array.from({ length: poolSize }, () => worker()));

    const uploadedPhotos = uploadedResults.filter((p): p is ProjectPhoto => p !== null);

    if (uploadedPhotos.length > 0) {
      try {
        const updated = await addProjectPhotos(project.id, uploadedPhotos);
        if (updated) {
          onProjectUpdated(updated);
        }
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Failed to save uploaded photographs.');
      }
    }

    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => {
      setUploadQueue((prev) => prev.filter((item) => item.status === 'error'));
    }, 3500);
  };

  const handleAddVideoLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = videoUrlInput.trim();
    if (!url) return;
    setUploadError(null);
    try {
      const videoItem = createProjectVideoItem(
        url,
        targetUploadCategory,
        videoCaptionInput,
        videoDescInput,
        project.id
      );
      const updated = await addProjectPhotos(project.id, [videoItem]);
      if (updated) {
        onProjectUpdated(updated);
      }
      setVideoUrlInput('');
      setVideoCaptionInput('');
      setVideoDescInput('');
      setShowVideoUrlForm(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to add video URL.');
    }
  };

  // --- DRAG AND DROP UPLOAD HANDLERS ---
  const handleDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  // --- PHOTO EDITING HANDLERS ---
  const handleStartEdit = (p: ProjectPhoto) => {
    setEditingPhotoId(p.id);
    setEditCaption(p.caption || '');
    setEditDescription(p.description || '');
    setEditCategory(p.category || 'Work in Progress');
  };

  const handleSaveEdit = async (photoId: string) => {
    setUploadError(null);
    try {
      const updated = await updateProjectPhoto(project.id, photoId, {
        caption: editCaption,
        description: editDescription,
        category: editCategory,
      });
      if (updated) {
        onProjectUpdated(updated);
      }
      setEditingPhotoId(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to save photo details.');
    }
  };

  // --- DELETE HANDLER ---
  const handleDeletePhoto = async (photoId: string) => {
    if (!window.confirm('Delete this photograph from the project?')) return;
    setUploadError(null);
    try {
      const updated = await deleteProjectPhoto(project.id, photoId);
      if (updated) {
        onProjectUpdated(updated);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to delete project photo.');
    }
  };

  // --- REPLACE HANDLER ---
  const handleStartReplace = (photoId: string) => {
    setReplacingPhotoId(photoId);
    replaceInputRef.current?.click();
  };

  const handleFileReplacement = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !replacingPhotoId) return;

    setUploadError(null);
    try {
      const uploaded = await uploadMediaAsset(file, {
        shouldOptimize: true,
        bucket: STORAGE_BUCKETS.PROJECTS,
        folder: `projects/${project.id}`,
      });
      const updated = await replaceProjectPhoto(
        project.id,
        replacingPhotoId,
        uploaded,
        isVideoFile(file) ? 'video' : 'image'
      );
      if (updated) {
        onProjectUpdated(updated);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Media replacement failed.');
    } finally {
      setReplacingPhotoId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const commitFilteredOrder = async (reorderedFiltered: ProjectPhoto[]) => {
    setUploadError(null);
    try {
      const sortedMaster = [...photos].sort((a, b) => (a.order || 0) - (b.order || 0));
      const filteredIds = new Set(filteredPhotos.map((fp) => fp.id));
      let filteredCursor = 0;

      const mergedReordered = sortedMaster.map((item) => {
        if (filteredIds.has(item.id) && filteredCursor < reorderedFiltered.length) {
          return reorderedFiltered[filteredCursor++];
        }
        return item;
      });

      const updated = await reorderProjectPhotos(project.id, mergedReordered);
      if (updated) {
        onProjectUpdated(updated);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to reorder project photos.');
    }
  };

  // --- REORDERING HANDLERS (Drag & Drop + Move Up / Down) ---
  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= filteredPhotos.length) return;

    const reorderedFiltered = [...filteredPhotos];
    const temp = reorderedFiltered[index];
    reorderedFiltered[index] = reorderedFiltered[newIndex];
    reorderedFiltered[newIndex] = temp;

    await commitFilteredOrder(reorderedFiltered);
  };

  const handlePhotoDragStart = (e: React.DragEvent, photoId: string) => {
    setDraggedPhotoId(photoId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', photoId);
  };

  const handlePhotoDragOver = (e: React.DragEvent, targetPhotoId: string) => {
    if (!draggedPhotoId || draggedPhotoId === targetPhotoId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverPhotoId !== targetPhotoId) {
      setDragOverPhotoId(targetPhotoId);
    }
  };

  const handlePhotoDrop = async (e: React.DragEvent, targetPhotoId: string) => {
    e.preventDefault();
    const sourceId = draggedPhotoId || e.dataTransfer.getData('text/plain');
    setDraggedPhotoId(null);
    setDragOverPhotoId(null);

    if (!sourceId || sourceId === targetPhotoId) return;

    const fromIdx = filteredPhotos.findIndex((p) => p.id === sourceId);
    const toIdx = filteredPhotos.findIndex((p) => p.id === targetPhotoId);
    if (fromIdx === -1 || toIdx === -1) return;

    const reorderedFiltered = [...filteredPhotos];
    const [moved] = reorderedFiltered.splice(fromIdx, 1);
    reorderedFiltered.splice(toIdx, 0, moved);

    await commitFilteredOrder(reorderedFiltered);
  };

  const handlePhotoDragEnd = () => {
    setDraggedPhotoId(null);
    setDragOverPhotoId(null);
  };

  // --- FULLSCREEN VIEWER NAVIGATION ---
  const handlePrevPreview = () => {
    if (previewPhotoIndex === null) return;
    setPreviewPhotoIndex(previewPhotoIndex > 0 ? previewPhotoIndex - 1 : filteredPhotos.length - 1);
  };

  const handleNextPreview = () => {
    if (previewPhotoIndex === null) return;
    setPreviewPhotoIndex(previewPhotoIndex < filteredPhotos.length - 1 ? previewPhotoIndex + 1 : 0);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-[#E5E7EB] w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Header */}
        <div className="p-5 bg-[#F5F6F8] border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#FF6B18]/10 text-[#FF6B18] border border-[#FF6B18]/30">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B18]">
                  Project Photos &amp; Videos Manager
                </span>
                <span className="px-2 py-0.5 bg-white border border-[#E5E7EB] text-[10px] text-[#626B75] font-mono">
                  {formatMediaCountLabel(imageCount, videoCount)}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#171717] truncate max-w-lg">
                {project.title}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-[#626B75] hover:text-[#171717] hover:bg-white border border-transparent hover:border-[#E5E7EB] transition-colors"
            title="Close Manager"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,.mp4,.webm,.mov,.m4v"
          className="hidden"
          onChange={(e) => handleFilesSelected(e.target.files)}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*,video/*,.mp4,.webm,.mov,.m4v"
          className="hidden"
          onChange={handleFileReplacement}
        />

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* UPLOAD DROPZONE */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`p-6 sm:p-8 border-2 border-dashed transition-all text-center flex flex-col items-center justify-center gap-4 ${
              isDragging
                ? 'border-[#FF6B18] bg-[#FF6B18]/5'
                : 'border-[#D1D5DB] bg-[#F5F6F8] hover:border-[#FF6B18]/60'
            }`}
          >
            <div className="p-3 bg-white text-[#FF6B18] border border-[#E5E7EB] shadow-card">
              <Upload className="w-7 h-7" />
            </div>

            <div className="space-y-1 max-w-md">
              <h3 className="text-sm font-bold text-[#171717]">
                Drag and drop project photographs &amp; videos here
              </h3>
              <p className="text-xs text-[#626B75]">
                Select 10, 50, 100 or more photos and site videos (MP4, WEBM, MOV) at once. Images optimize automatically; or add YouTube/Vimeo/MP4 links.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <div className="flex items-center gap-2 bg-white border border-[#E5E7EB] px-3 py-1.5 text-xs">
                <span className="text-[#626B75]">Upload as:</span>
                <select
                  value={targetUploadCategory}
                  onChange={(e) => setTargetUploadCategory(e.target.value as ProjectPhotoCategory)}
                  className="bg-transparent text-[#FF6B18] font-bold focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-white text-[#171717]">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="btn-primary text-xs py-2 px-5"
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Select Photos / Videos
              </button>

              <button
                type="button"
                onClick={() => setShowVideoUrlForm((prev) => !prev)}
                className="btn-secondary text-xs py-2 px-4 inline-flex items-center gap-1.5"
              >
                <Link2 className="w-3.5 h-3.5 text-[#FF6B18]" />
                <span>Add Video URL</span>
              </button>
            </div>
          </div>

          {/* EXTERNAL VIDEO LINK FORM (YouTube, Vimeo, or MP4 Link) */}
          {showVideoUrlForm && (
            <form
              onSubmit={handleAddVideoLink}
              className="p-4 bg-[#F5F6F8] border border-[#FF6B18]/40 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B18] flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5" />
                  Add Site Video Link (YouTube, Vimeo, or Direct MP4 URL)
                </span>
                <button
                  type="button"
                  onClick={() => setShowVideoUrlForm(false)}
                  className="text-xs text-[#626B75] hover:text-[#171717]"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="url"
                  required
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or https://.../video.mp4"
                  className="sm:col-span-2 bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18]"
                />
                <input
                  type="text"
                  value={videoCaptionInput}
                  onChange={(e) => setVideoCaptionInput(e.target.value)}
                  placeholder="Video title / caption"
                  className="bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18]"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <input
                  type="text"
                  value={videoDescInput}
                  onChange={(e) => setVideoDescInput(e.target.value)}
                  placeholder="Optional description or operational note..."
                  className="flex-1 bg-white border border-[#E5E7EB] px-3 py-2 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18]"
                />
                <button type="submit" className="btn-primary text-xs py-2 px-5 whitespace-nowrap">
                  Attach Video to {targetUploadCategory}
                </button>
              </div>
            </form>
          )}

          {/* ERROR NOTICE */}
          {uploadError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                className="text-red-500 hover:text-red-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

            {uploadQueue.length > 0 && (
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E7EB] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#171717]">
                  Uploading {uploadQueue.filter((u) => u.status === 'completed').length} of {uploadQueue.length} files
                </span>
                <span className="text-[#FF6B18] font-mono">
                  {Math.round(
                    (uploadQueue.reduce((acc, curr) => acc + curr.percent, 0) /
                      (uploadQueue.length * 100)) *
                      100
                  )}
                  %
                </span>
              </div>

              <div className="w-full bg-[#E5E7EB] h-1.5 overflow-hidden">
                <div
                  className="bg-[#FF6B18] h-full transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      (uploadQueue.reduce((acc, curr) => acc + curr.percent, 0) /
                        (uploadQueue.length * 100)) *
                        100
                    )}%`,
                  }}
                />
              </div>

              <div className="max-h-36 overflow-y-auto space-y-1.5 divide-y divide-[#E5E7EB]">
                {uploadQueue.map((item) => (
                  <div key={item.id} className="pt-1.5 flex flex-col text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#171717] truncate max-w-xs">{item.name}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] ${
                            item.status === 'error' ? 'text-red-600' : 'text-[#626B75]'
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="font-mono text-[#FF6B18]">{item.percent}%</span>
                      </div>
                    </div>
                    {item.error && (
                      <span className="text-[10px] text-red-600 mt-0.5">{item.error}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FILTER & SEARCH BAR */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
              {['All', ...CATEGORIES, ...(videoCount > 0 ? ['Videos'] : [])].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 text-xs font-semibold uppercase tracking-wider transition-all border ${
                    selectedCategory === cat
                      ? 'bg-[#FF6B18] text-white border-[#FF6B18]'
                      : 'bg-[#F5F6F8] text-[#626B75] border-[#E5E7EB] hover:border-[#FF6B18] hover:text-[#171717]'
                  }`}
                >
                  {cat} ({getCategoryCount(cat)})
                </button>
              ))}
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search captions..."
              className="bg-[#F5F6F8] border border-[#E5E7EB] px-3 py-1.5 text-xs text-[#171717] focus:outline-none focus:border-[#FF6B18] focus:bg-white min-w-[200px]"
            />
          </div>

          {/* PHOTOS GRID */}
          {filteredPhotos.length === 0 ? (
            <div className="p-12 text-center bg-[#F5F6F8] border border-[#E5E7EB] space-y-2">
              <ImageIcon className="w-8 h-8 text-[#9CA3AF] mx-auto" />
              <p className="text-sm font-semibold text-[#171717]">No photographs in this view</p>
              <p className="text-xs text-[#626B75]">
                Upload photos above using drag-and-drop or the multi-select button.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredPhotos.map((photo, index) => {
                const isEditing = editingPhotoId === photo.id;

                return (
                  <div
                    key={photo.id}
                    draggable={!isEditing}
                    onDragStart={(e) => handlePhotoDragStart(e, photo.id)}
                    onDragOver={(e) => handlePhotoDragOver(e, photo.id)}
                    onDrop={(e) => handlePhotoDrop(e, photo.id)}
                    onDragEnd={handlePhotoDragEnd}
                    className={`bg-white border flex flex-col justify-between group overflow-hidden transition-all shadow-card ${
                      dragOverPhotoId === photo.id
                        ? 'border-[#FF6B18] ring-2 ring-[#FF6B18]/40'
                        : 'border-[#E5E7EB]'
                    } ${draggedPhotoId === photo.id ? 'opacity-50' : ''} ${
                      !isEditing ? 'cursor-grab active:cursor-grabbing' : ''
                    }`}
                  >
                    {/* Thumbnail & Overlays — Landscape 4:3 full uncropped object-contain */}
                    <div className="relative aspect-[4/3] w-full bg-[#F5F6F8] border-b border-[#E5E7EB] overflow-hidden flex items-center justify-center p-1">
                      <MediaRenderer
                        src={photo.url}
                        alt={photo.caption || ''}
                        mediaType={photo.mediaType}
                        mode="thumbnail"
                        className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                      />

                      {/* Category & Media Type Badges */}
                      <div className="absolute top-2 left-2 flex items-center gap-1">
                        <span className="px-2 py-0.5 bg-white/95 text-[9px] font-bold uppercase tracking-wider text-[#FF6B18] border border-[#E5E7EB]">
                          {photo.category}
                        </span>
                        {isVideoMedia(photo.url, photo.mediaType) && (
                          <span className="px-1.5 py-0.5 bg-[#FF6B18] text-white text-[9px] font-black uppercase tracking-wider">
                            VIDEO
                          </span>
                        )}
                      </div>

                      {/* Order Number Badge & Drag Handle */}
                      <div className="absolute top-2 right-2">
                        <span
                          className="px-1.5 py-0.5 bg-white/95 border border-[#E5E7EB] text-[9px] font-mono text-[#171717] inline-flex items-center gap-1"
                          title="Drag to reorder photograph"
                        >
                          <GripVertical className="w-3 h-3 text-[#FF6B18]" />
                          #{index + 1}
                        </span>
                      </div>

                      {/* Hover Overlay with Preview & Replace */}
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewPhotoIndex(index)}
                          className="p-2 bg-white hover:bg-[#FF6B18] text-[#171717] hover:text-white border border-[#E5E7EB] shadow-card transition-colors"
                          title="Full-screen Preview"
                        >
                          <Maximize2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartReplace(photo.id)}
                          className="p-2 bg-white hover:bg-[#FF6B18] text-[#171717] hover:text-white border border-[#E5E7EB] shadow-card transition-colors"
                          title="Replace Photo File"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Metadata & Actions */}
                    <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editCaption}
                            onChange={(e) => setEditCaption(e.target.value)}
                            placeholder="Photo Caption"
                            className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-2 py-1 text-xs text-[#171717]"
                          />
                          <textarea
                            rows={2}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Description / Field Note"
                            className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-2 py-1 text-xs text-[#171717] resize-none"
                          />
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value as ProjectPhotoCategory)}
                            className="w-full bg-[#F5F6F8] border border-[#E5E7EB] px-2 py-1 text-xs text-[#FF6B18]"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(photo.id)}
                              className="btn-primary text-[10px] py-1 px-3"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPhotoId(null)}
                              className="btn-secondary text-[10px] py-1 px-2"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-[#171717] truncate">
                            {photo.caption || 'Untitled Photograph'}
                          </p>
                          {photo.description && (
                            <p className="text-[11px] text-[#626B75] line-clamp-2 leading-tight">
                              {photo.description}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Bottom Action Buttons: Reorder, Edit, Delete */}
                      <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMove(index, 'up')}
                            disabled={index === 0}
                            className="p-1 text-[#626B75] hover:text-[#FF6B18] disabled:opacity-30"
                            title="Move Earlier"
                          >
                            <MoveUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(index, 'down')}
                            disabled={index === filteredPhotos.length - 1}
                            className="p-1 text-[#626B75] hover:text-[#FF6B18] disabled:opacity-30"
                            title="Move Later"
                          >
                            <MoveDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(photo)}
                            className="p-1 text-[#626B75] hover:text-[#FF6B18]"
                            title="Edit Caption & Category"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(photo.id)}
                            className="p-1 text-[#626B75] hover:text-red-600"
                            title="Delete Photograph"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info & close */}
        <div className="p-4 bg-[#F5F6F8] border-t border-[#E5E7EB] flex items-center justify-between text-xs text-[#626B75]">
          <span>
            {formatMediaCountLabel(imageCount, videoCount)} stored permanently. All changes sync automatically to the public website.
          </span>
          <button type="button" onClick={onClose} className="btn-secondary text-xs py-1.5 px-4">
            Done
          </button>
        </div>
      </div>

      {/* FULLSCREEN PREVIEW LIGHTBOX */}
      {previewPhotoIndex !== null && filteredPhotos[previewPhotoIndex] && (
        <div
          className="fixed inset-0 z-[60] bg-white/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-8"
          onClick={() => setPreviewPhotoIndex(null)}
        >
          <div className="flex items-center justify-between text-[#171717] pb-3 border-b border-[#E5E7EB] z-10">
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase font-bold text-[#FF6B18]">
                {filteredPhotos[previewPhotoIndex].category}
              </span>
              <span className="text-xs text-[#626B75] font-mono">
                {previewPhotoIndex + 1} / {filteredPhotos.length}
              </span>
            </div>
            <button
              onClick={() => setPreviewPhotoIndex(null)}
              className="p-2 text-[#626B75] hover:text-[#FF6B18] bg-[#F5F6F8] border border-[#E5E7EB]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-4 bg-[#F5F6F8] border border-[#E5E7EB] p-2 sm:p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <MediaRenderer
              key={filteredPhotos[previewPhotoIndex].id}
              src={filteredPhotos[previewPhotoIndex].url}
              alt={filteredPhotos[previewPhotoIndex].caption || ''}
              mediaType={filteredPhotos[previewPhotoIndex].mediaType}
              mode="player"
              autoPlay
              className={
                detectMediaKind(
                  filteredPhotos[previewPhotoIndex].url,
                  filteredPhotos[previewPhotoIndex].mediaType
                ) === 'embed'
                  ? 'w-[85vw] max-w-4xl aspect-video border border-[#E5E7EB] bg-black'
                  : detectMediaKind(
                      filteredPhotos[previewPhotoIndex].url,
                      filteredPhotos[previewPhotoIndex].mediaType
                    ) === 'video'
                  ? 'w-[85vw] max-w-4xl max-h-[75vh] object-contain border border-[#E5E7EB] bg-black'
                  : 'max-h-[75vh] max-w-full object-contain bg-white border border-[#E5E7EB] shadow-elevated'
              }
            />

            {/* Prev Button */}
            <button
              onClick={handlePrevPreview}
              className="absolute left-2 sm:left-6 p-3 bg-white hover:bg-[#FF6B18] text-[#171717] hover:text-white border border-[#E5E7EB] shadow-card transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Next Button */}
            <button
              onClick={handleNextPreview}
              className="absolute right-2 sm:right-6 p-3 bg-white hover:bg-[#FF6B18] text-[#171717] hover:text-white border border-[#E5E7EB] shadow-card transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          <div
            className="max-w-2xl mx-auto text-center space-y-1 text-[#171717]"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="text-base font-bold">
              {filteredPhotos[previewPhotoIndex].caption || 'Untitled Photograph'}
            </h4>
            {filteredPhotos[previewPhotoIndex].description && (
              <p className="text-xs text-[#626B75]">
                {filteredPhotos[previewPhotoIndex].description}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { CompanyDetailsTable, CompanyProfile, CoreValueItem, DirectorProfile } from '../../types';
import { deleteStorageObject, saveCompanyProfile, STORAGE_BUCKETS, uploadMediaAsset } from '../../lib/supabase';
import {
  Building2,
  Users,
  Upload,
  Trash2,
  Plus,
  Check,
  AlertCircle,
  FileText,
  Compass,
  Image as ImageIcon,
} from 'lucide-react';

interface CompanyProfileEditorProps {
  profile: CompanyProfile;
  onSaved: (updated: CompanyProfile) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const COMPANY_DETAIL_FIELDS: Array<{
  key: keyof CompanyDetailsTable;
  label: string;
  placeholder: string;
}> = [
  {
    key: 'legalName',
    label: 'Legal Company Name',
    placeholder: 'TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED',
  },
  {
    key: 'companyType',
    label: 'Company Type',
    placeholder: 'Private Limited Company',
  },
  {
    key: 'businessSector',
    label: 'Business Sector',
    placeholder: 'Mining, Infrastructure Development, Excavation & Civil Construction',
  },
  {
    key: 'registeredOfficeAddress',
    label: 'Registered Office Address',
    placeholder: 'Leave blank until verified',
  },
  {
    key: 'cin',
    label: 'Corporate Identification Number (CIN)',
    placeholder: 'Leave blank until verified',
  },
  {
    key: 'incorporationDate',
    label: 'Incorporation Date',
    placeholder: 'Leave blank until verified',
  },
  {
    key: 'officialEmail',
    label: 'Official Email',
    placeholder: 'trimurtimininginfrastructure@gmail.com',
  },
  {
    key: 'contactNumber',
    label: 'Contact Number',
    placeholder: '+91 7028532906',
  },
  {
    key: 'website',
    label: 'Website',
    placeholder: 'https://trimurtimininginfrastructure.in',
  },
];

export const CompanyProfileEditor: React.FC<CompanyProfileEditorProps> = ({
  profile,
  onSaved,
  onNotify,
}) => {
  const [form, setForm] = useState<CompanyProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [uploadingDirectorId, setUploadingDirectorId] = useState<string | null>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const totalShareholding = form.directors.reduce(
    (sum, d) => sum + (Number.isFinite(d.ownershipPercent) ? d.ownershipPercent : 0),
    0
  );

  const handleDirectorChange = (
    id: string,
    patch: Partial<DirectorProfile>
  ) => {
    setForm((prev) => ({
      ...prev,
      directors: prev.directors.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };

  const handleDirectorPhotoUpload = async (directorId: string, file: File) => {
    setUploadingDirectorId(directorId);
    try {
      const existingDirector = form.directors.find((d) => d.id === directorId);
      const uploaded = await uploadMediaAsset(file, {
        shouldOptimize: true,
        bucket: STORAGE_BUCKETS.DIRECTORS,
        folder: `directors/${directorId}`,
      });
      if (existingDirector?.photoStoragePath) {
        await deleteStorageObject(STORAGE_BUCKETS.DIRECTORS, existingDirector.photoStoragePath);
      }
      handleDirectorChange(directorId, {
        photoUrl: uploaded.url,
        photoStoragePath: uploaded.storagePath,
      });
      onNotify('success', 'Director photograph uploaded. Click Save Changes Permanently to publish.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Director photo upload failed.');
    } finally {
      setUploadingDirectorId(null);
    }
  };

  const handleCoreValueChange = (index: number, patch: Partial<CoreValueItem>) => {
    setForm((prev) => ({
      ...prev,
      coreValues: prev.coreValues.map((cv, idx) => (idx === index ? { ...cv, ...patch } : cv)),
    }));
  };

  const handleAddCoreValue = () => {
    setForm((prev) => ({
      ...prev,
      coreValues: [...prev.coreValues, { title: '', description: '' }],
    }));
  };

  const handleRemoveCoreValue = (index: number) => {
    setForm((prev) => ({
      ...prev,
      coreValues: prev.coreValues.filter((_, idx) => idx !== index),
    }));
  };

  const handleAddDirector = () => {
    setForm((prev) => ({
      ...prev,
      directors: [
        ...prev.directors,
        {
          id: `director-${Date.now()}`,
          name: '',
          designation: 'Director',
          ownershipPercent: 0,
          photoUrl: '',
          bio: '',
          email: '',
          phone: '',
          order: prev.directors.length + 1,
        },
      ],
    }));
  };

  const handleRemoveDirector = (id: string) => {
    if (form.directors.length <= 1) return;
    if (!window.confirm('Remove this director profile from About Us?')) return;
    setForm((prev) => ({
      ...prev,
      directors: prev.directors.filter((d) => d.id !== id),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned: CompanyProfile = {
        ...form,
        coreValues: form.coreValues.filter((v) => v.title.trim() || v.description.trim()),
        directors: form.directors.map((d, idx) => ({
          ...d,
          name: d.name.trim(),
          designation: d.designation.trim() || 'Director',
          ownershipPercent: Math.max(0, Math.min(100, Number(d.ownershipPercent) || 0)),
          order: idx + 1,
        })),
      };
      const saved = await saveCompanyProfile(cleaned);
      onSaved(saved);
      onNotify('success', 'Company overview, leadership profiles, and verified details saved permanently.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save company profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#F5F5F2]">
            Company Profile &amp; Leadership Management
          </h2>
          <p className="text-xs text-[#7A838E]">
            Updates synchronize directly to the public About Us page (`/about`).
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary text-xs py-2.5 px-6 whitespace-nowrap"
        >
          <Check className="w-4 h-4 mr-1.5" />
          <span>{saving ? 'Saving Changes…' : 'Save Changes Permanently'}</span>
        </button>
      </div>

      {/* SECTION 1: COMPANY OVERVIEW, VISION, MISSION & SAFETY */}
      <div className="p-6 sm:p-8 bg-[#171A20] border border-white/10 space-y-6">
        <div className="flex items-center gap-2 text-[#FF6B18] border-b border-white/10 pb-3">
          <Building2 className="w-4 h-4" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F2]">
            1. Company Overview, Vision &amp; Mission
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              Company Name *
            </label>
            <input
              type="text"
              required
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              Tagline *
            </label>
            <input
              type="text"
              required
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              Company Introduction
            </label>
            <textarea
              rows={3}
              value={form.introduction}
              onChange={(e) => setForm({ ...form, introduction: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              About the Company
            </label>
            <textarea
              rows={3}
              value={form.aboutCompany}
              onChange={(e) => setForm({ ...form, aboutCompany: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              Nature of Business
            </label>
            <textarea
              rows={3}
              value={form.natureOfBusiness}
              onChange={(e) => setForm({ ...form, natureOfBusiness: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              Mining and Infrastructure Activities
            </label>
            <textarea
              rows={3}
              value={form.miningAndInfraActivities}
              onChange={(e) => setForm({ ...form, miningAndInfraActivities: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FF6B18]">
              <Compass className="w-3.5 h-3.5" />
              <span>Company Vision</span>
            </label>
            <textarea
              rows={3}
              value={form.vision}
              onChange={(e) => setForm({ ...form, vision: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#FF6B18]">
              Company Mission
            </label>
            <textarea
              rows={3}
              value={form.mission}
              onChange={(e) => setForm({ ...form, mission: e.target.value })}
              className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
            Our Commitment to Quality and Safety
          </label>
          <textarea
            rows={3}
            value={form.qualityAndSafetyCommitment}
            onChange={(e) => setForm({ ...form, qualityAndSafetyCommitment: e.target.value })}
            className="w-full bg-[#111318] border border-white/10 px-4 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
          />
        </div>

        {/* Core Values List */}
        <div className="space-y-3 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
              Core Values ({form.coreValues.length})
            </label>
            <button
              type="button"
              onClick={handleAddCoreValue}
              className="btn-secondary text-[11px] py-1 px-3 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-[#FF6B18]" />
              <span>Add Core Value</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {form.coreValues.map((cv, idx) => (
              <div key={idx} className="p-4 bg-[#111318] border border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={cv.title}
                    onChange={(e) => handleCoreValueChange(idx, { title: e.target.value })}
                    placeholder="Core Value Title"
                    className="flex-1 bg-[#171A20] border border-white/10 px-3 py-1.5 text-xs font-bold text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveCoreValue(idx)}
                    className="p-1.5 text-[#7A838E] hover:text-red-400"
                    title="Remove Value"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={cv.description}
                  onChange={(e) => handleCoreValueChange(idx, { description: e.target.value })}
                  placeholder="Core value description..."
                  className="w-full bg-[#171A20] border border-white/10 px-3 py-1.5 text-xs text-[#B9C0C9] focus:outline-none focus:border-[#FF6B18]"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 2: DIRECTORS / OWNERS PROFILES & SHAREHOLDING */}
      <div className="p-6 sm:p-8 bg-[#171A20] border border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-[#FF6B18]">
            <Users className="w-4 h-4" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F2]">
              2. Meet Our Leadership (Directors &amp; Shareholding)
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-1 text-[11px] font-mono border ${
                totalShareholding === 100
                  ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
              }`}
            >
              Total Shareholding: {totalShareholding}%
            </span>
            <button
              type="button"
              onClick={handleAddDirector}
              className="btn-secondary text-[11px] py-1 px-3 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-[#FF6B18]" />
              <span>Add Director</span>
            </button>
          </div>
        </div>

        {totalShareholding !== 100 && (
          <div className="p-3 bg-amber-950/30 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              Notice: Total shareholding currently equals {totalShareholding}%. Typically director ownership percentages total 100%.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {form.directors.map((director, idx) => (
            <div key={director.id} className="p-6 bg-[#111318] border border-white/10 space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B18]">
                  Director Profile #{idx + 1}
                </span>
                {form.directors.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveDirector(director.id)}
                    className="p-1 text-[#7A838E] hover:text-red-400"
                    title="Remove Director"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Photo Upload Row */}
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                <div className="w-24 h-24 bg-[#171A20] border border-white/10 flex-shrink-0 overflow-hidden flex items-center justify-center">
                  {director.photoUrl ? (
                    <img
                      src={director.photoUrl}
                      alt={director.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <ImageIcon className="w-6 h-6 text-[#7A838E]" />
                  )}
                </div>

                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer btn-secondary text-xs py-1.5 px-3 inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5 text-[#FF6B18]" />
                      <span>
                        {uploadingDirectorId === director.id
                          ? 'Uploading…'
                          : director.photoUrl
                          ? 'Replace Photo'
                          : 'Upload Director Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            handleDirectorPhotoUpload(director.id, e.target.files[0]);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                    {director.photoUrl && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (director.photoStoragePath) {
                            await deleteStorageObject(STORAGE_BUCKETS.DIRECTORS, director.photoStoragePath);
                          }
                          handleDirectorChange(director.id, { photoUrl: '', photoStoragePath: '' });
                        }}
                        className="px-2.5 py-1.5 text-xs text-red-400 border border-red-500/30 hover:bg-red-950/30"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#7A838E]">
                    If left blank, a clean initials monogram displays without placeholder portraits.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-[11px] font-bold uppercase text-[#B9C0C9]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={director.name}
                    onChange={(e) => handleDirectorChange(director.id, { name: e.target.value })}
                    className="w-full bg-[#171A20] border border-white/10 px-3 py-2 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase text-[#B9C0C9]">
                    Share (%) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    required
                    value={director.ownershipPercent}
                    onChange={(e) =>
                      handleDirectorChange(director.id, {
                        ownershipPercent: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full bg-[#171A20] border border-white/10 px-3 py-2 text-xs font-mono text-[#FF6B18] focus:outline-none focus:border-[#FF6B18]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase text-[#B9C0C9]">
                  Designation *
                </label>
                <input
                  type="text"
                  required
                  value={director.designation}
                  onChange={(e) => handleDirectorChange(director.id, { designation: e.target.value })}
                  className="w-full bg-[#171A20] border border-white/10 px-3 py-2 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold uppercase text-[#B9C0C9]">
                  Professional Biography
                </label>
                <textarea
                  rows={3}
                  value={director.bio}
                  onChange={(e) => handleDirectorChange(director.id, { bio: e.target.value })}
                  placeholder="Enter verified leadership role biography..."
                  className="w-full bg-[#171A20] border border-white/10 px-3 py-2 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase text-[#B9C0C9]">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={director.email || ''}
                    onChange={(e) => handleDirectorChange(director.id, { email: e.target.value })}
                    placeholder="director@domain.com"
                    className="w-full bg-[#171A20] border border-white/10 px-3 py-2 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold uppercase text-[#B9C0C9]">
                    Contact Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={director.phone || ''}
                    onChange={(e) => handleDirectorChange(director.id, { phone: e.target.value })}
                    placeholder="+91 ..."
                    className="w-full bg-[#171A20] border border-white/10 px-3 py-2 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: COMPANY DETAILS TABLE EDITOR */}
      <div className="p-6 sm:p-8 bg-[#171A20] border border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 text-[#FF6B18]">
            <FileText className="w-4 h-4" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#F5F5F2]">
              3. Verified Company Details Table
            </h3>
          </div>
          <span className="text-[11px] text-[#7A838E]">
            Leave unverified fields (such as CIN or Incorporation Date) blank; blank fields stay hidden on the public page.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {COMPANY_DETAIL_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#B9C0C9]">
                {field.label}
              </label>
              <input
                type="text"
                value={form.details[field.key] || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    details: {
                      ...form.details,
                      [field.key]: e.target.value,
                    },
                  })
                }
                placeholder={field.placeholder}
                className="w-full bg-[#111318] border border-white/10 px-3.5 py-2.5 text-xs text-[#F5F5F2] focus:outline-none focus:border-[#FF6B18]"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="btn-primary text-xs py-3 px-8"
        >
          <Check className="w-4 h-4 mr-1.5" />
          <span>{saving ? 'Saving Changes…' : 'Save Changes Permanently'}</span>
        </button>
      </div>
    </form>
  );
};

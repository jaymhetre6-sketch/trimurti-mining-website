import React, { useEffect, useState } from 'react';
import {
  inspectLocalMigrationData,
  isLiveSupabase,
  migrateLocalStorageToSupabase,
} from '../../lib/supabase';
import { LocalMigrationResult, LocalMigrationSummary } from '../../types';
import {
  Database,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  HardDrive,
} from 'lucide-react';

interface SupabaseMigrationPanelProps {
  onMigrationCompleted: () => Promise<void> | void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const SupabaseMigrationPanel: React.FC<SupabaseMigrationPanelProps> = ({
  onMigrationCompleted,
  onNotify,
}) => {
  const [summary, setSummary] = useState<LocalMigrationSummary | null>(null);
  const [migrating, setMigrating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [result, setResult] = useState<LocalMigrationResult | null>(null);

  const refreshSummary = () => {
    setSummary(inspectLocalMigrationData());
  };

  useEffect(() => {
    refreshSummary();
  }, []);

  const handleRunMigration = async () => {
    if (!isLiveSupabase) {
      onNotify('error', 'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before running migration.');
      return;
    }

    setMigrating(true);
    setResult(null);
    setStatusMessage('Initializing safe migration…');

    try {
      const migrationResult = await migrateLocalStorageToSupabase(
        { overwriteExisting },
        (msg) => setStatusMessage(msg)
      );
      setResult(migrationResult);
      await onMigrationCompleted();
      if (migrationResult.errors.length === 0) {
        onNotify(
          'success',
          'Safe migration to Supabase completed without overwriting existing LocalStorage data.'
        );
      } else {
        onNotify(
          'error',
          `Migration completed with ${migrationResult.errors.length} warning(s). Inspect details below.`
        );
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Migration failed.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#171717]">
            Supabase Database &amp; Safe Storage Sync
          </h2>
          <p className="text-xs text-[#626B75]">
            Verify centralized database status and safely migrate local offline edits into Supabase tables and Storage buckets.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshSummary}
          disabled={migrating}
          className="btn-secondary text-xs py-2 px-4 inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#FF6B18]" />
          <span>Rescan Local Data</span>
        </button>
      </div>

      {/* Connection Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-[#E5E7EB] shadow-card space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6B18]">
            <Database className="w-4 h-4" />
            <span>Backend Connection State</span>
          </div>
          <p className="text-base font-bold text-[#171717]">
            {isLiveSupabase
              ? 'Live Supabase Backend Active'
              : 'Offline LocalStorage Persistence (Env Vars Not Set)'}
          </p>
          <p className="text-xs text-[#626B75] leading-relaxed">
            {isLiveSupabase
              ? 'Admin updates persist directly to PostgreSQL tables (company_settings, directors, projects, project_images, gallery, services, news, contact_enquiries) and Storage buckets.'
              : 'Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (local) and Vercel Project Environment Variables (production) to enable centralized multi-device sync.'}
          </p>
        </div>

        <div className="p-6 bg-white border border-[#E5E7EB] shadow-card space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF6B18]">
            <ShieldCheck className="w-4 h-4" />
            <span>Safe Non-Destructive Guarantee</span>
          </div>
          <p className="text-xs text-[#626B75] leading-relaxed">
            Migration skips matching IDs/slugs already stored in Supabase by default, converts any local embedded <code className="text-[#FF6B18]">data:</code> photos into permanent Supabase Storage objects, and preserves your LocalStorage backup untouched.
          </p>
        </div>
      </div>

      {/* LocalStorage Inspection Card */}
      {summary && (
        <div className="p-6 sm:p-8 bg-white border border-[#E5E7EB] shadow-card space-y-6">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#171717]">
            <HardDrive className="w-4 h-4 text-[#FF6B18]" />
            <span>Local Browser Storage Inventory</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Projects', value: summary.projectsCount },
              { label: 'Project Media', value: summary.projectImagesCount },
              { label: 'Directors', value: summary.directorsCount },
              { label: 'Services', value: summary.servicesCount },
              { label: 'Gallery Items', value: summary.galleryCount },
              { label: 'News Posts', value: summary.newsCount },
              { label: 'Enquiries', value: summary.enquiriesCount },
              { label: 'Embedded Base64', value: summary.embeddedBase64Count },
            ].map((stat) => (
              <div key={stat.label} className="p-4 bg-[#F5F6F8] border border-[#E5E7EB]">
                <span className="block text-[10px] uppercase tracking-wider text-[#626B75] font-bold">
                  {stat.label}
                </span>
                <span className="text-xl font-black font-mono text-[#171717]">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-4 border-t border-[#E5E7EB]">
            <label className="flex items-center gap-2.5 text-xs text-[#626B75] cursor-pointer">
              <input
                type="checkbox"
                checked={overwriteExisting}
                onChange={(e) => setOverwriteExisting(e.target.checked)}
                className="accent-[#FF6B18]"
              />
              <span>
                Overwrite matching IDs already in Supabase (leave unchecked to safely keep existing live Supabase rows untouched)
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={!isLiveSupabase || migrating}
                onClick={handleRunMigration}
                className="btn-primary text-xs py-3 px-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <UploadCloud className="w-4 h-4 mr-1.5" />
                <span>{migrating ? 'Migrating safely…' : 'Migrate LocalStorage to Supabase'}</span>
              </button>

              {statusMessage && (
                <span className="text-xs text-[#626B75] font-mono">{statusMessage}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Migration Outcome Report */}
      {result && (
        <div className="p-6 bg-white border border-[#E5E7EB] shadow-card space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#171717]">
            {result.errors.length === 0 ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-500" />
            )}
            <span>Migration Summary</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-[#171717]">
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Company Settings: <strong className="text-[#FF6B18]">{result.migratedCompanySettings ? 'Synced' : 'Skipped'}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Directors Synced: <strong className="text-[#FF6B18]">{result.migratedDirectors}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Projects Inserted: <strong className="text-[#FF6B18]">{result.insertedProjects}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Project Images: <strong className="text-[#FF6B18]">{result.insertedProjectImages}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Storage Uploads: <strong className="text-[#FF6B18]">{result.uploadedLocalMediaFiles}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Services / Gallery / News: <strong className="text-[#FF6B18]">{result.insertedServices + result.insertedGallery + result.insertedNews}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Enquiries Inserted: <strong className="text-[#FF6B18]">{result.insertedEnquiries}</strong>
            </div>
            <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB]">
              Skipped Existing: <strong className="text-emerald-600">{result.skippedExisting}</strong>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-200 space-y-1 text-xs text-red-800">
              <p className="font-bold">Migration Warnings / Errors:</p>
              {result.errors.map((err, i) => (
                <p key={i} className="font-mono text-[11px]">• {err}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

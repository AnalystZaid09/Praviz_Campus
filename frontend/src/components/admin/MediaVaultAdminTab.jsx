import React, { useEffect, useState } from 'react';
import { UploadCloud, FileText, Film, Trash2, Copy, Download } from 'lucide-react';
import { mediaAPI, mediaUrl } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/format';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function MediaVaultAdminTab() {
  const { showToast } = useToast();
  const [files, setFiles] = useState([]);
  const [filterCat, setFilterCat] = useState('all');
  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('brochure');
  const [uploading, setUploading] = useState(false);

  const loadFiles = (cat = filterCat) => {
    mediaAPI.list(cat).then((d) => setFiles(d.files || [])).catch(() => {});
  };

  useEffect(() => {
    loadFiles(filterCat);
  }, [filterCat]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Select a file first (PDF, Image, or Video, max 15 MB).', 'error');
      return;
    }
    setUploading(true);
    try {
      const res = await mediaAPI.upload(selectedFile, title, category);
      showToast(`Uploaded "${res.file.filename}" to MongoDB GridFS!`);
      setSelectedFile(null);
      setTitle('');
      e.target.reset();
      loadFiles(filterCat);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Upload failed.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id, name) => {
    try {
      await mediaAPI.remove(id);
      showToast(`Deleted "${name}" from GridFS.`);
      setFiles((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const copyUrl = (url) => {
    const resolved = mediaUrl(url);
    const full = /^https?:\/\//i.test(resolved) ? resolved : `${window.location.origin}${resolved}`;
    navigator.clipboard?.writeText(full).catch(() => {});
    showToast('File URL copied!');
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={handleUpload} className="card-glass p-5 space-y-3 h-fit text-xs">
        <h3 className="font-extrabold text-sm flex items-center gap-1.5">
          <UploadCloud className="w-4 h-4 text-cyanpvz-500" /> Upload to MongoDB GridFS
        </h3>
        <p className="text-[11px] text-slate-500">
          Replaces legacy browser IndexedDB vault. Allowed: PDF, PNG, JPG, WEBP, GIF, MP4, WEBM (max 15 MB).
        </p>
        <input
          placeholder="Display Title (optional)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold"
        >
          <option value="brochure">Brochure (PDF)</option>
          <option value="image">Image / Banner</option>
          <option value="video">Video Clip</option>
          <option value="general">General Asset</option>
        </select>
        <input
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm"
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          className="w-full text-[11px] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-navy-900 file:text-white file:font-bold"
        />
        <button
          type="submit"
          disabled={uploading}
          className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 disabled:opacity-60 text-navy-950 font-extrabold"
        >
          {uploading ? 'Uploading to GridFS...' : 'Upload Asset'}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-4">
        <div className="flex flex-wrap gap-2">
          {['all', 'brochure', 'image', 'video', 'general'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                filterCat === cat
                  ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                  : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {files.length === 0 ? (
          <div className="card-glass p-12 text-center text-xs text-slate-500">
            No files stored in this category yet.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {files.map((f) => {
              const isImg = (f.content_type || '').startsWith('image/');
              const isPdf = f.content_type === 'application/pdf';
              const assetUrl = mediaUrl(f.url);
              return (
                <div key={f.id} className="card-glass p-4 space-y-3 text-xs">
                  {isImg ? (
                    <img
                      src={assetUrl}
                      alt={f.title}
                      className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="w-full h-24 rounded-xl bg-navy-950 flex items-center justify-center text-cyanpvz-400">
                      {isPdf ? <FileText className="w-8 h-8" /> : <Film className="w-8 h-8" />}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    <div className="font-extrabold truncate">{f.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {f.category} · {formatBytes(f.size_bytes)} · {formatDate(f.uploaded_at)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => copyUrl(f.url)}
                        className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 font-bold flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> URL
                      </button>
                      <a
                        href={`${assetUrl}?download=true`}
                        className="px-2 py-1 rounded-lg bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400 font-bold flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Get
                      </a>
                    </div>
                    <button
                      onClick={() => handleDelete(f.id, f.filename)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

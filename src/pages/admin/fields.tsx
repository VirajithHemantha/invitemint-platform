import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, Loader2, Upload, X } from 'lucide-react';
import { adminUpload } from '../../lib/api';

export const inputCls =
  'w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-stone-400 focus:border-transparent';

/** Set a nested value immutably: setIn(obj, 'venue.name', 'Hilton') */
export function setIn<T>(obj: T, path: string, value: unknown): T {
  const keys = path.split('.');
  const clone: Record<string, unknown> = Array.isArray(obj) ? ([...obj] as unknown as Record<string, unknown>) : { ...(obj as Record<string, unknown>) };
  const [head, ...rest] = keys;
  clone[head] = rest.length ? setIn(clone[head], rest.join('.'), value) : value;
  return clone as T;
}

export function Section({ title, hint, children, defaultOpen = true }: { title: string; hint?: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="bg-white rounded-xl border border-stone-200 shadow-sm">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-4 text-left">
        <div>
          <h3 className="font-semibold text-stone-800">{title}</h3>
          {hint && <p className="text-xs text-stone-500 mt-0.5">{hint}</p>}
        </div>
        <ChevronDown className={`w-5 h-5 text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-5 pb-5 space-y-4 border-t border-stone-100 pt-4">{children}</div>}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-stone-600 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-stone-400 mt-1">{hint}</span>}
    </label>
  );
}

export function TextInput({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
}

export function TextArea({ value, onChange, rows = 2, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  return <textarea value={value ?? ''} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`${inputCls} resize-y`} />;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none py-1">
      <span className={`relative w-10 h-6 rounded-full transition-colors ${checked ? 'bg-stone-800' : 'bg-stone-300'}`}>
        <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </span>
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm text-stone-700">{label}</span>
    </label>
  );
}

export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} className="w-10 h-10 rounded-lg border border-stone-300 cursor-pointer p-0.5 bg-white" />
      <div className="flex-1">
        <span className="block text-xs font-medium text-stone-600">{label}</span>
        <input value={value} onChange={(e) => onChange(e.target.value)} className="w-28 text-xs font-mono text-stone-500 bg-transparent focus:outline-none" />
      </div>
    </div>
  );
}

/** Shrinks big phone photos before upload (faster for guests too) */
async function resizeImage(file: File, maxSize = 1800, quality = 0.85): Promise<{ base64: string; mimeType: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const keepPng = file.type === 'image/png';
  const mimeType = keepPng ? 'image/png' : 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, quality);
  return { base64: dataUrl.split(',')[1], mimeType };
}

export function ImageField({ label, value, onChange, slug, defaultValue }: {
  label: string; value: string; onChange: (v: string) => void; slug: string; defaultValue: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const { base64, mimeType } = await resizeImage(file);
      const url = await adminUpload(slug || 'unsorted', { name: file.name, mimeType, base64 });
      onChange(url);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const shown = value || defaultValue;
  return (
    <div className="flex gap-3 items-start">
      <div className="w-20 h-20 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 flex-shrink-0">
        {shown && <img src={shown} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <span className="block text-xs font-medium text-stone-600">{label}</span>
        <div className="flex gap-2">
          <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${busy ? 'bg-stone-200 text-stone-500' : 'bg-stone-800 text-white hover:bg-stone-900'}`}>
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {busy ? 'Uploading…' : 'Upload'}
            <input type="file" accept="image/*" className="hidden" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
          </label>
          {value && (
            <button type="button" onClick={() => onChange('')} className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-stone-600 hover:bg-stone-100">
              <X className="w-3.5 h-3.5" /> Use sample photo
            </button>
          )}
        </div>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="…or paste an image URL" className={`${inputCls} text-xs py-1.5`} />
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { CheckCircle, Copy, ExternalLink, FileSpreadsheet, MessageCircle, X } from 'lucide-react';
import { GuestLinkGenerator } from '../GuestLinksPage';

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <span className="block text-xs font-medium text-stone-500 mb-1">{label}</span>
      <div className="flex gap-2">
        <input readOnly value={value} className="flex-1 min-w-0 px-3 py-2 text-sm bg-stone-50 border border-stone-200 rounded-lg" />
        <button
          onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="px-3 rounded-lg border border-stone-200 hover:bg-stone-100"
          title="Copy"
        >
          {copied ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

export function SavedDialog({ slug, sheetUrl, warning, couple, onClose }: {
  slug: string; sheetUrl: string; warning?: string; couple: string; onClose: () => void;
}) {
  const link = `${window.location.origin}/${slug}`;
  const linksPage = `${link}/links`;
  const message =
    `Hi! 💌 ${couple}'s wedding invitation is ready:\n${link}\n\n` +
    `RSVPs and wishes from your guests will appear in the Google Sheet shared with your email.\n` +
    `To make personal links for each guest ("Dear Mr. & Mrs. Perera"), use:\n${linksPage}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between p-6 pb-2">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-green-600" />
            <div>
              <h2 className="text-lg font-semibold text-stone-800">Invitation is live!</h2>
              <p className="text-sm text-stone-500">{couple}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-stone-100"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 space-y-4">
          {warning && <p className="text-sm bg-amber-50 text-amber-800 border border-amber-200 rounded-lg p-3">{warning}</p>}
          <CopyRow label="Invitation link" value={link} />
          <div className="flex flex-wrap gap-2">
            <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 text-white text-sm"><ExternalLink className="w-4 h-4" /> Open</a>
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-green-600 text-white text-sm"><MessageCircle className="w-4 h-4" /> Send to customer</a>
            {sheetUrl && <a href={sheetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 text-sm"><FileSpreadsheet className="w-4 h-4 text-green-700" /> RSVP sheet</a>}
          </div>
          <CopyRow label="Message for the customer" value={message.replace(/\n/g, ' ')} />
          <div className="pt-4 border-t border-stone-100">
            <h3 className="text-sm font-semibold text-stone-700 mb-3">Personal guest link</h3>
            <GuestLinkGenerator slug={slug} compact />
          </div>
        </div>
      </div>
    </div>
  );
}

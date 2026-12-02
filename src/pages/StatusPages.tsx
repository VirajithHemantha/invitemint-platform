import { Heart } from 'lucide-react';

export function Loading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 bg-[#FAF9F6]">
      <Heart className="w-8 h-8 text-[#722F37] fill-[#722F37]/20 animate-pulse" />
      <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 font-sans">Opening your invitation</p>
    </div>
  );
}

export function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] px-6">
      <div className="text-center max-w-md">
        <Heart className="w-8 h-8 mx-auto mb-6 text-[#722F37]" />
        <h1 className="text-4xl mb-4 text-stone-800" style={{ fontFamily: '"Great Vibes", cursive' }}>{title}</h1>
        <p className="text-stone-500 font-serif text-lg leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

export const NotFound = () => (
  <Message title="Invitation not found" text="Please check the link you received. If it still does not open, contact the couple." />
);

import { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Music, VolumeX, Heart } from 'lucide-react';
import { Toaster } from 'sonner';

import { EnvelopeOpening } from './components/EnvelopeOpening';
import { Hero } from './components/Hero';
import { CoupleDetails } from './components/CoupleDetails';
import { CeremonyDetails } from './components/CeremonyDetails';
import { Location } from './components/Location';
import { Timeline } from './components/Timeline';
import { Countdown } from './components/Countdown';
import { RSVPForm } from './components/RSVPForm';
import { WishesSection } from './components/WishesSection';
import { useInvitation } from '../../lib/invitation';
import { weddingTimestamp } from '../../lib/date';
import type { TemplateProps } from '../index';

export default function RoyalEnvelope({ skipEnvelope = false }: TemplateProps) {
  const { config, names, dates } = useInvitation();
  const { sections } = config;
  const [showInvitation, setShowInvitation] = useState(skipEnvelope || !sections.envelope);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!sections.music || !config.music) return;
    audioRef.current = new Audio(config.music);
    audioRef.current.loop = true;
    audioRef.current.volume = 0.3;
    audioRef.current.preload = 'auto';

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [config.music, sections.music]);

  useEffect(() => {
    setShowInvitation(skipEnvelope || !sections.envelope);
  }, [skipEnvelope, sections.envelope]);

  const handleMusicStart = () => {
    if (!audioRef.current) return;
    setIsMusicPlaying(true);
    audioRef.current.play().catch(console.error);
  };

  const toggleMusic = () => {
    if (audioRef.current) {
      if (isMusicPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(console.error);
      }
      setIsMusicPlaying(!isMusicPlaying);
    }
  };

  if (!showInvitation) {
    return (
      <EnvelopeOpening
        onComplete={() => setShowInvitation(true)}
        onMusicStart={handleMusicStart}
      />
    );
  }

  const weddingDate = new Date(weddingTimestamp(config.dateTime));

  return (
    <div className="font-sans text-stone-800 bg-brand-ivory overflow-hidden selection:bg-brand-beige-deep/20">
      <Toaster position="top-center" />

      {/* Premium Floating Music Toggle */}
      {sections.music && config.music && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1, duration: 1 }}
          onClick={toggleMusic}
          aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
          className="fixed top-6 right-6 z-50 w-12 sm:w-14 h-12 sm:h-14 bg-white/70 backdrop-blur-md rounded-full shadow-[0_8px_30px_rgba(176,137,104,0.15)] flex items-center justify-center border border-brand-beige/50 text-brand-beige-deep hover:scale-105 transition-all duration-300"
        >
          {isMusicPlaying ? <Music className="w-5 h-5 sm:w-6 sm:h-6" /> : <VolumeX className="w-5 h-5 sm:w-6 sm:h-6" />}
        </motion.button>
      )}

      <Hero />

      {sections.couple && (
        <div className="py-24 sm:py-32 bg-gradient-to-b from-brand-ivory via-white to-brand-ivory relative">
          <CoupleDetails />
        </div>
      )}

      {sections.ceremony && (
        <div className="py-24 sm:py-32 bg-white relative">
          <CeremonyDetails />
        </div>
      )}

      {sections.location && (
        <div className="py-24 sm:py-32 bg-gradient-to-b from-white via-brand-champagne/30 to-brand-ivory relative">
          <Location />
        </div>
      )}

      {sections.timeline && config.timeline.length > 0 && (
        <div className="py-24 sm:py-32 bg-brand-ivory relative">
          <Timeline />
        </div>
      )}

      {sections.countdown && (
        <div className="py-24 sm:py-32 bg-gradient-to-b from-white to-brand-ivory relative">
            <div className="max-w-6xl mx-auto px-6 mb-16 text-center">
              <span className="text-brand-beige-deep uppercase tracking-[0.4em] text-[10px] sm:text-[11px] font-bold drop-shadow-sm">
                {config.texts.countdownLabel}
              </span>
            </div>
            <Countdown targetDate={weddingDate} />
        </div>
      )}

      {sections.rsvp && (
        <div className="py-24 sm:py-32 bg-brand-ivory relative">
          <RSVPForm />
        </div>
      )}

      {sections.wishes && (
        <div className="py-24 sm:py-32 bg-gradient-to-b from-brand-ivory to-white relative mt-10">
          <WishesSection />
        </div>
      )}

      {/* Elegant Footer Signature */}
      <footer className="py-12 bg-white border-t border-brand-beige/20 text-center relative overflow-hidden mt-10">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-brand-beige/10 blur-[80px] rounded-full pointer-events-none" />
        <Heart className="w-6 h-6 mx-auto mb-6 text-brand-beige-deep fill-brand-beige/20" />
        <p className="font-display text-4xl sm:text-5xl text-stone-800 mb-2">{names.first} &&nbsp;{names.second}</p>
        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.4em] font-sans text-stone-400 font-semibold block mb-8">
          {dates.monthDayYear}
        </span>
      </footer>
    </div>
  );
}

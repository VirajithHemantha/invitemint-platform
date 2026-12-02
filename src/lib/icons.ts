import { Camera, Car, Church, Gem, Heart, Music, PartyPopper, Sparkles, Utensils, Wine } from 'lucide-react';
import type { TimelineIcon } from './types';

export const TIMELINE_ICONS: Record<TimelineIcon, typeof Heart> = {
  music: Music,
  heart: Heart,
  utensils: Utensils,
  party: PartyPopper,
  camera: Camera,
  ring: Gem,
  church: Church,
  car: Car,
  glass: Wine,
  sparkles: Sparkles,
};

export const TIMELINE_ICON_LABELS: Record<TimelineIcon, string> = {
  music: 'Music / Poruwa',
  heart: 'Heart',
  utensils: 'Food / Buffet',
  party: 'Party / Send off',
  camera: 'Photos',
  ring: 'Ring',
  church: 'Church / Temple',
  car: 'Car / Going away',
  glass: 'Toast / Drinks',
  sparkles: 'Sparkles',
};

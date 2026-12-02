// One customer's invitation = one InvitationConfig.
// Templates read everything from here, so a new customer never needs code changes.

export type TimelineIcon = 'music' | 'heart' | 'utensils' | 'party' | 'camera' | 'ring' | 'church' | 'car' | 'glass' | 'sparkles';

export interface TimelineItem {
  time: string;
  title: string;
  desc: string;
  icon: TimelineIcon;
}

export interface InvitationConfig {
  slug: string;
  template: string;
  /** 'active' shows the invitation, 'disabled' hides it (e.g. unpaid / expired) */
  status: 'active' | 'disabled';
  namesOrder: 'bride-first' | 'groom-first';

  groom: { name: string; parents: string };
  bride: { name: string; parents: string };

  /** Local Sri Lanka time, format YYYY-MM-DDTHH:mm  e.g. 2027-01-05T09:00 */
  dateTime: string;

  venue: {
    name: string;
    city: string;
    /** What to search on the embedded Google map, e.g. "Hilton Colombo" */
    mapQuery: string;
    /** Google Maps share link for the "Open Live Location" button */
    mapLink: string;
  };

  ceremonyTitle: string;
  reception: { title: string; time: string; description: string };
  timeline: TimelineItem[];

  photos: { hero: string; couple: string; venue: string };

  colors: {
    primary: string;   // main accent (deep maroon in sample 1)
    secondary: string; // second accent (emerald in sample 1)
    gold: string;      // ornaments, sparkles
    background: string;
    text: string;
  };
  fonts: { display: string; serif: string };

  music: string;

  sections: {
    couple: boolean;
    ceremony: boolean;
    location: boolean;
    timeline: boolean;
    countdown: boolean;
    rsvp: boolean;
    wishes: boolean;
    wishesList: boolean;
    music: boolean;
    petals: boolean;
    envelope: boolean;
  };

  rsvp: { maxGuests: number; askDietary: boolean; deadline: string };

  texts: {
    envelopeEyebrow: string;
    envelopeLine: string;
    heroTagline: string;
    heroInvite: string;
    coupleEyebrow: string;
    ceremonyEyebrow: string;
    ceremonyHeading: string;
    ceremonyHeadingAccent: string;
    ceremonyIntro: string;
    venueQuote: string;
    countdownLabel: string;
    rsvpIntro: string;
    rsvpThanks: string;
    wishesIntro: string;
  };

  /** Extra CSS for one-off customer requests */
  customCss: string;
}

/** Private fields that only the admin sees (never sent to guests) */
export interface CustomerPrivate {
  customerEmail: string;
  sheetUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerRow {
  slug: string;
  couple: string;
  dateTime: string;
  template: string;
  status: string;
  customerEmail: string;
  sheetUrl: string;
  updatedAt: string;
}

export interface Wish {
  name: string;
  message: string;
  time: string;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Array<infer U> ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};

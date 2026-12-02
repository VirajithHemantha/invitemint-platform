import type { InvitationConfig } from '../../lib/types';

// Sample 1 exactly as it was. Every customer starts from this and only changes what they need.
export const royalEnvelopeDefaults: InvitationConfig = {
  slug: 'demo',
  template: 'royal-envelope',
  status: 'active',
  namesOrder: 'bride-first',

  groom: { name: 'Duvindu', parents: 'Son of Mr & Mrs Abeysekara' },
  bride: { name: 'Isuri', parents: 'Daughter of Mr & Mrs Perera' },

  dateTime: '2027-01-05T09:00',

  venue: {
    name: 'Hilton Colombo',
    city: 'Colombo',
    mapQuery: 'Hilton Colombo',
    mapLink: 'https://maps.app.goo.gl/d7QQvgGSUQEUGNzx5',
  },

  ceremonyTitle: 'Wedding Ceremony',
  reception: {
    title: 'The Celebration',
    time: '10:00 AM Onwards',
    description: 'Followed by a grand celebratory buffet and festivities at {venue}.',
  },

  timeline: [
    { time: '09:00 AM', title: 'Poruwa Ceremony', icon: 'music', desc: 'The traditional and sacred Poruwa ceremony at {venue}' },
    { time: '10:00 AM', title: 'Function Starts', icon: 'heart', desc: 'A warm welcome to our loved ones' },
    { time: '12:30 PM', title: 'Buffet opening', icon: 'utensils', desc: 'A grand celebratory feast' },
    { time: '04:00 PM', title: 'Wedding send off', icon: 'party', desc: 'Farewell as we begin our journey together' },
  ],

  photos: {
    hero: '/templates/royal-envelope/hero.jpg',
    couple: '/templates/royal-envelope/couple.jpg',
    venue: '/templates/royal-envelope/venue.jpg',
  },

  colors: { primary: '#722F37', secondary: '#097969', gold: '#D4AF37', background: '#FAF9F6', text: '#3B1C22' },
  fonts: { display: 'Great Vibes', serif: 'Cormorant Garamond' },

  music: '/music/wedding-1.mp3',

  sections: {
    couple: true,
    ceremony: true,
    location: true,
    timeline: true,
    countdown: true,
    rsvp: true,
    wishes: true,
    wishesList: true,
    music: true,
    petals: true,
    envelope: true,
  },

  rsvp: { maxGuests: 4, askDietary: true, deadline: '' },

  texts: {
    envelopeEyebrow: 'Promise of Love',
    envelopeLine: 'Request the honour of your presence',
    heroTagline: 'The Celebration of Love',
    heroInvite: 'Together with our families, we joyfully invite you to join us',
    coupleEyebrow: 'The Protagonists',
    ceremonyEyebrow: 'The Sacred Union',
    ceremonyHeading: 'A Celebration of',
    ceremonyHeadingAccent: 'Tradition & Love',
    ceremonyIntro: 'We are honored to invite you to witness our union as we exchange vows at {venue}, surrounded by the warmth of our loved ones.',
    venueQuote: 'A serene and elegant setting where we will begin our new chapter together.',
    countdownLabel: 'The Wait Is Almost Over',
    rsvpIntro: 'Your presence means the world to us. Please kindly let us know if you will be able to join our celebration.',
    rsvpThanks: 'Your response has been warmly received. We cannot wait to celebrate with you!',
    wishesIntro: 'Leave a little note or a piece of advice for our journey ahead.',
  },

  customCss: '',
};

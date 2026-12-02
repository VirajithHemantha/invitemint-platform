// ============================================================
//  TEMPLATE REGISTRY
//  අලුත් sample එකක් එකතු කරනකොට:
//   1. src/templates/<template-id>/ folder එකක් හදලා components දාන්න
//   2. defaults.ts එකක් හදන්න (sample එකේ demo details)
//   3. පහළ TEMPLATES list එකට එකතු කරන්න
// ============================================================

import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import type { InvitationConfig } from '../lib/types';
import { royalEnvelopeDefaults } from './royal-envelope/defaults';

export interface TemplateProps {
  /** Admin preview can jump straight past the envelope animation */
  skipEnvelope?: boolean;
}

export interface TemplateDef {
  id: string;
  name: string;
  description: string;
  defaults: InvitationConfig;
  Component: LazyExoticComponent<ComponentType<TemplateProps>>;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'royal-envelope',
    name: 'Royal Envelope',
    description: 'Ribbon-wrapped envelope opening, parallax hero, maroon & emerald (Sample 1)',
    defaults: royalEnvelopeDefaults,
    Component: lazy(() => import('./royal-envelope/RoyalEnvelope')),
  },
];

export const getTemplate = (id: string | undefined): TemplateDef | undefined =>
  TEMPLATES.find((t) => t.id === id);

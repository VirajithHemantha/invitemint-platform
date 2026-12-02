import { useEffect, useState } from 'react';
import { fetchInvitation } from '../lib/api';
import { deepMerge } from '../lib/merge';
import { getTemplate, TEMPLATES } from '../templates';
import type { InvitationConfig } from '../lib/types';
import { InvitationRenderer } from './InvitationRenderer';
import { Loading, Message, NotFound } from './StatusPages';

export function InvitationPage({ slug }: { slug: string }) {
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'ready'; config: InvitationConfig } | { kind: 'missing' } | { kind: 'error' }
  >({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    fetchInvitation(slug)
      .then((saved) => {
        if (cancelled) return;
        const template = getTemplate(saved.template) ?? TEMPLATES[0];
        // Anything the customer did not set falls back to the template's own defaults
        const config = deepMerge(template.defaults, saved);
        config.slug = slug;
        setState({ kind: 'ready', config });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        console.error(err);
        setState({ kind: /not found/i.test(err.message) ? 'missing' : 'error' });
      });
    return () => { cancelled = true; };
  }, [slug]);

  if (state.kind === 'loading') return <Loading />;
  if (state.kind === 'missing') return <NotFound />;
  if (state.kind === 'error') {
    return <Message title="Please try again" text="We couldn't open this invitation right now. Check your internet connection and refresh the page." />;
  }
  if (state.config.status === 'disabled') {
    return <Message title="Invitation unavailable" text="This invitation is not available at the moment." />;
  }
  return <InvitationRenderer config={state.config} />;
}

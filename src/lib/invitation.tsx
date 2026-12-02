import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { InvitationConfig } from './types';
import { dateFormats } from './date';

interface InvitationContextValue {
  config: InvitationConfig;
  /** true inside the admin preview / demo pages: RSVPs & wishes are not saved */
  preview: boolean;
  guest: { prefix: string; name: string } | null;
}

const InvitationContext = createContext<InvitationContextValue | null>(null);

export function InvitationProvider({ config, preview = false, children }: { config: InvitationConfig; preview?: boolean; children: ReactNode }) {
  const value = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const name = params.get('name')?.trim();
    return { config, preview, guest: name ? { prefix: params.get('prefix')?.trim() ?? '', name } : null };
  }, [config, preview]);
  return <InvitationContext.Provider value={value}>{children}</InvitationContext.Provider>;
}

export function useInvitation() {
  const ctx = useContext(InvitationContext);
  if (!ctx) throw new Error('useInvitation must be used inside <InvitationProvider>');
  const { config } = ctx;
  const [first, second] = config.namesOrder === 'groom-first'
    ? [config.groom.name, config.bride.name]
    : [config.bride.name, config.groom.name];
  return {
    ...ctx,
    names: { first, second, both: `${first} & ${second}` },
    dates: dateFormats(config.dateTime),
    /** Replace {venue}, {city}, {bride}, {groom} inside editable texts */
    fill: (text: string) =>
      text
        .replaceAll('{venue}', config.venue.name)
        .replaceAll('{city}', config.venue.city)
        .replaceAll('{bride}', config.bride.name)
        .replaceAll('{groom}', config.groom.name),
  };
}

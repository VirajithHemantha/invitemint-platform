import { useEffect, useRef, useState } from 'react';
import type { InvitationConfig } from '../lib/types';
import { InvitationRenderer } from './InvitationRenderer';
import { Loading } from './StatusPages';

export interface PreviewMessage {
  type: 'invitemint-preview';
  config: InvitationConfig;
  skipEnvelope: boolean;
  /** set once to play the envelope animation again */
  replay?: boolean;
}

/** Shown inside the admin panel's iframe. The admin form sends the (unsaved) config with postMessage. */
export function PreviewPage() {
  const [data, setData] = useState<PreviewMessage | null>(null);
  const [version, setVersion] = useState(0);
  const lastSkip = useRef<boolean | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as PreviewMessage;
      if (msg?.type !== 'invitemint-preview') return;
      // Re-mount (replay the envelope) only when the envelope switch changes or a replay is asked for
      if (lastSkip.current !== null && (lastSkip.current !== msg.skipEnvelope || msg.replay)) setVersion((v) => v + 1);
      lastSkip.current = msg.skipEnvelope;
      setData(msg);
    };
    window.addEventListener('message', onMessage);
    window.parent?.postMessage({ type: 'invitemint-preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (!data) return <Loading />;
  return <InvitationRenderer key={version} config={data.config} preview skipEnvelope={data.skipEnvelope} />;
}

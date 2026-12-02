import { Suspense, useEffect } from 'react';
import { getTemplate, TEMPLATES } from '../templates';
import { InvitationProvider } from '../lib/invitation';
import { applyCustomCss, applyTheme } from '../lib/theme';
import type { InvitationConfig } from '../lib/types';
import { Loading } from './StatusPages';

export function InvitationRenderer({ config, preview = false, skipEnvelope = false }: {
  config: InvitationConfig;
  preview?: boolean;
  skipEnvelope?: boolean;
}) {
  const template = getTemplate(config.template) ?? TEMPLATES[0];

  useEffect(() => {
    applyTheme(config);
    applyCustomCss(config.customCss);
  }, [config]);

  useEffect(() => {
    if (!preview) document.title = `${config.bride.name} & ${config.groom.name} – Wedding Invitation`;
  }, [config.bride.name, config.groom.name, preview]);

  const Component = template.Component;
  return (
    <InvitationProvider config={config} preview={preview}>
      <div className="invitation">
        <Suspense fallback={<Loading />}>
          <Component skipEnvelope={skipEnvelope} />
        </Suspense>
      </div>
    </InvitationProvider>
  );
}

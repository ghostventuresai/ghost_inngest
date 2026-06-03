import { Header } from '@inngest/components/Header/Header';
import { ClientOnly, createFileRoute } from '@tanstack/react-router';

import NotFound from '@/components/Error/NotFound';
import { useBooleanFlag } from '@/components/FeatureFlags/hooks';
import { SessionRuns } from '@/components/Sessions/SessionRuns';
import { pathCreator } from '@/utils/urls';

export const Route = createFileRoute(
  '/_authed/env/$envSlug/sessions/$identifier/$sessionValue/',
)({ component: SessionDetailPage });

function SessionDetailPage() {
  const { envSlug, identifier, sessionValue } = Route.useParams();
  const sessionsEnabled = useBooleanFlag('sessions-ui');
  const name = decodeURIComponent(identifier);
  const value = decodeURIComponent(sessionValue);

  if (sessionsEnabled.isReady && !sessionsEnabled.value) {
    return <NotFound />;
  }

  return (
    <>
      <Header
        breadcrumb={[
          { text: 'Sessions', href: pathCreator.sessions({ envSlug }) },
          {
            text: name,
            href: pathCreator.sessions({ envSlug, identifier: name }),
          },
          { text: value },
        ]}
      />
      <ClientOnly>
        <SessionRuns envSlug={envSlug} identifier={name} value={value} />
      </ClientOnly>
    </>
  );
}

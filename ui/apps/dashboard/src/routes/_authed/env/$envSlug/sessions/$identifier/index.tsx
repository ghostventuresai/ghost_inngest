import { useMemo } from 'react';
import { Header } from '@inngest/components/Header/Header';
import { SessionResults } from '@inngest/components/Sessions/SessionResults';
import { ClientOnly, createFileRoute } from '@tanstack/react-router';

import NotFound from '@/components/Error/NotFound';
import { useBooleanFlag } from '@/components/FeatureFlags/hooks';
import { SessionsInfo } from '@/components/Sessions/SessionsInfo';
import { useSessions } from '@/components/Sessions/useSessions';
import { pathCreator } from '@/utils/urls';

type SessionsResultsSearchParams = {
  last?: string;
  start?: string;
  end?: string;
};

export const Route = createFileRoute(
  '/_authed/env/$envSlug/sessions/$identifier/',
)({
  component: SessionResultsPage,
  validateSearch: (
    search: Record<string, unknown>,
  ): SessionsResultsSearchParams => ({
    last: typeof search?.last === 'string' ? search.last : undefined,
    start: typeof search?.start === 'string' ? search.start : undefined,
    end: typeof search?.end === 'string' ? search.end : undefined,
  }),
});

function SessionResultsPage() {
  const { envSlug, identifier } = Route.useParams();
  const { last, start, end } = Route.useSearch();
  const navigate = Route.useNavigate();
  const getSessions = useSessions();
  const sessionsEnabled = useBooleanFlag('sessions-ui');
  const decodedIdentifier = decodeURIComponent(identifier);

  const internalPathCreator = useMemo(
    () => ({
      session: (params: { identifier: string; value: string }) =>
        pathCreator.session({
          envSlug,
          identifier: params.identifier,
          value: params.value,
        }),
      function: (params: { functionSlug: string }) =>
        pathCreator.function({ envSlug, functionSlug: params.functionSlug }),
    }),
    [envSlug],
  );

  if (sessionsEnabled.isReady && !sessionsEnabled.value) {
    return <NotFound />;
  }

  return (
    <>
      <Header
        breadcrumb={[
          { text: 'Sessions', href: pathCreator.sessions({ envSlug }) },
          { text: decodedIdentifier },
        ]}
        infoIcon={<SessionsInfo />}
      />
      <ClientOnly>
        <SessionResults
          identifier={decodedIdentifier}
          last={last}
          start={start}
          end={end}
          pathCreator={internalPathCreator}
          getSessions={getSessions}
          onEditSearch={() =>
            navigate({ to: pathCreator.sessions({ envSlug }) })
          }
        />
      </ClientOnly>
    </>
  );
}

import { useQuery } from '@tanstack/react-query';
import { useClient } from 'urql';

import { useEnvironment } from '@/components/Environments/environment-context';
import { graphql } from '@/gql';

export type SessionRun = {
  id: string;
  functionSlug: string;
  eventName: string | null;
  status: string;
  queuedAt: string;
  startedAt: string | null;
  endedAt: string | null;
};

const sessionRunsQuery = graphql(`
  query SessionRuns(
    $workspaceID: ID!
    $identifier: String!
    $value: String!
    $timeRange: TimeRangeInput
  ) {
    sessionRuns(
      workspaceID: $workspaceID
      identifier: $identifier
      value: $value
      timeRange: $timeRange
    ) {
      id
      functionSlug
      eventName
      status
      queuedAt
      startedAt
      endedAt
    }
  }
`);

const DEFAULT_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;

export function useSessionRuns({
  identifier,
  value,
}: {
  identifier: string;
  value: string;
}) {
  const client = useClient();
  const envID = useEnvironment().id;

  return useQuery({
    queryKey: ['session-runs', envID, identifier, value],
    queryFn: async (): Promise<SessionRun[]> => {
      const now = new Date();
      const from = new Date(now.getTime() - DEFAULT_LOOKBACK_MS);

      const result = await client
        .query(
          sessionRunsQuery,
          {
            workspaceID: envID,
            identifier,
            value,
            timeRange: { from: from.toISOString(), to: now.toISOString() },
          },
          { requestPolicy: 'network-only' },
        )
        .toPromise();

      if (result.error) throw result.error;

      return (result.data?.sessionRuns ?? []).map((r) => ({
        id: r.id,
        functionSlug: r.functionSlug,
        eventName: r.eventName ?? null,
        status: r.status,
        queuedAt: r.queuedAt,
        startedAt: r.startedAt ?? null,
        endedAt: r.endedAt ?? null,
      }));
    },
  });
}

import { useCallback } from 'react';
import { type PageInfo } from '@inngest/components/types/function';
import { type Session } from '@inngest/components/types/session';
import { useClient } from 'urql';

import { useEnvironment } from '@/components/Environments/environment-context';
import { graphql } from '@/gql';

const sessionsQuery = graphql(`
  query Sessions(
    $workspaceID: ID!
    $identifier: String!
    $timeRange: TimeRangeInput
  ) {
    sessions(
      workspaceID: $workspaceID
      identifier: $identifier
      timeRange: $timeRange
    ) {
      identifier
      value
      runCount
      failedRunCount
      failureRate
      lastActiveAt
      functions {
        slug
        name
      }
    }
  }
`);

type GetSessionsParams = {
  identifier: string;
  cursor: number | null;
  startTime: string;
  endTime: string;
};

export function useSessions() {
  const client = useClient();
  const envID = useEnvironment().id;

  return useCallback(
    async (
      params: GetSessionsParams,
    ): Promise<{ sessions: Session[]; pageInfo: PageInfo }> => {
      const { identifier, startTime, endTime } = params;

      const result = await client
        .query(
          sessionsQuery,
          {
            workspaceID: envID,
            identifier,
            timeRange: { from: startTime, to: endTime },
          },
          { requestPolicy: 'network-only' },
        )
        .toPromise();

      if (result.error) throw result.error;

      const sessions: Session[] = (result.data?.sessions ?? []).map((s) => ({
        identifier: s.identifier,
        value: s.value,
        runCount: s.runCount,
        failedRunCount: s.failedRunCount,
        failureRate: s.failureRate,
        lastActiveAt: s.lastActiveAt,
        functions: s.functions,
      }));

      return { sessions, pageInfo: { currentPage: 1, totalPages: 1 } };
    },
    [client, envID],
  );
}

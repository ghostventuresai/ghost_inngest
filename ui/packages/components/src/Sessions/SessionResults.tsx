import { useCallback, useMemo, useRef } from 'react';
import { Button } from '@inngest/components/Button';
import { ErrorCard } from '@inngest/components/Error/ErrorCard';
import { TimeFilter } from '@inngest/components/Filter/TimeFilter';
import { InfiniteScrollTrigger } from '@inngest/components/InfiniteScrollTrigger/InfiniteScrollTrigger';
import { Table, TableBlankState } from '@inngest/components/Table';
import { useCalculatedStartTime } from '@inngest/components/hooks/useCalculatedStartTime';
import { useBatchedSearchParams } from '@inngest/components/hooks/useSearchParams';
import { SessionsIcon } from '@inngest/components/icons/sections/Sessions';
import { type PageInfo } from '@inngest/components/types/function';
import { type Session } from '@inngest/components/types/session';
import { durationToString, parseDuration } from '@inngest/components/utils/date';
import { RiExternalLinkLine } from '@remixicon/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useNavigate, type LinkComponentProps } from '@tanstack/react-router';

import type { RangeChangeProps } from '../DatePicker/RangePicker';
import { useColumns } from './columns';

const DEFAULT_RANGE = '7d';
const MAX_RANGE_DAYS = 30;
const DOCS_URL = 'https://www.inngest.com/docs';

type SessionResultsProps = {
  identifier: string;
  last?: string;
  start?: string;
  end?: string;
  pathCreator: {
    session: (params: { identifier: string; value: string }) => LinkComponentProps['to'];
    function: (params: { functionSlug: string }) => LinkComponentProps['to'];
  };
  getSessions: (params: {
    identifier: string;
    cursor: number | null;
    startTime: string;
    endTime: string;
  }) => Promise<{ sessions: Session[]; pageInfo: PageInfo }>;
  onEditSearch: () => void;
};

export function SessionResults({
  identifier,
  last,
  start,
  end,
  pathCreator,
  getSessions,
  onEditSearch,
}: SessionResultsProps) {
  const navigate = useNavigate();
  const columns = useColumns({ pathCreator });
  const containerRef = useRef<HTMLDivElement>(null);

  const batchUpdate = useBatchedSearchParams();

  const calculatedStartTime = useCalculatedStartTime({
    lastDays: last,
    startTime: start,
    defaultTime: DEFAULT_RANGE,
  });
  const startTime = calculatedStartTime.toISOString();
  const endTime = useMemo(() => (end ? new Date(end) : new Date()).toISOString(), [end]);

  const onDaysChange = useCallback(
    (value: RangeChangeProps) => {
      if (value.type === 'relative') {
        batchUpdate({
          last: durationToString(value.duration),
          start: null,
          end: null,
        });
      } else {
        batchUpdate({
          last: null,
          start: value.start.toISOString(),
          end: value.end.toISOString(),
        });
      }
    },
    [batchUpdate]
  );

  const {
    data,
    error,
    isPending,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['sessions', { identifier, startTime, endTime }],
    queryFn: ({ pageParam = 1 }: { pageParam: number }) =>
      getSessions({ identifier, cursor: pageParam, startTime, endTime }),
    refetchOnWindowFocus: false,
    getNextPageParam: (lastPage) => {
      const { currentPage, totalPages } = lastPage.pageInfo;
      if (typeof totalPages === 'number' && currentPage < totalPages) {
        return currentPage + 1;
      }
    },
    initialPageParam: 1,
  });

  const sessions = useMemo(() => data?.pages.flatMap((page) => page.sessions) ?? [], [data]);

  return (
    <div className="bg-canvasBase text-basis flex flex-1 flex-col overflow-hidden focus-visible:outline-none">
      <div className="flex flex-col gap-4 px-3 pb-3 pt-6">
        <h1 className="text-basis text-xl font-medium">{identifier} Results</h1>
        <TimeFilter
          daysAgoMax={MAX_RANGE_DAYS}
          onDaysChange={onDaysChange}
          defaultValue={
            last
              ? { type: 'relative', duration: parseDuration(last) }
              : start && end
              ? {
                  type: 'absolute',
                  start: new Date(start),
                  end: new Date(end),
                }
              : { type: 'relative', duration: parseDuration(DEFAULT_RANGE) }
          }
        />
      </div>
      <div className="flex-1 overflow-y-auto" ref={containerRef}>
        {error ? (
          <ErrorCard error={error} reset={() => refetch()} />
        ) : (
          <>
            <Table
              columns={columns}
              data={sessions}
              isLoading={isPending || (isFetching && !isFetchingNextPage)}
              blankState={
                <TableBlankState
                  icon={<SessionsIcon />}
                  title={`No sessions found for "${identifier}"`}
                  actions={
                    <>
                      <Button appearance="outlined" label="Edit search" onClick={onEditSearch} />
                      <Button
                        label="Go to docs"
                        href={DOCS_URL}
                        target="_blank"
                        icon={<RiExternalLinkLine />}
                        iconSide="left"
                      />
                    </>
                  }
                />
              }
              onRowClick={(row) =>
                navigate({
                  to: pathCreator.session({
                    identifier: row.original.identifier,
                    value: row.original.value,
                  }),
                })
              }
              getRowHref={(row) =>
                pathCreator.session({
                  identifier: row.original.identifier,
                  value: row.original.value,
                })
              }
            />
            <InfiniteScrollTrigger
              onIntersect={fetchNextPage}
              hasMore={hasNextPage ?? false}
              isLoading={isFetching || isFetchingNextPage}
              root={containerRef.current}
            />
          </>
        )}
      </div>
    </div>
  );
}

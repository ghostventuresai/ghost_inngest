import { useMemo } from 'react';
import { ErrorCard } from '@inngest/components/Error/ErrorCard';
import { Table, TableBlankState, TextCell } from '@inngest/components/Table';
import { Time } from '@inngest/components/Time';
import { SessionsIcon } from '@inngest/components/icons/sections/Sessions';
import { useNavigate } from '@tanstack/react-router';
import { createColumnHelper } from '@tanstack/react-table';

import { pathCreator } from '@/utils/urls';
import { type SessionRun, useSessionRuns } from './useSessionRuns';

const columnHelper = createColumnHelper<SessionRun>();

function durationLabel(run: SessionRun): string {
  if (!run.startedAt) {
    return '-';
  }
  const end = run.endedAt ? new Date(run.endedAt) : new Date();
  const ms = end.getTime() - new Date(run.startedAt).getTime();
  if (ms < 1000) {
    return `${ms}ms`;
  }
  const seconds = ms / 1000;
  if (seconds < 60) {
    return `${seconds.toFixed(1)}s`;
  }
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${Math.round(seconds % 60)}s`;
}

export function SessionRuns({
  envSlug,
  identifier,
  value,
}: {
  envSlug: string;
  identifier: string;
  value: string;
}) {
  const navigate = useNavigate();
  const {
    data: runs = [],
    isPending,
    error,
    refetch,
  } = useSessionRuns({
    identifier,
    value,
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor('status', {
        header: 'Status',
        enableSorting: false,
        cell: (info) => <TextCell>{info.getValue()}</TextCell>,
      }),
      columnHelper.accessor('functionSlug', {
        header: 'Function',
        enableSorting: false,
        cell: (info) => (
          <TextCell>
            <span className="font-mono">{info.getValue()}</span>
          </TextCell>
        ),
      }),
      columnHelper.accessor('eventName', {
        header: 'Event',
        enableSorting: false,
        cell: (info) => <TextCell>{info.getValue() ?? '-'}</TextCell>,
      }),
      columnHelper.accessor('queuedAt', {
        header: 'Queued',
        enableSorting: false,
        cell: (info) => <Time value={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'duration',
        header: 'Duration',
        cell: ({ row }) => <TextCell>{durationLabel(row.original)}</TextCell>,
      }),
    ],
    [],
  );

  if (error) {
    return <ErrorCard error={error} reset={() => refetch()} />;
  }

  return (
    <Table
      columns={columns}
      data={runs}
      isLoading={isPending}
      blankState={
        <TableBlankState
          icon={<SessionsIcon />}
          title={`No runs found for ${value}`}
          actions={null}
        />
      }
      onRowClick={(row) =>
        navigate({
          to: pathCreator.runPopout({ envSlug, runID: row.original.id }),
        })
      }
      getRowHref={(row) =>
        pathCreator.runPopout({ envSlug, runID: row.original.id })
      }
    />
  );
}

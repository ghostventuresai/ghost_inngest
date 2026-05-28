export type SessionFunction = {
  slug: string;
  name: string;
};

export type Session = {
  identifier: string;
  value: string;
  runCount: number;
  failedRunCount: number;
  failureRate: number;
  lastActiveAt: string;
  functions: SessionFunction[];
};

import { CheckStatus } from '@prisma/client';

export type CheckOutcomeInput = {
  expectedStatusCode: number;
  httpStatusCode?: number | null;
  latencyMs?: number | null;
  errorMessage?: string | null;
};

export function classifyCheckResult(input: CheckOutcomeInput): CheckStatus {
  if (input.errorMessage) {
    return CheckStatus.DOWN;
  }

  return input.httpStatusCode === input.expectedStatusCode
    ? CheckStatus.UP
    : CheckStatus.DOWN;
}

export type RecentCheck = {
  status: CheckStatus;
};

export function shouldCreateAlertFromRecentChecks(
  recentChecks: RecentCheck[],
): boolean {
  return (
    recentChecks.length >= 2 &&
    recentChecks[0].status === CheckStatus.DOWN &&
    recentChecks[1].status === CheckStatus.DOWN
  );
}

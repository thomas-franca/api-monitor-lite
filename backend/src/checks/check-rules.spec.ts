import { CheckStatus } from '@prisma/client';
import {
  classifyCheckResult,
  shouldCreateAlertFromRecentChecks,
} from './check-rules';

describe('check rules', () => {
  it('classifies matching status as up', () => {
    expect(
      classifyCheckResult({ expectedStatusCode: 200, httpStatusCode: 200 }),
    ).toBe(CheckStatus.UP);
  });

  it('classifies errors and status mismatches as down', () => {
    expect(
      classifyCheckResult({ expectedStatusCode: 200, httpStatusCode: 500 }),
    ).toBe(CheckStatus.DOWN);
    expect(
      classifyCheckResult({
        expectedStatusCode: 200,
        errorMessage: 'Request timed out',
      }),
    ).toBe(CheckStatus.DOWN);
  });

  it('creates alerts only after two consecutive failures', () => {
    expect(
      shouldCreateAlertFromRecentChecks([
        { status: CheckStatus.DOWN },
        { status: CheckStatus.DOWN },
      ]),
    ).toBe(true);
    expect(
      shouldCreateAlertFromRecentChecks([
        { status: CheckStatus.DOWN },
        { status: CheckStatus.UP },
      ]),
    ).toBe(false);
  });
});

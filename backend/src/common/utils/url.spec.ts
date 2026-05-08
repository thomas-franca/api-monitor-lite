import { isValidMonitorUrl } from './url';

describe('isValidMonitorUrl', () => {
  it('accepts http and https URLs', () => {
    expect(isValidMonitorUrl('https://example.com')).toBe(true);
    expect(isValidMonitorUrl('http://localhost:3000/health')).toBe(true);
  });

  it('rejects non-http URLs and malformed values', () => {
    expect(isValidMonitorUrl('ftp://example.com')).toBe(false);
    expect(isValidMonitorUrl('not-a-url')).toBe(false);
  });
});

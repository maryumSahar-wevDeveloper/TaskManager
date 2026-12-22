import { describe, it, expect } from 'vitest';

describe('CI Pipeline Failure Testing', () => {
  it('should intentionally fail', () => {
    expect(1 + 1).toBe(2);
  });
});
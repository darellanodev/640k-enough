import { describe, expect, it } from 'vitest';
import { validateTierPatterns } from '../src/modes/classic/TierGrid.js';

describe('tier ASCII patterns', () => {
  it('has uniform rows and exact active positions', () => {
    expect(validateTierPatterns('cell')).toBe(true);
    expect(validateTierPatterns('chip')).toBe(true);
    expect(validateTierPatterns('bank')).toBe(true);
  });
});

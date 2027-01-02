import { describe, expect, it } from 'vitest';
import * as classicConfig from '../src/modes/classic/config.js';
import * as sharedConfig from '../src/shared/config.js';

describe('debug flag', () => {
  it('uses one flag that follows the build mode', () => {
    expect(classicConfig.DEBUG_MODE).toBe(import.meta.env.DEV);
    expect('DEBUG_MODE' in sharedConfig).toBe(false);
  });
});

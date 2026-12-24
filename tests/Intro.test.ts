import { describe, expect, it } from 'vitest';
import { frameFor, speaksFor } from '../src/modes/classic/Intro.js';

describe('intro portrait frames', () => {
  it('uses all four frames from the eyes and mouth states', () => {
    expect(frameFor('open', 'closed')).toBe('idle_closed');
    expect(frameFor('open', 'open')).toBe('talk_open');
    expect(frameFor('closed', 'closed')).toBe('blink_closed');
    expect(frameFor('closed', 'open')).toBe('blink_open');
  });
});

describe('intro voice characters', () => {
  it('speaks only for visible, non-space characters', () => {
    expect(speaksFor(' ')).toBe(false);
    expect(speaksFor('\n')).toBe(false);
    expect(speaksFor('a')).toBe(true);
    expect(speaksFor('7')).toBe(true);
    expect(speaksFor('!')).toBe(true);
  });
});

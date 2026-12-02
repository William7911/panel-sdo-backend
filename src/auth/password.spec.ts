import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.js';

describe('password helpers', () => {
  it('hashes with a unique salt and verifies the plain value', () => {
    const first = hashPassword('Secreta123!');
    const second = hashPassword('Secreta123!');
    expect(first).not.toBe(second);
    expect(first.startsWith('scrypt:')).toBe(true);
    expect(verifyPassword('Secreta123!', first)).toBe(true);
  });

  it('rejects wrong passwords and malformed hashes', () => {
    const hash = hashPassword('Secreta123!');
    expect(verifyPassword('otra', hash)).toBe(false);
    expect(verifyPassword('Secreta123!', 'plain-text')).toBe(false);
  });
});

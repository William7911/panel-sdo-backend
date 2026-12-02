import { describe, expect, it } from 'vitest';
import { TokenService } from './token.service.js';

describe('TokenService', () => {
  const tokens = new TokenService();

  it('signs and verifies a subject', () => {
    const token = tokens.sign('usr_1');
    const payload = tokens.verify(token);
    expect(payload?.sub).toBe('usr_1');
  });

  it('rejects tampered and malformed tokens', () => {
    const token = tokens.sign('usr_1');
    expect(tokens.verify(`${token}x`)).toBeNull();
    expect(tokens.verify('no-es-un-jwt')).toBeNull();
  });

  it('rejects a token signed with another secret', () => {
    const previous = process.env.JWT_SECRET;
    process.env.JWT_SECRET = 'otro-secreto';
    const foreign = new TokenService().sign('usr_1');
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
    expect(tokens.verify(foreign)).toBeNull();
  });
});

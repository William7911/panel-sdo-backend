import { Injectable, Logger } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_TTL_SECONDS = 8 * 60 * 60;
const DEV_SECRET = 'sdo-dashboard-dev-secret-change-me';

interface TokenPayload {
  sub: string;
  iat: number;
  exp: number;
}

/**
 * Minimal HS256 JWT implementation on top of node:crypto.
 * No external dependency so the template runs offline; swap for
 * `@nestjs/authentication`/`jose` when you add refresh tokens or SSO.
 */
@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);
  private readonly secret: string;

  constructor() {
    this.secret = process.env.JWT_SECRET ?? DEV_SECRET;
    if (!process.env.JWT_SECRET) {
      this.logger.warn(
        'JWT_SECRET no está definido: usando el secreto de desarrollo. Configúralo antes de desplegar.',
      );
    }
  }

  sign(subject: string): string {
    const now = Math.floor(Date.now() / 1000);
    const header = this.encode({ alg: 'HS256', typ: 'JWT' });
    const payload = this.encode({
      sub: subject,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    } satisfies TokenPayload);
    const signature = this.hmac(`${header}.${payload}`);
    return `${header}.${payload}.${signature}`;
  }

  verify(token: string): TokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expected = this.hmac(`${header}.${payload}`);
    const actual = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);
    if (
      actual.length !== expectedBuffer.length ||
      !timingSafeEqual(actual, expectedBuffer)
    ) {
      return null;
    }
    try {
      const decoded = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8'),
      ) as TokenPayload;
      if (!decoded.sub || typeof decoded.exp !== 'number') return null;
      if (decoded.exp <= Math.floor(Date.now() / 1000)) return null;
      return decoded;
    } catch {
      return null;
    }
  }

  private encode(value: object): string {
    return Buffer.from(JSON.stringify(value)).toString('base64url');
  }

  private hmac(input: string): string {
    return createHmac('sha256', this.secret).update(input).digest('base64url');
  }
}

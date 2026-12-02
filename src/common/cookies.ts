import type { CookieOptions } from 'express';

/** Name of the httpOnly cookie that carries the JWT. */
export const AUTH_COOKIE = 'sdo_token';

/** Reads a single cookie from the raw `Cookie` header (no extra dependency). */
export function readCookie(
  header: string | undefined,
  name: string,
): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export function authCookieOptions(): CookieOptions {
  const secure =
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : process.env.NODE_ENV === 'production';

  const sameSiteEnv = process.env.COOKIE_SAME_SITE;
  const sameSite: CookieOptions['sameSite'] =
    sameSiteEnv === 'strict' || sameSiteEnv === 'none' || sameSiteEnv === 'lax'
      ? sameSiteEnv
      : 'lax';

  return {
    httpOnly: true,
    sameSite,
    secure,
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  };
}

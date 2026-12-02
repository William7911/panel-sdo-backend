/**
 * SDO (Service Data Objects) envelope helpers.
 *
 * Every endpoint in this API answers with the same shape:
 *   - single resource: `{ data: T }`
 *   - collection:      `{ data: T[], meta: { total, page, pageSize, totalPages } }`
 *
 * Controllers never return ORM/entity records directly: they map to SDO types
 * (see `*.types.ts` in each feature) so internal fields such as `passwordHash`
 * never leave the server.
 */
export interface SdoMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SdoResponse<T> {
  data: T;
}

export interface SdoCollection<T> {
  data: T[];
  meta: SdoMeta;
}

export function sdo<T>(data: T): SdoResponse<T> {
  return { data };
}

export function sdoCollection<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
): SdoCollection<T> {
  return {
    data,
    meta: {
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/** Slices a full list for in-memory pagination. */
export function paginate<T>(items: T[], page: number, pageSize: number) {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
  };
}

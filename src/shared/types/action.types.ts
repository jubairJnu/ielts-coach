/** Messages keyed by dotted field path; "root" holds form-level messages. */
export type ActionErrors = Record<string, string[]>;

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: ActionErrors };

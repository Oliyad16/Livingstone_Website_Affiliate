import { NextResponse } from "next/server";
import { ZodError, ZodSchema } from "zod";

/**
 * Centralized request-body parser. Use from any route handler:
 *
 *   const parsed = await parseJson(request, MySchema);
 *   if (!parsed.ok) return parsed.response;
 *   const data = parsed.data; // typed
 *
 * The 400 response body is always:
 *   { error: "Invalid request body", issues: ZodIssue[] }
 *
 * so client code can render per-field errors uniformly.
 */
export type ParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

export async function parseJson<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<ParseResult<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      ),
    };
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Invalid request body",
          issues: serializeZodIssues(result.error),
        },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: result.data };
}

/**
 * Validate an arbitrary unknown value against a schema. Returns either
 * the parsed data or a 400 NextResponse — useful for query params or
 * already-parsed payloads.
 */
export function parseValue<T>(value: unknown, schema: ZodSchema<T>): ParseResult<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Invalid request body",
          issues: serializeZodIssues(result.error),
        },
        { status: 400 }
      ),
    };
  }
  return { ok: true, data: result.data };
}

/**
 * Strip ZodError of internal fields the client doesn't need. Keep
 * `path` (so the UI can highlight the field) and `message`.
 */
function serializeZodIssues(error: ZodError): Array<{ path: (string | number)[]; message: string }> {
  return error.issues.map((issue) => ({
    // ZodIssue["path"] is PropertyKey[] (which includes symbol). Symbols
    // never appear in JSON object keys but the type system doesn't know
    // that — coerce to string for any non-number entries so the wire
    // shape is JSON-friendly.
    path: issue.path.map((p) => (typeof p === "number" ? p : String(p))),
    message: issue.message,
  }));
}

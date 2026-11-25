import { z } from "zod";

export const VALIDATION_FAILED = "Validation failed";

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Wraps a Server Action handler with Zod schema parsing and standardized error handling.
 *
 * @param schema Zod schema to validate inputs against
 * @param handler Async execution function taking validated data
 * @returns Standardized ActionResult with typed data or structured errors
 */
export function createSafeAction<TInput, TOutput>(
  schema: z.ZodSchema<TInput>,
  handler: (input: TInput) => Promise<TOutput>
) {
  return async (input: unknown): Promise<ActionResult<TOutput>> => {
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: VALIDATION_FAILED,
        fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      };
    }
    try {
      const data = await handler(parsed.data);
      return { success: true, data };
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Internal server error";
      return { success: false, error: errorMessage || "Internal server error" };
    }
  };
}

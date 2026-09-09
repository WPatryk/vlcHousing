import { describe, it, expect } from "vitest";
import { z } from "zod";
import { createSafeAction } from "./safe_action";

describe("createSafeAction pipeline", () => {
  const sampleSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    age: z.number().int().positive("Age must be positive"),
    email: z.string().email("Invalid email format").optional(),
  });

  it("successfully parses valid input and returns action result with data", async () => {
    const action = createSafeAction(sampleSchema, async (input) => {
      return {
        greeting: `Hello, ${input.name}!`,
        yearsToHundred: 100 - input.age,
      };
    });

    const result = await action({
      name: "Patryk",
      age: 32,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        greeting: "Hello, Patryk!",
        yearsToHundred: 68,
      });
    }
  });

  it("returns validation failure and structured fieldErrors when input is invalid", async () => {
    const action = createSafeAction(sampleSchema, async (input) => {
      return { processed: input.name };
    });

    const result = await action({
      name: "P",
      age: -5,
      email: "not-an-email",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Validation failed");
      expect(result.fieldErrors).toBeDefined();
      expect(result.fieldErrors?.name).toContain("Name must be at least 2 characters");
      expect(result.fieldErrors?.age).toContain("Age must be positive");
      expect(result.fieldErrors?.email).toContain("Invalid email format");
    }
  });

  it("handles non-object input gracefully with validation errors", async () => {
    const action = createSafeAction(sampleSchema, async (input) => input);

    const result = await action(null);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Validation failed");
      expect(result.fieldErrors).toBeDefined();
    }
  });

  it("catches standard Error exceptions in handler and returns error message", async () => {
    const action = createSafeAction(sampleSchema, async () => {
      throw new Error("Database connection timed out");
    });

    const result = await action({ name: "Marlena", age: 30 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Database connection timed out");
      expect(result.fieldErrors).toBeUndefined();
    }
  });

  it("catches string/unknown thrown exceptions and returns fallback error message", async () => {
    const stringThrowAction = createSafeAction(sampleSchema, async () => {
      throw "Custom string error";
    });

    const resultString = await stringThrowAction({ name: "Patryk", age: 32 });
    expect(resultString.success).toBe(false);
    if (!resultString.success) {
      expect(resultString.error).toBe("Custom string error");
    }

    const objectThrowAction = createSafeAction(sampleSchema, async () => {
      throw { customCode: 500 };
    });

    const resultObject = await objectThrowAction({ name: "Patryk", age: 32 });
    expect(resultObject.success).toBe(false);
    if (!resultObject.success) {
      expect(resultObject.error).toBe("Internal server error");
    }
  });

  it("handles empty error message by falling back to internal server error", async () => {
    const emptyErrorAction = createSafeAction(sampleSchema, async () => {
      throw new Error("");
    });

    const result = await emptyErrorAction({ name: "Patryk", age: 32 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Internal server error");
    }
  });
});

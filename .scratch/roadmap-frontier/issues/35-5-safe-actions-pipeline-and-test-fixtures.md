# Ticket #35.5: Type-Safe Zod Server Action Pipeline & DX Test Fixture Suite

**Module**: `src/lib/actions/` & `tests/fixtures/`  
**Branch**: `feat/ticket-35-5-safe-actions-dx-test-fixtures`  
**Assigned Roles**: Backend Architect, Testing & DX Specialist  
**Skills**: `execute-ticket`, `ponytail`, `cyclomatic-complexity`

---

## 🎯 Context & Objective
Currently, server action handlers and test suites construct mock objects inline without typed schema validation or shared factories.
This ticket introduces:
1. `createSafeAction(schema, handler)` in `src/lib/actions/safe_action.ts` for type-safe Zod validation and standardized `{ success, data, error, fieldErrors }` return types.
2. Centralized typed mock factories in `tests/fixtures/factories.ts` for properties, cargo boxes, tasks, expenses, and profiles.
3. Quality check scripts in `package.json` (`pnpm verify`, `pnpm db:push`, `pnpm db:studio`).

---

## 🏗️ Architectural Specification

### 1. `src/lib/actions/safe_action.ts`
```typescript
import { z } from "zod";

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export function createSafeAction<TInput, TOutput>(
  schema: z.ZodSchema<TInput>,
  handler: (input: TInput) => Promise<TOutput>
) {
  return async (input: unknown): Promise<ActionResult<TOutput>> => {
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }
    try {
      const data = await handler(parsed.data);
      return { success: true, data };
    } catch (err: any) {
      return { success: false, error: err.message || "Internal server error" };
    }
  };
}
```

### 2. `tests/fixtures/factories.ts`
Export typed factory helpers with sensible defaults and partial override parameters:
- `buildMockProperty(overrides?: Partial<Property>): Property`
- `buildMockCargoBox(overrides?: Partial<CargoBox>): CargoBox`
- `buildMockExpense(overrides?: Partial<RelocationExpense>): RelocationExpense`
- `buildMockTask(overrides?: Partial<TimelineTask>): TimelineTask`
- `buildMockProfile(overrides?: Partial<RelocationProfile>): RelocationProfile`
- `buildMockHandoverItem(overrides?: Partial<WarsawInventoryItem>): WarsawInventoryItem`

### 3. `package.json` Scripts
- `"verify": "pnpm lint && pnpm test && pnpm build"`
- `"db:push": "drizzle-kit push"`
- `"db:studio": "drizzle-kit studio"`

---

## ✅ Acceptance Criteria
- [ ] `src/lib/actions/safe_action.ts` implemented with 100% test coverage in `src/lib/actions/safe_action.test.ts`.
- [ ] `tests/fixtures/factories.ts` implemented with unit tests in `tests/fixtures/factories.test.ts`.
- [ ] `package.json` contains `"verify"`, `"db:push"`, and `"db:studio"` scripts.
- [ ] `pnpm test` and `pnpm build` pass with 0 errors.

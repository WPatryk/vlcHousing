"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq, not } from "drizzle-orm";
import { db } from "@/db";
import { todoItems, todos } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { serverNow } from "@/lib/server_clock";
import { nextDueOn, TODO_NOTE_MAX_LENGTH, TODO_OWNERS, TODO_REPEATS, TODO_TITLE_MAX_LENGTH } from "@/lib/todos";

const title = z.string().trim().min(1).max(TODO_TITLE_MAX_LENGTH);
const byId = z.object({ id: z.number().int() });

const todoSchema = z.object({
  title,
  assignedTo: z.enum(TODO_OWNERS),
  dueOn: z.union([z.iso.date(), z.literal("").transform(() => null)]),
  repeat: z.union([z.enum(TODO_REPEATS), z.literal("").transform(() => null)]),
  note: z.string().trim().max(TODO_NOTE_MAX_LENGTH).transform((note) => note || null),
}).refine((todo) => !todo.repeat || todo.dueOn, { path: ["repeat"] })
  .transform((todo) => ({ ...todo, repeatAnchorOn: todo.repeat ? todo.dueOn : null }));

async function signedInPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required to change to-dos.");
  return partner;
}

async function getTodo(id: number) {
  const todo = await db.query.todos.findFirst({ where: eq(todos.id, id) });
  if (!todo) throw new Error("Unknown to-do.");
  return todo;
}

export async function addTodoAction(input: unknown) {
  return createSafeAction(todoSchema, async (values) => {
    const createdBy = await signedInPartner();
    const now = serverNow();
    await db.insert(todos).values({ ...values, createdBy, createdAt: now, updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function editTodoAction(input: unknown) {
  return createSafeAction(z.intersection(todoSchema, byId), async ({ id, ...values }) => {
    await signedInPartner();
    await getTodo(id);
    await db.update(todos).set({ ...values, updatedAt: serverNow() }).where(eq(todos.id, id));
    revalidatePath("/");
  })(input);
}

/** A repeating to-do moves to its next date with its checklist unticked; any other one is done, or undone when already done. */
export async function toggleTodoAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    const todo = await getTodo(id);
    const now = serverNow();
    if (todo.doneAt || !todo.repeat || !todo.dueOn || !todo.repeatAnchorOn) {
      await db.update(todos).set({ doneAt: todo.doneAt ? null : now, updatedAt: now }).where(eq(todos.id, id));
    } else {
      const dueOn = nextDueOn({ dueOn: todo.dueOn, repeat: todo.repeat, repeatAnchorOn: todo.repeatAnchorOn });
      await db.batch([
        db.update(todos).set({ dueOn, updatedAt: now }).where(eq(todos.id, id)),
        db.update(todoItems).set({ isDone: false }).where(eq(todoItems.todoId, id)),
      ]);
    }
    revalidatePath("/");
  })(input);
}

export async function deleteTodoAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.batch([db.delete(todoItems).where(eq(todoItems.todoId, id)), db.delete(todos).where(eq(todos.id, id))]);
    revalidatePath("/");
  })(input);
}

export async function addTodoItemAction(input: unknown) {
  return createSafeAction(z.object({ todoId: z.number().int(), title }), async ({ todoId, title }) => {
    const createdBy = await signedInPartner();
    await getTodo(todoId);
    await db.insert(todoItems).values({ todoId, title, createdBy, createdAt: serverNow() });
    revalidatePath("/");
  })(input);
}

export async function renameTodoItemAction(input: unknown) {
  return createSafeAction(byId.extend({ title }), async ({ id, title }) => {
    await signedInPartner();
    await db.update(todoItems).set({ title }).where(eq(todoItems.id, id));
    revalidatePath("/");
  })(input);
}

export async function toggleTodoItemAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.update(todoItems).set({ isDone: not(todoItems.isDone) }).where(eq(todoItems.id, id));
    revalidatePath("/");
  })(input);
}

export async function deleteTodoItemAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.delete(todoItems).where(eq(todoItems.id, id));
    revalidatePath("/");
  })(input);
}

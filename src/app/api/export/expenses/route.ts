import { NextRequest, NextResponse } from "next/server";
import { client } from "@/db";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { CENTS_PER_EURO } from "@/lib/money/expense_rules";

const HEADER = ["Data", "Grupa", "Podkategoria", "Kwota", "Waluta", "Kto zapłacił", "Notatka", "Wpisane przez", "Źródło"];
const PAID_BY: Record<string, string> = { joint: "Konto wspólne", Patryk: "Patryk", Marlena: "Marlena" };

async function isAuthorized(request: NextRequest): Promise<boolean> {
  if (await verifyCookie(request.cookies.get(AUTH_COOKIE_NAME)?.value)) return true;
  return process.env.NODE_ENV === "development" && !process.env.SESSION_SECRET;
}

const cell = (value: unknown) => {
  const raw = value == null ? "" : String(value);
  // Excel would run typed text starting like a formula, so it is kept as text.
  const text = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
const amount = (cents: number) => (cents / CENTS_PER_EURO).toFixed(2).replace(".", ",");

export async function GET(request: NextRequest) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized. Please log in to export expenses." }, { status: 401 });
  }

  try {
    const categoryJoin = "JOIN money_categories sub ON sub.id = row.category_id JOIN money_categories grp ON grp.id = sub.parent_id";
    const [expenses, history] = await Promise.all([
      client.execute(`SELECT row.spent_on, grp.name AS grp, sub.name AS sub, row.amount_cents, row.paid_by, row.note, row.entered_by
        FROM money_expenses row ${categoryJoin} WHERE row.is_deleted = 0 ORDER BY row.spent_on, row.id`),
      client.execute(`SELECT row.month, grp.name AS grp, sub.name AS sub, row.amount_cents
        FROM money_history row ${categoryJoin} ORDER BY row.month, grp.sort_order, sub.sort_order`),
    ]);
    const lines = [
      HEADER,
      ...expenses.rows.map((row) => [row.spent_on, row.grp, row.sub, amount(Number(row.amount_cents)), "EUR", PAID_BY[String(row.paid_by)], row.note, row.entered_by, "La Casita"]),
      ...history.rows.map((row) => [row.month, row.grp, row.sub, amount(Number(row.amount_cents)), "PLN", "", "", "", "Excel"]),
    ];
    const csv = "﻿" + lines.map((line) => line.map(cell).join(";") + "\r\n").join("");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="la-casita-wydatki-${new Date().toISOString().split("T")[0]}.csv"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Error exporting expenses:", error);
    return NextResponse.json({ error: "Failed to export expenses" }, { status: 500 });
  }
}

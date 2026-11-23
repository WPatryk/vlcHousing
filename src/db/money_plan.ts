import { client } from "@/db";

/** Gives a month without plan rows one row per subcategory, copied from the latest earlier month (0 when none), so later edits to earlier months leave it alone. */
export async function copyPlanForwardIfNeeded(month: string) {
  await client.execute({
    sql: `INSERT INTO money_plan (month, category_id, amount_cents)
      SELECT ?1, category.id, coalesce(earlier.amount_cents, 0) FROM money_categories category
      LEFT JOIN money_plan earlier ON earlier.category_id = category.id
        AND earlier.month = (SELECT max(month) FROM money_plan WHERE month < ?1)
      WHERE category.parent_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM money_plan WHERE month = ?1)
      ON CONFLICT DO NOTHING`,
    args: [month],
  });
}

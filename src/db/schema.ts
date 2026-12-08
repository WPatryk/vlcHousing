import { sqliteTable, text, integer, real, unique, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import { THING_PRIORITIES } from "../lib/shopping/things";
import { PAPER_KINDS } from "../lib/papers/kinds";
import { FILM_VENUES, IDEA_TYPES } from "../lib/ideas";
import { PAYMENT_KINDS } from "../lib/money/contribution_payments";

export const petTransitSteps = sqliteTable("pet_transit_steps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  stepCode: text("step_code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  targetDate: text("target_date"),
  completedDate: text("completed_date"),
  status: text("status").default("pending"), // 'pending' | 'in_progress' | 'completed'
  assignedTo: text("assigned_to").default("Marlena"),
  complianceRule: text("compliance_rule"),
  notes: text("notes"),
  sortOrder: integer("sort_order").default(0),
  daysFromFlight: integer("days_from_flight"),
  updatedAt: text("updated_at").notNull().default(""),
});

export const pets = sqliteTable("pets", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  chipNumber: text("chip_number"),
  chipOn: text("chip_on"),
  rabiesOn: text("rabies_on"),
  rabiesValidUntil: text("rabies_valid_until"),
  isRabiesBooster: integer("is_rabies_booster", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const petTravel = sqliteTable("pet_travel", {
  id: integer("id").primaryKey(),
  flightOn: text("flight_on").notNull(),
  updatedAt: text("updated_at").notNull().default(""),
});

export type PetTransitStep = typeof petTransitSteps.$inferSelect;
export type NewPetTransitStep = typeof petTransitSteps.$inferInsert;
export type Pet = typeof pets.$inferSelect;

export const moneyCategories = sqliteTable("money_categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  parentId: integer("parent_id").references((): AnySQLiteColumn => moneyCategories.id),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull(),
  isHidden: integer("is_hidden", { mode: "boolean" }).notNull().default(false),
});

export const moneyExpenses = sqliteTable("money_expenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  amountCents: integer("amount_cents").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  spentOn: text("spent_on").notNull(),
  note: text("note"),
  paidBy: text("paid_by", { enum: ["joint", "Patryk", "Marlena"] }).notNull(),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  clientRequestId: text("client_request_id").unique(),
  billId: integer("bill_id").references((): AnySQLiteColumn => moneyBills.id),
  billDueOn: text("bill_due_on"),
}, (table) => [uniqueIndex("money_expenses_bill_due").on(table.billId, table.billDueOn)]);

export const moneyBills = sqliteTable("money_bills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  paidBy: text("paid_by", { enum: ["joint", "Patryk", "Marlena"] }).notNull().default("joint"),
  frequency: text("frequency", { enum: ["monthly", "yearly"] }).notNull(),
  dayOfMonth: integer("day_of_month").notNull(),
  month: integer("month"),
  amountCents: integer("amount_cents"),
  startsOn: text("starts_on").notNull(),
  endsOn: text("ends_on"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const moneyExpenseChanges = sqliteTable("money_expense_changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  expenseId: integer("expense_id").notNull().references(() => moneyExpenses.id),
  changedBy: text("changed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  changedAt: text("changed_at").notNull(),
  action: text("action", { enum: ["add", "edit", "delete", "restore"] }).notNull(),
  oldValues: text("old_values"),
  newValues: text("new_values"),
});

export const moneyPlan = sqliteTable("money_plan", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  month: text("month").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  amountCents: integer("amount_cents").notNull(),
}, (table) => [unique().on(table.month, table.categoryId)]);

export const moneyIncomeSetups = sqliteTable("money_income_setups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  person: text("person", { enum: ["Patryk", "Marlena"] }).notNull(),
  validFrom: text("valid_from").notNull(),
  taxForm: text("tax_form", { enum: ["ryczalt", "skala"] }).notNull(),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  ryczaltRatePercent: real("ryczalt_rate_percent"),
  socialZusCents: integer("social_zus_cents").notNull(),
  healthCents: integer("health_cents").notNull(),
}, (table) => [unique().on(table.person, table.validFrom)]);

export const moneyIncomeEntries = sqliteTable("money_income_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  month: text("month").notNull(),
  person: text("person", { enum: ["Patryk", "Marlena"] }).notNull(),
  grossCents: integer("gross_cents").notNull(),
  exchangeRate: real("exchange_rate"),
  costsCents: integer("costs_cents").notNull().default(0),
  socialZusCents: integer("social_zus_cents").notNull().default(0),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  taxPaidCents: integer("tax_paid_cents"),
}, (table) => [unique().on(table.month, table.person)]);

export const moneyIncomeSplit = sqliteTable("money_income_split", {
  id: integer("id").primaryKey(),
  basis: text("basis", { enum: ["average12", "lastMonth"] }).notNull(),
});

export const moneyClosedMonths = sqliteTable("money_closed_months", {
  month: text("month").primaryKey(),
  basis: text("basis", { enum: ["average12", "lastMonth"] }).notNull(),
  monthCount: integer("month_count").notNull(),
  patrykAverageNetCents: integer("patryk_average_net_cents").notNull(),
  marlenaAverageNetCents: integer("marlena_average_net_cents").notNull(),
  patrykShare: real("patryk_share").notNull(),
  marlenaShare: real("marlena_share").notNull(),
  closedBy: text("closed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  closedAt: text("closed_at").notNull(),
});

export const moneyWarsawRent = sqliteTable("money_warsaw_rent", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  validFrom: text("valid_from").notNull().unique(),
  rentCents: integer("rent_cents").notNull(),
  adminFeeCents: integer("admin_fee_cents").notNull(),
  taxRatePercent: real("tax_rate_percent").notNull(),
});

export const moneyOpeningBalance = sqliteTable("money_opening_balance", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  owedOn: text("owed_on").notNull(),
  owedBy: text("owed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  updatedAt: text("updated_at").notNull().default(""),
});

export const moneyPaybacks = sqliteTable("money_paybacks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  paidOn: text("paid_on").notNull(),
  paidBy: text("paid_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency", { enum: ["EUR", "PLN"] }).notNull(),
  note: text("note"),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull(),
  clientRequestId: text("client_request_id").unique(),
  updatedAt: text("updated_at").notNull().default(""),
});

export const moneyHistory = sqliteTable("money_history", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  month: text("month").notNull(),
  categoryId: integer("category_id").notNull().references(() => moneyCategories.id),
  amountCents: integer("amount_cents").notNull(),
}, (table) => [unique().on(table.month, table.categoryId)]);

export const moneySettleChanges = sqliteTable("money_settle_changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["payback", "opening"] }).notNull(),
  rowId: integer("row_id").notNull(),
  changedBy: text("changed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  changedAt: text("changed_at").notNull(),
  action: text("action", { enum: ["add", "edit", "delete", "restore"] }).notNull(),
  oldValues: text("old_values"),
  newValues: text("new_values"),
});

export const moneyJointDebts = sqliteTable("money_joint_debts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["purchase", "repayment"] }).notNull(),
  paidOn: text("paid_on").notNull(),
  person: text("person", { enum: ["Patryk", "Marlena"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  note: text("note"),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull(),
  clientRequestId: text("client_request_id").unique(),
  updatedAt: text("updated_at").notNull(),
});

export const moneyJointDebtChanges = sqliteTable("money_joint_debt_changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  rowId: integer("row_id").notNull(),
  changedBy: text("changed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  changedAt: text("changed_at").notNull(),
  action: text("action", { enum: ["add", "edit", "delete", "restore"] }).notNull(),
  oldValues: text("old_values"),
  newValues: text("new_values"),
});

export const moneyContributionPayments = sqliteTable("money_contribution_payments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  paidOn: text("paid_on").notNull(),
  forMonth: text("for_month").notNull(),
  person: text("person", { enum: ["Patryk", "Marlena"] }).notNull(),
  amountCents: integer("amount_cents").notNull(),
  note: text("note"),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  isDeleted: integer("is_deleted", { mode: "boolean" }).notNull().default(false),
  deletedAt: text("deleted_at"),
  createdAt: text("created_at").notNull(),
  clientRequestId: text("client_request_id").unique(),
  updatedAt: text("updated_at").notNull(),
  kind: text("kind", { enum: PAYMENT_KINDS }).notNull().default("contribution"),
  amountPlnCents: integer("amount_pln_cents"),
  exchangeRate: real("exchange_rate"),
});

export const moneyContributionPaymentChanges = sqliteTable("money_contribution_payment_changes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  rowId: integer("row_id").notNull(),
  changedBy: text("changed_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  changedAt: text("changed_at").notNull(),
  action: text("action", { enum: ["add", "edit", "delete", "restore"] }).notNull(),
  oldValues: text("old_values"),
  newValues: text("new_values"),
});

export const moneyBalanceChecks = sqliteTable("money_balance_checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  checkedOn: text("checked_on").notNull(),
  balanceCents: integer("balance_cents").notNull(),
  paidInCents: integer("paid_in_cents").notNull(),
  enteredBy: text("entered_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const todos = sqliteTable("todos", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  assignedTo: text("assigned_to", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  dueOn: text("due_on"),
  repeat: text("repeat", { enum: ["weekly", "monthly", "yearly"] }),
  repeatAnchorOn: text("repeat_anchor_on"),
  note: text("note"),
  doneAt: text("done_at"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const todoItems = sqliteTable("todo_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  todoId: integer("todo_id").notNull().references(() => todos.id),
  title: text("title").notNull(),
  isDone: integer("is_done", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const papers = sqliteTable("papers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  kind: text("kind", { enum: PAPER_KINDS }),
  assignedTo: text("assigned_to", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  doneAt: text("done_at"),
  deadlineOn: text("deadline_on"),
  appointmentOn: text("appointment_on"),
  appointmentTime: text("appointment_time"),
  appointmentAddress: text("appointment_address"),
  appointmentLink: text("appointment_link"),
  note: text("note"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const paperItems = sqliteTable("paper_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  paperId: integer("paper_id").notNull().references(() => papers.id),
  title: text("title").notNull(),
  isDone: integer("is_done", { mode: "boolean" }).notNull().default(false),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
});

export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  date: text("date").notNull(),
  startTime: text("start_time"),
  assignedTo: text("assigned_to", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  note: text("note"),
  repeat: text("repeat", { enum: ["weekly", "monthly", "yearly"] }),
  reminder: text("reminder", { enum: ["none", "1h", "1d", "7d"] }).notNull().default("1d"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const shoppingItems = sqliteTable("shopping_items", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  amount: text("amount"),
  shop: text("shop"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  boughtAt: text("bought_at"),
  boughtBy: text("bought_by", { enum: ["Patryk", "Marlena"] }),
});
export type ShoppingItem = typeof shoppingItems.$inferSelect;

export const shoppingThings = sqliteTable("shopping_things", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull(),
  link: text("link"),
  priority: text("priority", { enum: THING_PRIORITIES }).notNull(),
  note: text("note"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
  boughtExpenseId: integer("bought_expense_id").references(() => moneyExpenses.id),
});
export type ShoppingThing = typeof shoppingThings.$inferSelect;

export const ideas = sqliteTable("ideas", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  type: text("type", { enum: IDEA_TYPES }).notNull(),
  timing: text("timing"),
  place: text("place"),
  note: text("note"),
  link: text("link"),
  doneOn: text("done_on"),
  plannedOn: text("planned_on"),
  plannedTime: text("planned_time"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export type Idea = typeof ideas.$inferSelect;

export const restaurants = sqliteTable("restaurants", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  cuisine: text("cuisine"),
  area: text("area"),
  price: integer("price"),
  wantedBy: text("wanted_by", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  note: text("note"),
  doneOn: text("done_on"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export type Restaurant = typeof restaurants.$inferSelect;

export const films = sqliteTable("films", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  venue: text("venue", { enum: FILM_VENUES }).notNull(),
  service: text("service"),
  wantedBy: text("wanted_by", { enum: ["Patryk", "Marlena", "Both"] }).notNull(),
  note: text("note"),
  doneOn: text("done_on"),
  createdBy: text("created_by", { enum: ["Patryk", "Marlena"] }).notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export type Film = typeof films.$inferSelect;

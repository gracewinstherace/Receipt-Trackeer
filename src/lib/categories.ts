export const categories = [
  "Food",
  "Coffee",
  "Groceries",
  "Transport",
  "School",
  "Subscriptions",
  "Shopping",
  "Other"
] as const;

export type Category = (typeof categories)[number];

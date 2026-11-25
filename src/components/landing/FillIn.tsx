import React from "react";

// Personal data is never stored in code: an empty value prints as a line to fill in by hand.
export function FillIn({ value, width = "w-32" }: { value?: string | number; width?: string }) {
  if (value !== undefined && value !== "") return <>{value}</>;
  return <span className={`inline-block align-bottom h-[1.4em] max-w-full border-b border-slate-500 ${width}`} />;
}

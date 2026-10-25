import fs from "node:fs";
const p = "src/components/transit/ReplanBanner.tsx";
let s = fs.readFileSync(p, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
s = s.replace(/\r\n/g, "\n");
const must = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a.slice(0, 50)); s = s.replace(a, b); };
must(`  useEffect(() => {
    confirmRef.current?.focus();
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") onCancel(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onCancel]);
`, `  useEffect(() => { confirmRef.current?.focus(); }, []);
`);
must(`<div role="dialog" aria-modal="true" aria-labelledby="replan-confirm-title" className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl">`,
  `<div role="dialog" aria-modal="true" aria-labelledby="replan-confirm-title" onKeyDown={event => { if (event.key === "Escape") onCancel(); }} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-xl">`);
fs.writeFileSync(p, s.replace(/\n/g, eol));

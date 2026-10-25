import fs from "node:fs";
const p = "src/components/CommandCenterApp.tsx";
let s = fs.readFileSync(p, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
s = s.replace(/\r\n/g, "\n");
const a = "  const [isWizardOpen, setIsWizardOpen]";
if (!s.includes(a)) throw new Error("missing");
s = s.replace(a, `  const savedDepartureAt = initialProfile?.departureAt;
  const savedArrivalAt = initialProfile?.arrivalAt;
  useEffect(() => {
    if (savedDepartureAt === undefined || savedArrivalAt === undefined) return;
    setProfile((current) => ({ ...current, departureAt: savedDepartureAt, arrivalAt: savedArrivalAt }));
  }, [savedDepartureAt, savedArrivalAt]);
${a}`);
fs.writeFileSync(p, s.replace(/\n/g, eol));

import fs from "node:fs";
const p = "src/components/transit/TransitHotelVaultCard.tsx";
let s = fs.readFileSync(p, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
s = s.replace(/\r\n/g, "\n");
const must = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a.slice(0, 60)); s = s.replace(a, b); };
must(`import { compareRoute } from "@/lib/calculators/route_comparison";\n`, `import { buildActivePlan } from "@/lib/calculators/trip_workspace";\n`);
must(`  const { heightM, consumptionLPer100Km, fxPlnEur } =
    useContext(TripCostContext);`, `  const { heightM } = useContext(TripCostContext);`);
must(`        const comparison = compareRoute(
          settings,
          settings.activeRouteId,
          { consumptionLPer100Km },
          stays.filter((stay) => stay.status === "locked"),
          fxPlnEur,
        );
        setHotels(
          buildHotelVault({
            ...comparison,
            stays,
            hotelNightRateEur: settings.hotelNightRateEur,
          }),
        );`, `        const { route, plan } = buildActivePlan({ settings, stays });
        setHotels(
          buildHotelVault({
            route,
            plan,
            stays,
            hotelNightRateEur: settings.hotelNightRateEur,
          }),
        );`);
must(`  }, [
    revision,
    selectedPartner,
    labels.loadError,
    consumptionLPer100Km,
    fxPlnEur,
  ]);`, `  }, [revision, selectedPartner, labels.loadError]);`);
fs.writeFileSync(p, s.replace(/\n/g, eol));

import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

/**
 * Warsaw ➔ Valencia Route A European Corridor Emergency & Breakdown Protocol Engine
 * Pure domain calculators for cross-border roadside assistance, GPS beacons, symptom triage, and 24h emergency vet clinics.
 */

export interface CountryBreakdownProtocol {
  countryCode: "PL" | "DE" | "FR" | "ES";
  countryName: string;
  emergencyNumber: string;
  roadsideAssistanceService: string;
  roadsideAssistancePhone: string;
  stepByStepRules: string[];
  safetyMandate: {
    vestRequiredBeforeExit: boolean;
    warningTriangleDistanceMeters: number;
    standBehindGuardrail: boolean;
    useEmergencyCallBoxOnly: boolean;
    specialNotes: string;
  };
  callBoxInstructions?: string;
  authorizedTowOnly: boolean;
}

export interface GpsBeaconPayload {
  lat: number;
  lng: number;
  mapsUrl: string;
  shareText: string;
  whatsappUrl: string;
}

export type EmergencySymptom = "engine_overheating" | "tire_puncture" | "pet_heat_distress" | "electrical_failure";

export interface EmergencyTriageGuide {
  symptom: EmergencySymptom;
  titleEn: string;
  titlePl: string;
  severity: "critical" | "urgent" | "moderate";
  immediateActionEn: string;
  immediateActionPl: string;
  detailedStepsEn: string[];
  detailedStepsPl: string[];
  warningEn: string;
  warningPl: string;
}

export interface EmergencyVetClinic {
  id: string;
  city: string;
  region: string;
  country: "PL" | "DE" | "FR" | "ES";
  name: string;
  address: string;
  phone24h: string;
  lat: number;
  lng: number;
  distanceAlongRouteKm: number;
  speaksEnglish: boolean;
}

const PROTOCOLS_RECORD: Record<"PL" | "DE" | "FR" | "ES", CountryBreakdownProtocol> = {
  PL: {
    countryCode: "PL",
    countryName: "Poland (Autostrada A2)",
    emergencyNumber: "112",
    roadsideAssistanceService: "Autostrada A2 Highway Dispatch Center",
    roadsideAssistancePhone: "+48 61 83 83 112",
    stepByStepRules: [
      "Turn on hazard lights immediately.",
      "Put on reflective safety vests BEFORE stepping out of the vehicle.",
      "Place warning triangle 100 meters behind the car on motorway shoulder.",
      "All passengers and pet must move behind the metal crash barrier immediately.",
      "Call A2 Highway Helpline (+48 61 83 83 112) or 112 with exact kilometer post number.",
    ],
    safetyMandate: {
      vestRequiredBeforeExit: true,
      warningTriangleDistanceMeters: 100,
      standBehindGuardrail: true,
      useEmergencyCallBoxOnly: false,
      specialNotes: "Locate the nearest white kilometer post (słupek pikietażowy) to give exact coordinates.",
    },
    authorizedTowOnly: false,
  },
  DE: {
    countryCode: "DE",
    countryName: "Germany (Autobahn Network A12 / A9 / A6)",
    emergencyNumber: "112",
    roadsideAssistanceService: "ADAC Strassenwacht Assistance",
    roadsideAssistancePhone: "+49 89 22 22 22",
    stepByStepRules: [
      "Steer into the breakdown lane (Standstreifen) or emergency lay-by (Notbucht).",
      "Put on high-vis vests inside car before opening doors.",
      "Exit vehicle from passenger side (right doors) away from traffic flow.",
      "Place warning triangle 150 meters behind the vehicle on Autobahn.",
      "Walk behind the crash barrier to the nearest orange emergency call pillar (Notrufsäule).",
    ],
    safetyMandate: {
      vestRequiredBeforeExit: true,
      warningTriangleDistanceMeters: 150,
      standBehindGuardrail: true,
      useEmergencyCallBoxOnly: false,
      specialNotes: "Autobahn emergency phone pillars (Notrufsäulen) have black arrows on top showing direction to the nearest phone box every 2 km.",
    },
    callBoxInstructions: "Follow arrows on black delineator posts to reach nearest Notrufsäule. Press the red/orange button for breakdown assistance.",
    authorizedTowOnly: false,
  },
  FR: {
    countryCode: "FR",
    countryName: "France (Autoroutes APRR / VINCI A36 / A7 / A9)",
    emergencyNumber: "112",
    roadsideAssistanceService: "APRR / VINCI Autoroutes Dedicated Towing Dispatch",
    roadsideAssistancePhone: "0806 004 004",
    stepByStepRules: [
      "Pull over onto the hard shoulder (Bande d'Arrêt d'Urgence - BAU).",
      "Put on reflective vests before exiting on the RIGHT passenger side.",
      "Move all occupants and dog behind the safety rail immediately (DO NOT stay in vehicle).",
      "Walk behind guardrail to the nearest Orange Emergency Call Box (Borne d'appel d'urgence) every 2 km.",
      "DO NOT call private breakdown services directly; French autoroutes require official certified public tow concessionaires dispatched via the orange call box or APRR SOS app.",
    ],
    safetyMandate: {
      vestRequiredBeforeExit: true,
      warningTriangleDistanceMeters: 100,
      standBehindGuardrail: true,
      useEmergencyCallBoxOnly: true,
      specialNotes: "French Law: On toll autoroutes, only certified recovery operators are authorized to tow. Private insurance tows are prohibited from entering.",
    },
    callBoxInstructions: "Orange Emergency Call Boxes (Bornes Orange) connect directly to highway traffic control with automated location triangulation.",
    authorizedTowOnly: true,
  },
  ES: {
    countryCode: "ES",
    countryName: "Spain (Autopista AP-7 & Autovías A-7 / V-31)",
    emergencyNumber: "112",
    roadsideAssistanceService: "DGT Tráfico & Guardia Civil Roadside Assistance",
    roadsideAssistancePhone: "061",
    stepByStepRules: [
      "Pull off to the right shoulder and activate hazard lights.",
      "Put on reflective vests before stepping out.",
      "If carrying a DGT-approved V-16 luminous beacon light, place it on car roof without leaving vehicle; otherwise place two warning triangles 50m front and back.",
      "Step behind the safety barrier and keep dog on short secure leash.",
      "Dial 112 or Guardia Civil de Tráfico (061) to request assistance.",
    ],
    safetyMandate: {
      vestRequiredBeforeExit: true,
      warningTriangleDistanceMeters: 50,
      standBehindGuardrail: true,
      useEmergencyCallBoxOnly: false,
      specialNotes: "Spain allows DGT V-16 flashing magnetic rooftop beacons as safer alternative to walking along highway.",
    },
    authorizedTowOnly: false,
  },
};

/**
 * Returns the exact roadside breakdown protocol for a given country.
 */
export function getCountryBreakdownProtocol(country: "PL" | "DE" | "FR" | "ES"): CountryBreakdownProtocol {
  return PROTOCOLS_RECORD[country];
}

/**
 * Returns all 4 European corridor country protocols.
 */
export function getAllCountryBreakdownProtocols(): CountryBreakdownProtocol[] {
  return [
    PROTOCOLS_RECORD.PL,
    PROTOCOLS_RECORD.DE,
    PROTOCOLS_RECORD.FR,
    PROTOCOLS_RECORD.ES,
  ];
}

/**
 * Builds a 1-click WhatsApp emergency GPS beacon payload.
 */
export function generateEmergencyGpsBeacon(params: {
  lat: number;
  lng: number;
  messageLang: "pl" | "en" | "es" | "de";
  carPlate?: string;
  emergencyType?: string;
}): GpsBeaconPayload {
  const {
    lat,
    lng,
    messageLang,
    carPlate = "WI 9928X (Volvo V60)",
    emergencyType = "Roadside Assistance Needed",
  } = params;

  const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;

  let shareText = "";
  if (messageLang === "pl") {
    shareText = `🚨 AWARIA W TRASIE (Route A Relocation)\n` +
      `Pojazd: ${carPlate}\n` +
      `Status: ${emergencyType}\n` +
      `Lokalizacja GPS: ${mapsUrl}\n` +
      `Współrzędne: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Wszyscy pasażerowie i pies bezpieczni za barierką.`;
  } else if (messageLang === "es") {
    shareText = `🚨 EMERGENCIA EN RUTA (Route A Relocación)\n` +
      `Vehículo: ${carPlate}\n` +
      `Problema: ${emergencyType}\n` +
      `Ubicación GPS: ${mapsUrl}\n` +
      `Coordenadas: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Todos los pasajeros y perro seguros detrás del quitamiedos.`;
  } else if (messageLang === "de") {
    shareText = `🚨 AUTOBAHN PANNENMELDUNG (Route A)\n` +
      `Fahrzeug: ${carPlate}\n` +
      `Status: ${emergencyType}\n` +
      `GPS-Standort: ${mapsUrl}\n` +
      `Koordinaten: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Personen und Hund hinter der Schutzplanke in Sicherheit.`;
  } else {
    shareText = `🚨 EMERGENCY ROADSIDE BEACON (Route A Transit)\n` +
      `Vehicle: ${carPlate}\n` +
      `Status: ${emergencyType}\n` +
      `GPS Location: ${mapsUrl}\n` +
      `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `All passengers and dog safe behind guardrail.`;
  }

  const encodedText = encodeURIComponent(shareText);
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;

  return {
    lat,
    lng,
    mapsUrl,
    shareText,
    whatsappUrl,
  };
}

/**
 * Returns symptom triage guides for quick emergency response.
 */
export function getSymptomTriageGuides(): EmergencyTriageGuide[] {
  return [
    {
      symptom: "engine_overheating",
      titleEn: "Engine Overheating / Coolant Warning",
      titlePl: "Przegrzanie Silnika / Komunikat Płynu Chłodzącego",
      severity: "critical",
      immediateActionEn: "Turn off AC, turn cabin heating to MAX full blast to vent heat, pull over to nearest rest area.",
      immediateActionPl: "Wyłącz klimatyzację, włącz ogrzewanie kabiny na MAKSIMUM (odbiera ciepło z silnika), zjedź na najbliższy MOP/parking.",
      detailedStepsEn: [
        "DO NOT open the radiator/coolant expansion cap while engine is hot (risk of steam burns).",
        "Wait at least 30-40 minutes for the engine block to cool down.",
        "Check coolant reservoir level and underneath car for leaks.",
        "Top up with distilled water or compatible coolant once cooled.",
      ],
      detailedStepsPl: [
        "NIGDY nie odkręcaj korka zbiorniczka wyrównawczego przy gorącym silniku (ryzyko poparzenia wrzątkiem).",
        "Odczekaj minimum 30-40 minut do ostygnięcia bloku silnika.",
        "Sprawdź poziom płynu i czy pod autem nie ma widocznego wycieku.",
        "Dolej wody destylowanej lub odpowiedniego płynu po ostygnięciu.",
      ],
      warningEn: "Driving with an overheated engine can warp the cylinder head and cause catastrophic engine seizure.",
      warningPl: "Jazda z przegrzanym silnikiem grozi pęknięciem uszczelki pod głowicą i zatarciem jednostki.",
    },
    {
      symptom: "tire_puncture",
      titleEn: "Tire Puncture / TPMS Pressure Drop",
      titlePl: "Przebicie Opony / Spadek Ciśnienia TPMS",
      severity: "urgent",
      immediateActionEn: "Avoid sudden braking, gently ease off accelerator, steer safely onto hard shoulder or next exit.",
      immediateActionPl: "Nie hamuj gwałtownie, zdejmij nogę z gazu, zjedź spokojnie na pas awaryjny lub zjazd.",
      detailedStepsEn: [
        "Park vehicle on flat, solid ground with handbrake engaged and hazard lights on.",
        "If on motorway, DO NOT change tire on the traffic side yourself; call motorway assistance.",
        "If safe at rest area: use 12V compressor and tire sealant kit or space-saver spare tire.",
        "Torque wheel bolts to recommended specification and check tire pressure.",
      ],
      detailedStepsPl: [
        "Zaparkuj na płaskim, twardym podłożu, zaciągnij ręczny i włącz światła awaryjne.",
        "Na autostradzie NIE wymieniaj koła od strony ruchu ulicznego – wezwij służby autostradowe.",
        "Na MOP-ie: użyj zestawu naprawczego z kompresorem 12V lub koła dojazdowego.",
        "Dokręć śruby po przekątnej i sprawdź ciśnienie manometrem.",
      ],
      warningEn: "Never stay in the line of high-speed traffic to change a tire.",
      warningPl: "Nigdy nie stój po stronie pędzących pasów autostrady podczas próby naprawy koła.",
    },
    {
      symptom: "pet_heat_distress",
      titleEn: "Dog Heat Distress & Heatstroke Prevention",
      titlePl: "Udar Cieplny i Stres Termiczny u Psa",
      severity: "critical",
      immediateActionEn: "Immediately stop in shade, offer cool (not icy) water, apply wet towels to paws, groin, and neck.",
      immediateActionPl: "Zatrzymaj pojazd w cieniu, podaj chłodną (nie lodowatą!) wodę, zmocz łapy, pachwiny i kark wilgotnym ręcznikiem.",
      detailedStepsEn: [
        "Turn car AC onto MAX pointed toward pet crate.",
        "Symptoms: excessive heavy panting, dark red gums, lethargy, glassy eyes, vomiting.",
        "DO NOT submerge dog in ice water (can cause fatal circulatory shock).",
        "Locate nearest 24h emergency vet clinic along the route immediately.",
      ],
      detailedStepsPl: [
        "Ustaw klimatyzację w aucie na MAKS nawiewu w kierunku klatki psa.",
        "Objawy udaru: gwałtowne dyszenie, ciemnoczerwone dziąsła, apatia, szkliste oczy, wymioty.",
        "NIE polewaj psa lodowatą wodą (grozi to wstrząsem termicznym i zatrzymaniem krążenia).",
        "Natychmiast skieruj się do najbliższej całodobowej kliniki weterynaryjnej na trasie.",
      ],
      warningEn: "Canine heatstroke is a life-threatening veterinary emergency within 20 minutes.",
      warningPl: "Udar cieplny u psa jest stanem bezpośredniego zagrożenia życia w ciągu kilkunastu minut.",
    },
  ];
}

/**
 * Returns verified 24h emergency veterinary clinics along the Route A corridor.
 */
export function getEmergencyVetClinicsAlongRoute(): EmergencyVetClinic[] {
  return [
    {
      id: "vet-waw-pl",
      city: "Warsaw / Poznań",
      region: "Wielkopolska (A2)",
      country: "PL",
      name: "Klinika Weterynaryjna 24h Uniwersytetu Przyrodniczego w Poznaniu",
      address: "ul. Wołyńska 35, 60-637 Poznań, Poland",
      phone24h: "+48 61 848 75 63",
      lat: 52.4285,
      lng: 16.9152,
      distanceAlongRouteKm: 310,
      speaksEnglish: true,
    },
    {
      id: "vet-nuremberg-de",
      city: "Nuremberg / Schwabach",
      region: "Bavaria (A6 / A9)",
      country: "DE",
      name: "Tierklinik Nürnberg 24h Notdienst",
      address: "Wertachstraße 1, 90451 Nürnberg, Germany",
      phone24h: "+49 911 64 31 10",
      lat: 49.4215,
      lng: 11.0456,
      distanceAlongRouteKm: 780,
      speaksEnglish: true,
    },
    {
      id: "vet-mulhouse-fr",
      city: "Mulhouse / Belfort",
      region: "Grand Est / Alsace (A36)",
      country: "FR",
      name: "Clinique Vétérinaire d'Urgence 24h Sud Alsace",
      address: "12 Rue de Kingersheim, 68120 Richwiller / Mulhouse, France",
      phone24h: "+33 3 89 57 20 20",
      lat: 47.7785,
      lng: 7.2831,
      distanceAlongRouteKm: 1180,
      speaksEnglish: true,
    },
    {
      id: "vet-valence-lyon-fr",
      city: "Valence / Lyon",
      region: "Rhône-Alpes (A7)",
      country: "FR",
      name: "Centre Hospitalier Vétérinaire 24h Fregis Rhône / Lyon Sud",
      address: "Avenue de Marseille 114, 26000 Valence, France",
      phone24h: "+33 4 75 43 00 22",
      lat: 44.9214,
      lng: 4.8912,
      distanceAlongRouteKm: 1510,
      speaksEnglish: true,
    },
    {
      id: "vet-girona-es",
      city: "Girona / Costa Brava",
      region: "Catalonia (AP-7)",
      country: "ES",
      name: "Hospital Veterinari de Girona 24h Urgències",
      address: "Carrer Emili Grahit 89, 17003 Girona, Spain",
      phone24h: "+34 972 20 44 55",
      lat: 41.9754,
      lng: 2.8187,
      distanceAlongRouteKm: 2200,
      speaksEnglish: true,
    },
    {
      id: "vet-valencia-es",
      city: "Valencia (Arrival Target)",
      region: "Comunidad Valenciana",
      country: "ES",
      name: "Hospital Veterinario Cruz Cubierta 24h Valencia",
      address: "Carrer de Sant Vicent Màrtir 307, 46017 València, Spain",
      phone24h: "+34 963 78 78 88",
      lat: 39.4512,
      lng: -0.3891,
      distanceAlongRouteKm: DEFAULT_ROUTE_TOTAL_KM,
      speaksEnglish: true,
    },
  ];
}

/**
 * Finds the closest emergency vet clinic along the default Route Catalog corridor based on current kilometer mark.
 */
export function findNearestVetClinic(currentKm: number): EmergencyVetClinic {
  const clinics = getEmergencyVetClinicsAlongRoute();
  let nearest = clinics[0];
  let minDiff = Math.abs(clinics[0].distanceAlongRouteKm - currentKm);

  for (let i = 1; i < clinics.length; i++) {
    const diff = Math.abs(clinics[i].distanceAlongRouteKm - currentKm);
    if (diff < minDiff) {
      minDiff = diff;
      nearest = clinics[i];
    }
  }

  return nearest;
}

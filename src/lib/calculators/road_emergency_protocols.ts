import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

/**
 * Warsaw ➔ Valencia Route A European Corridor Emergency & Breakdown Protocol Engine
 * Pure domain calculators for cross-border roadside assistance, GPS beacons, symptom triage, and 24h emergency vet clinics.
 */

export interface CountryBreakdownProtocol {
  countryCode: "PL" | "DE" | "FR" | "ES";
  countryName: string;
  countryNamePl: string;
  emergencyNumber: string;
  roadsideAssistanceService: string;
  roadsideAssistancePhone: string;
  stepByStepRules: string[];
  stepByStepRulesPl: string[];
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

export type BeaconLanguage = "pl" | "en" | "fr" | "es" | "de";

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
    countryNamePl: "Polska (autostrada A2)",
    emergencyNumber: "112",
    roadsideAssistanceService: "Autostrada A2 Highway Dispatch Center",
    roadsideAssistancePhone: "+48 61 83 83 112",
    stepByStepRules: [
      "Turn on the hazard lights straight away.",
      "Put on reflective vests BEFORE you get out of the car.",
      "Place the warning triangle 100 metres behind the car on the hard shoulder.",
      "Everyone, including the pets, moves behind the metal crash barrier straight away.",
      "Call the A2 motorway helpline (+48 61 83 83 112) or 112 and give the number on the nearest kilometre post.",
    ],
    stepByStepRulesPl: [
      "Od razu włącz światła awaryjne.",
      "Załóż kamizelki odblaskowe, ZANIM wysiądziesz z auta.",
      "Ustaw trójkąt ostrzegawczy 100 metrów za autem na pasie awaryjnym.",
      "Wszyscy, razem ze zwierzętami, od razu przechodzą za metalową barierę.",
      "Zadzwoń na infolinię autostrady A2 (+48 61 83 83 112) lub pod 112 i podaj numer najbliższego słupka kilometrowego.",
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
    countryNamePl: "Niemcy (autostrady A12 / A9 / A6)",
    emergencyNumber: "112",
    roadsideAssistanceService: "ADAC Strassenwacht Assistance",
    roadsideAssistancePhone: "+49 89 22 22 22",
    stepByStepRules: [
      "Drive onto the hard shoulder (Standstreifen) or an emergency lay-by (Notbucht).",
      "Put on reflective vests inside the car before opening the doors.",
      "Get out on the passenger side (right doors), away from the traffic.",
      "Place the warning triangle 150 metres behind the car on the motorway.",
      "Walk behind the crash barrier to the nearest orange emergency phone (Notrufsäule).",
    ],
    stepByStepRulesPl: [
      "Zjedź na pas awaryjny (Standstreifen) lub do zatoki awaryjnej (Notbucht).",
      "Załóż kamizelki odblaskowe w aucie, zanim otworzysz drzwi.",
      "Wysiadaj od strony pasażera (prawe drzwi), z dala od ruchu.",
      "Ustaw trójkąt ostrzegawczy 150 metrów za autem na autostradzie.",
      "Przejdź za barierą do najbliższego pomarańczowego telefonu alarmowego (Notrufsäule).",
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
    countryNamePl: "Francja (autostrady APRR / VINCI A36 / A7 / A9)",
    emergencyNumber: "112",
    roadsideAssistanceService: "APRR / VINCI Autoroutes Dedicated Towing Dispatch",
    roadsideAssistancePhone: "0806 004 004",
    stepByStepRules: [
      "Pull over onto the hard shoulder (BAU, bande d'arrêt d'urgence).",
      "Put on reflective vests, then get out on the RIGHT passenger side.",
      "Move everyone, including the pets, behind the safety barrier straight away. DO NOT stay in the car.",
      "Walk behind the barrier to the nearest orange emergency phone (borne d'appel d'urgence). There is one every 2 km.",
      "DO NOT call a private breakdown service. On French motorways only the official approved tow service may help; call it from the orange phone or the APRR SOS app.",
    ],
    stepByStepRulesPl: [
      "Zjedź na pas awaryjny (BAU, bande d'arrêt d'urgence).",
      "Załóż kamizelki odblaskowe i wysiadaj PRAWYMI drzwiami, od strony pasażera.",
      "Od razu przeprowadź wszystkich, razem ze zwierzętami, za barierę. NIE zostawajcie w aucie.",
      "Przejdź za barierą do najbliższego pomarańczowego telefonu alarmowego (borne d'appel d'urgence). Stoją co 2 km.",
      "NIE dzwoń do prywatnej pomocy drogowej. Na francuskich autostradach może pomóc tylko oficjalna, zatwierdzona laweta; wezwij ją z pomarańczowego telefonu lub aplikacji APRR SOS.",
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
    countryNamePl: "Hiszpania (autopista AP-7 i autovías A-7 / V-31)",
    emergencyNumber: "112",
    roadsideAssistanceService: "DGT Tráfico & Guardia Civil Roadside Assistance",
    roadsideAssistancePhone: "061",
    stepByStepRules: [
      "Pull onto the right-hand shoulder and turn on the hazard lights.",
      "Put on reflective vests before you get out.",
      "If you carry a DGT-approved V-16 warning light, put it on the car roof without getting out. Otherwise place two warning triangles 50 m in front of and behind the car.",
      "Step behind the safety barrier and keep the pets secured in their carriers or on a short lead.",
      "Call 112 or the Guardia Civil de Tráfico (061) for help.",
    ],
    stepByStepRulesPl: [
      "Zjedź na prawe pobocze i włącz światła awaryjne.",
      "Załóż kamizelki odblaskowe, zanim wysiądziesz.",
      "Jeśli masz lampę ostrzegawczą V-16 zatwierdzoną przez DGT, połóż ją na dachu bez wysiadania. W przeciwnym razie ustaw dwa trójkąty 50 m przed autem i za nim.",
      "Przejdź za barierę i trzymaj zwierzęta w transporterach lub na krótkiej smyczy.",
      "Zadzwoń pod 112 lub do Guardia Civil de Tráfico (061) po pomoc.",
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

const DEFAULT_EMERGENCY: Record<BeaconLanguage, string> = {
  pl: "Awaria auta na pasie awaryjnym", en: "Car breakdown on the hard shoulder", fr: "Panne de voiture sur la bande d'arrêt d'urgence",
  es: "Avería del coche en el arcén", de: "Fahrzeugpanne auf dem Standstreifen",
};

/**
 * Builds a WhatsApp emergency location message in the recipient's language.
 */
export function generateEmergencyGpsBeacon(params: {
  lat: number;
  lng: number;
  messageLang: BeaconLanguage;
  carPlate?: string;
  emergencyType?: string;
}): GpsBeaconPayload {
  const {
    lat,
    lng,
    messageLang,
    carPlate = "WI 9928X (Volvo V60)",
    emergencyType = DEFAULT_EMERGENCY[messageLang],
  } = params;

  const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;

  let shareText = "";
  if (messageLang === "pl") {
    shareText = `🚨 AWARIA W TRASIE\n` +
      `Pojazd: ${carPlate}\n` +
      `Status: ${emergencyType}\n` +
      `Lokalizacja GPS: ${mapsUrl}\n` +
      `Współrzędne: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Wszyscy pasażerowie i zwierzęta są bezpieczni za barierą.`;
  } else if (messageLang === "es") {
    shareText = `🚨 EMERGENCIA EN RUTA\n` +
      `Vehículo: ${carPlate}\n` +
      `Problema: ${emergencyType}\n` +
      `Ubicación GPS: ${mapsUrl}\n` +
      `Coordenadas: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Todos los pasajeros y animales están seguros detrás del quitamiedos.`;
  } else if (messageLang === "fr") {
    shareText = `🚨 PANNE SUR LA ROUTE\n` +
      `Véhicule : ${carPlate}\n` +
      `Problème : ${emergencyType}\n` +
      `Position GPS : ${mapsUrl}\n` +
      `Coordonnées : ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Tous les passagers et les animaux sont en sécurité derrière la glissière.`;
  } else if (messageLang === "de") {
    shareText = `🚨 AUTOBAHN PANNENMELDUNG\n` +
      `Fahrzeug: ${carPlate}\n` +
      `Status: ${emergencyType}\n` +
      `GPS-Standort: ${mapsUrl}\n` +
      `Koordinaten: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `Personen und Tiere hinter der Schutzplanke in Sicherheit.`;
  } else {
    shareText = `🚨 ROADSIDE EMERGENCY\n` +
      `Vehicle: ${carPlate}\n` +
      `Status: ${emergencyType}\n` +
      `GPS Location: ${mapsUrl}\n` +
      `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}\n` +
      `All passengers and pets are safe behind the crash barrier.`;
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
      titleEn: "Engine overheating or coolant warning",
      titlePl: "Przegrzanie silnika lub ostrzeżenie o płynie chłodzącym",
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
      titleEn: "Flat tyre or tyre pressure warning",
      titlePl: "Przebita opona lub ostrzeżenie o ciśnieniu",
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
      titleEn: "Pet overheating or heatstroke",
      titlePl: "Przegrzanie lub udar cieplny zwierzęcia",
      severity: "critical",
      immediateActionEn: "Immediately stop in shade, offer cool (not icy) water, apply wet towels to paws, groin, and neck.",
      immediateActionPl: "Zatrzymaj pojazd w cieniu, podaj chłodną (nie lodowatą!) wodę, zmocz łapy, pachwiny i kark wilgotnym ręcznikiem.",
      detailedStepsEn: [
        "Turn the car air conditioning to maximum and point it at the pet carrier.",
        "Symptoms: excessive heavy panting, dark red gums, lethargy, glassy eyes, vomiting.",
        "DO NOT put the pet in ice water (it can cause fatal shock).",
        "Locate nearest 24h emergency vet clinic along the route immediately.",
      ],
      detailedStepsPl: [
        "Ustaw klimatyzację w aucie na maksimum i skieruj nawiew na transporter.",
        "Objawy udaru: gwałtowne dyszenie, ciemnoczerwone dziąsła, apatia, szkliste oczy, wymioty.",
        "NIE polewaj zwierzęcia lodowatą wodą (grozi to wstrząsem i zatrzymaniem krążenia).",
        "Natychmiast skieruj się do najbliższej całodobowej kliniki weterynaryjnej na trasie.",
      ],
      warningEn: "Heatstroke can threaten a pet's life within 20 minutes.",
      warningPl: "Udar cieplny może zagrozić życiu zwierzęcia w ciągu 20 minut.",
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

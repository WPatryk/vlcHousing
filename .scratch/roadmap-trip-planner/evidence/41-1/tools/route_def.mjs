// Route skeleton used to generate src/lib/routes/route_geometry.ts (see build_route_data.mjs).
// ll = nominal [lat, lng]. Only `hard` nodes are routed to exactly; every other node is snapped onto the
// OSRM through-route of its chain (nearest polyline vertex), so overnight cities do not add city-centre detours.
// A chain item is a node id, or {via:[lat,lng]} (corridor-forcing waypoint, not a node).
export const nodes = {
  "pl-warszawa": { ll: [52.2297, 21.0122], hard: true },
  "pl-wroclaw": { ll: [51.1079, 17.0385] },
  "pl-poznan": { ll: [52.4064, 16.9252] },
  "pl-de-zgorzelec-gorlitz": { ll: [51.1735, 14.927] },
  "pl-de-swiecko-frankfurt-oder": { ll: [52.34, 14.58] },
  "de-dresden": { ll: [51.0504, 13.7373] },
  "de-dreieck-potsdam": { ll: [52.301, 13.039] },
  "de-leipzig-kreuz": { ll: [51.404, 12.249] },
  "de-hermsdorfer-kreuz": { ll: [50.889, 11.86], hard: true },
  "de-nuernberg": { ll: [49.4521, 11.0767] },
  "de-karlsruhe": { ll: [49.0069, 8.4037] },
  "de-fr-neuenburg-chalampe": { ll: [47.8095, 7.557] },
  "fr-mulhouse": { ll: [47.7508, 7.3359] },
  "fr-besancon": { ll: [47.2378, 6.0241] },
  "fr-bourg-en-bresse": { ll: [46.2052, 5.2255] },
  "fr-lyon": { ll: [45.764, 4.8357], hard: true },
  "de-mannheim": { ll: [49.4875, 8.466] },
  "de-saarbruecken": { ll: [49.2402, 6.9969] },
  "de-fr-saarbruecken-forbach": { ll: [49.19, 6.9] },
  "fr-metz": { ll: [49.1193, 6.1757] },
  "fr-nancy": { ll: [48.6921, 6.1844] },
  "fr-dijon": { ll: [47.322, 5.0415] },
  "fr-beaune": { ll: [47.026, 4.84] },
  "fr-clermont-ferrand": { ll: [45.7772, 3.087] },
  "fr-millau": { ll: [44.0996, 3.0783] },
  "de-ch-basel-weil": { ll: [47.594, 7.59] },
  "ch-basel": { ll: [47.5596, 7.5886] },
  "ch-bern": { ll: [46.948, 7.4474] },
  "ch-geneve": { ll: [46.2044, 6.1432] },
  "ch-fr-geneve-saint-julien": { ll: [46.15, 6.07] },
  "fr-orange": { ll: [44.138, 4.809] },
  "fr-beziers": { ll: [43.344, 3.215] },
  "fr-perpignan": { ll: [42.6887, 2.8948] },
  "fr-es-le-perthus": { ll: [42.445, 2.87] },
  "es-girona": { ll: [41.9794, 2.8214] },
  "es-barcelona": { ll: [41.3874, 2.1686] },
  "es-tarragona": { ll: [41.1189, 1.2445] },
  "es-castello": { ll: [39.9864, -0.0513] },
  "es-valencia": { ll: [39.4699, -0.3763], hard: true },
};

const V = (lat, lng) => ({ via: [lat, lng] });
// Chains are processed in this order; a node placed by an earlier chain keeps its coordinates.
export const chains = [
  { id: "leg-s8-a4", items: ["pl-warszawa", V(51.595, 18.73), "pl-wroclaw", "pl-de-zgorzelec-gorlitz", "de-dresden", V(50.8323, 12.9252), "de-hermsdorfer-kreuz"] },
  { id: "leg-a2", items: ["pl-warszawa", V(52.2236, 18.2511), "pl-poznan", "pl-de-swiecko-frankfurt-oder", "de-dreieck-potsdam", "de-leipzig-kreuz", "de-hermsdorfer-kreuz"] },
  { id: "R1", items: ["de-hermsdorfer-kreuz", "de-nuernberg", V(49.14, 9.22), "de-karlsruhe", V(47.99, 7.85), "de-fr-neuenburg-chalampe", "fr-mulhouse", V(47.64, 6.86), "fr-besancon", V(47.09, 5.49), "fr-bourg-en-bresse", "fr-lyon"] },
  { id: "R1B", items: ["de-hermsdorfer-kreuz", "de-nuernberg", V(49.14, 9.22), "de-mannheim", V(49.44, 7.77), "de-saarbruecken", "de-fr-saarbruecken-forbach", "fr-metz", "fr-nancy", V(48.0, 5.6), "fr-dijon", V(47.026, 4.84), V(46.78, 4.85), V(46.31, 4.83), "fr-lyon"] },
  { id: "R3", items: ["de-hermsdorfer-kreuz", "de-nuernberg", "de-karlsruhe", V(47.99, 7.85), "de-ch-basel-weil", "ch-basel", "ch-bern", V(46.52, 6.63), "ch-geneve", "ch-fr-geneve-saint-julien", V(46.108, 5.826), V(46.15, 5.61), "fr-bourg-en-bresse", "fr-lyon"] },
  { id: "tail", items: ["fr-lyon", V(44.93, 4.89), "fr-orange", V(43.83, 4.36), V(43.61, 3.88), "fr-beziers", "fr-perpignan", "fr-es-le-perthus", "es-girona", "es-barcelona", "es-tarragona", "es-castello", "es-valencia"] },
  { id: "R2", items: ["de-hermsdorfer-kreuz", "de-nuernberg", "de-karlsruhe", "de-fr-neuenburg-chalampe", "fr-mulhouse", "fr-besancon", V(47.09, 5.49), "fr-beaune", V(46.78, 4.85), V(46.48, 3.98), V(46.57, 3.33), "fr-clermont-ferrand", V(45.03, 3.09), "fr-millau", "fr-beziers"], hardEnd: true },
];

// Road labels per segment key "from>to" (human-readable, not derived from the routing engines)
export const roads = {
  "pl-warszawa>pl-wroclaw": ["S8"], "pl-wroclaw>pl-de-zgorzelec-gorlitz": ["A4"], "pl-de-zgorzelec-gorlitz>de-dresden": ["A4"], "de-dresden>de-hermsdorfer-kreuz": ["A4"],
  "pl-warszawa>pl-poznan": ["A2"], "pl-poznan>pl-de-swiecko-frankfurt-oder": ["A2"], "pl-de-swiecko-frankfurt-oder>de-dreieck-potsdam": ["A12", "A10"],
  "de-dreieck-potsdam>de-leipzig-kreuz": ["A9"], "de-leipzig-kreuz>de-hermsdorfer-kreuz": ["A9"],
  "de-hermsdorfer-kreuz>de-nuernberg": ["A9"], "de-nuernberg>de-karlsruhe": ["A6", "A5"], "de-karlsruhe>de-fr-neuenburg-chalampe": ["A5"], "de-fr-neuenburg-chalampe>fr-mulhouse": ["A36"],
  "fr-mulhouse>fr-besancon": ["A36"], "fr-besancon>fr-bourg-en-bresse": ["A36", "A39"], "fr-bourg-en-bresse>fr-lyon": ["A40", "A42"],
  "de-nuernberg>de-mannheim": ["A6"], "de-mannheim>de-saarbruecken": ["A6"], "de-saarbruecken>de-fr-saarbruecken-forbach": ["A320"], "de-fr-saarbruecken-forbach>fr-metz": ["A4", "A320"],
  "fr-metz>fr-nancy": ["A31"], "fr-nancy>fr-dijon": ["A31"], "fr-dijon>fr-lyon": ["A31", "A6"],
  "fr-besancon>fr-beaune": ["A36"], "fr-beaune>fr-clermont-ferrand": ["A6", "N80", "N70", "N79", "A71"], "fr-clermont-ferrand>fr-millau": ["A75"], "fr-millau>fr-beziers": ["A75"],
  "de-karlsruhe>de-ch-basel-weil": ["A5"], "de-ch-basel-weil>ch-basel": ["A2"], "ch-basel>ch-bern": ["A2", "A1"], "ch-bern>ch-geneve": ["A12", "A1"],
  "ch-geneve>ch-fr-geneve-saint-julien": ["A1"], "ch-fr-geneve-saint-julien>fr-bourg-en-bresse": ["A40"],
  "fr-lyon>fr-orange": ["A7"], "fr-orange>fr-beziers": ["A9"], "fr-beziers>fr-perpignan": ["A9"], "fr-perpignan>fr-es-le-perthus": ["A9"],
  "fr-es-le-perthus>es-girona": ["AP-7"], "es-girona>es-barcelona": ["AP-7"], "es-barcelona>es-tarragona": ["AP-7"], "es-tarragona>es-castello": ["AP-7"], "es-castello>es-valencia": ["AP-7"],
};

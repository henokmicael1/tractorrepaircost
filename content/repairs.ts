export type RepairContent = {
  slug: string;
  name: string;
  aliases: string[];
  shortDescription: string;
  whatChangesPrice: string[];
  askTheShop: string[];
  faq: { question: string; answer: string }[];
};

const sharedWhy = "Prices vary with the tractor, the parts, and how long the job takes. A small sample is only a rough idea.";

export const repairContent: RepairContent[] = [
  {
    slug: "clutch-replacement",
    name: "Clutch replacement",
    aliases: ["clutch", "flywheel"],
    shortDescription: "What owners paid to replace a tractor clutch, with a link to every source.",
    whatChangesPrice: [
      "The size of the tractor and whether the clutch is a single or dual disc.",
      "Whether the flywheel is resurfaced or replaced.",
      "New, aftermarket, or rebuilt parts.",
      "Labor hours and the shop’s hourly rate.",
      "Travel if the work is done in the field.",
    ],
    askTheShop: [
      "Is the flywheel being resurfaced or replaced?",
      "Does the quote include a new throw-out bearing and pilot bearing?",
      "Are the parts new, aftermarket or rebuilt?",
      "How many hours of labor, and what is the hourly rate?",
      "Is there a diagnosis fee, and is it taken off if I do the work?",
    ],
    faq: [],
  },
  {
    slug: "hydraulic-cylinder-reseal",
    name: "Hydraulic cylinder reseal",
    aliases: ["cylinder", "reseal", "loader cylinder"],
    shortDescription: "What owners paid to reseal a hydraulic cylinder.",
    whatChangesPrice: [
      "Some prices are for one cylinder and some are for a pair.",
      "Whether the rod is scored and needs more than new seals.",
      "New seal kit versus a shop-rebuilt cylinder.",
      "Labor to remove the cylinder from the loader or hitch.",
    ],
    askTheShop: [
      "Is this price for one cylinder or a pair?",
      "Does it include removing the cylinder and putting it back?",
      "What if the rod is scored when you open it?",
      "Are the seals a name-brand kit or a generic kit?",
    ],
    faq: [],
  },
  {
    slug: "injectors",
    name: "Injectors",
    aliases: ["injector", "injecter", "injection pump", "fuel injection"],
    shortDescription: "What owners paid for injector and injection-pump work.",
    whatChangesPrice: [
      "One injector versus a full set, or the injection pump itself.",
      "New, rebuilt, or a cleaned and tested used part.",
      "Whether the shop also replaces lines, filters, and seals.",
      "How hard the engine is to reach.",
    ],
    askTheShop: [
      "Is this one injector, a set, or the injection pump?",
      "Are the parts new or rebuilt?",
      "Does the price include lines, seals, and filters?",
      "Is there a test after the work, and is that included?",
    ],
    faq: [],
  },
  {
    slug: "hydrostatic-transmission",
    name: "Hydrostatic transmission (HST)",
    aliases: ["hst", "hydro", "hydrostatic"],
    shortDescription: "What owners paid for hydrostatic transmission repairs.",
    whatChangesPrice: [
      "A relief valve or linkage versus a full transmission rebuild.",
      "Whether the tractor has to be split.",
      "New pump and motor versus a rebuild.",
      "Fluid, filters, and shop time to diagnose it.",
    ],
    askTheShop: [
      "Is this a diagnosis, a part, or a full rebuild?",
      "Does the tractor have to be split, and is that in the price?",
      "Are the pump and motor new or rebuilt?",
      "What happens to the price if they find more damage inside?",
    ],
    faq: [],
  },
  {
    slug: "front-axle-and-steering",
    name: "Front axle and steering",
    aliases: ["front axle", "steering", "axle seal"],
    shortDescription: "What owners paid for front axle seals, bearings, and steering parts.",
    whatChangesPrice: [
      "A seal kit versus bearings, gears, or the whole axle.",
      "Two-wheel drive versus a powered front axle.",
      "Whether the axle has to come off the tractor.",
      "Parts that are worn beyond the seals.",
    ],
    askTheShop: [
      "Is this seals only, or bearings and gears too?",
      "Does the axle have to come off?",
      "What if more parts are worn once it is open?",
      "Are the parts dealer parts or aftermarket?",
    ],
    faq: [],
  },
  {
    slug: "dpf-def-egr-emissions",
    name: "DPF, DEF and EGR (emissions)",
    aliases: ["dpf", "def", "egr", "regen", "emissions"],
    shortDescription: "What owners paid for emissions-system repairs.",
    whatChangesPrice: [
      "A sensor or cleaning versus a new filter or DEF system part.",
      "How many related parts the shop replaces at the same time.",
      "Dealer diagnosis time.",
      "Whether the tractor is still under an emissions warranty.",
    ],
    askTheShop: [
      "Which part failed, and is that the only part in this price?",
      "Is cleaning included, or is this a new part?",
      "Does the quote include the computer update if one is needed?",
      "Is any of this still covered by an emissions warranty?",
    ],
    faq: [],
  },
  {
    slug: "starter-and-alternator",
    name: "Starter and alternator",
    aliases: ["starter", "alternator"],
    shortDescription: "What owners paid for starters and alternators.",
    whatChangesPrice: [
      "A rebuilt unit versus a new one.",
      "Starter only, alternator only, or both.",
      "Labor to reach the part.",
      "Cables, belts, or a battery that also need work.",
    ],
    askTheShop: [
      "Is the part new or rebuilt?",
      "Does the price include removal and install?",
      "Did you test the battery and cables too?",
      "Is there a warranty on the rebuilt part?",
    ],
    faq: [],
  },
  {
    slug: "transmission-and-rear-end",
    name: "Transmission and rear end",
    aliases: ["transmission", "rear end", "gearbox"],
    shortDescription: "What owners paid for transmission and rear-end repairs.",
    whatChangesPrice: [
      "A seal or switch versus gears inside the case.",
      "Whether the tractor has to be split.",
      "New parts versus a rebuild.",
      "How long the shop needs the tractor.",
    ],
    askTheShop: [
      "Is this an outside seal or something inside the case?",
      "Does the tractor have to be split?",
      "What is included if they find more damage?",
      "Are the parts new or used?",
    ],
    faq: [],
  },
  {
    slug: "head-gasket",
    name: "Head gasket",
    aliases: ["head gasket", "blown head"],
    shortDescription: "What owners paid for head gasket work.",
    whatChangesPrice: [
      "Gasket only versus a warped head that needs machining.",
      "One cylinder head or more.",
      "New bolts, and whether the head is checked at a machine shop.",
      "Other engine work done at the same time.",
    ],
    askTheShop: [
      "Does this include checking the head for warp?",
      "Are new head bolts included?",
      "What if the head needs machining?",
      "Is the water pump or thermostat in this price?",
    ],
    faq: [],
  },
  {
    slug: "tires",
    name: "Tires",
    aliases: ["tire", "tyres"],
    shortDescription: "What owners paid for tractor tires.",
    whatChangesPrice: [
      "One tire versus a set, and front versus rear.",
      "Ag bar, turf, or industrial tread.",
      "Mounting, tubes, fluid, and disposal of the old tire.",
      "Tire size.",
    ],
    askTheShop: [
      "Is this one tire or a pair?",
      "Does it include mounting, a tube, and fluid?",
      "What size and tread is in the quote?",
      "Is disposal of the old tire included?",
    ],
    faq: [],
  },
  {
    slug: "engine-rebuild",
    name: "Engine rebuild",
    aliases: ["engine", "rebuild", "overhaul"],
    shortDescription: "What owners paid for engine rebuilds and replacements.",
    whatChangesPrice: [
      "A gasket job versus a full rebuild or a replacement engine.",
      "New pistons, bearings, and a machined head.",
      "Labor hours on that engine.",
      "Parts done at the same time, such as the clutch or radiator.",
    ],
    askTheShop: [
      "Is this a rebuild or a replacement engine?",
      "Which parts are new?",
      "Does it include the clutch and cooling parts?",
      "What warranty comes with the work?",
    ],
    faq: [],
  },
  {
    slug: "loader-cylinder-reseal",
    name: "Loader cylinder reseal",
    aliases: ["loader cylinder", "fel cylinder"],
    shortDescription: "What owners paid to reseal loader cylinders.",
    whatChangesPrice: [
      "One cylinder or more than one.",
      "Seal kit only versus a damaged rod.",
      "Labor to remove the loader cylinder.",
      "Whether both lift cylinders are done together.",
    ],
    askTheShop: [
      "How many cylinders are in this price?",
      "Does it include taking them off the loader?",
      "What if a rod is bent or scored?",
      "Are both sides included?",
    ],
    faq: [],
  },
];

export function repairContentBySlug(slug: string): RepairContent | null {
  return repairContent.find((repair) => repair.slug === slug) ?? null;
}

export function repairFaqs(name: string, extra: { question: string; answer: string }[] = []): { question: string; answer: string }[] {
  return [
    {
      question: `How much does a ${name.toLowerCase()} cost?`,
      answer: "The page above shows what owners reported. The typical price is the middle whole-job price, and only when we have enough of them.",
    },
    {
      question: "Why do prices vary so much?",
      answer: sharedWhy,
    },
    {
      question: "Should I take the dealer’s quote?",
      answer: "Use the prices here as a comparison. Ask what is included, then decide. We are not a shop and this is not a quote.",
    },
    {
      question: "How do you get these prices?",
      answer: "From public forum posts and from owners who add a price here. Every forum price links to the original post. Read how we check them on the methodology page.",
    },
    ...extra,
  ];
}

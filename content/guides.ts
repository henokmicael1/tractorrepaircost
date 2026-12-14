export type GuideFaq = { question: string; answer: string };

export type Guide = {
  /** Same as the repair slug, so /guides/clutch-replacement sits beside /repairs/clutch-replacement. */
  slug: string;
  /** "Tractor clutch replacement", used in headings and sentences. */
  subject: string;
  /** Capitalised for titles. */
  heading: string;
  /** One line for the guides list. */
  summary: string;
  what: string[];
  signs: string[];
  priceExtra: string[];
  diy: string[];
  faq: GuideFaq[];
};

/**
 * Plain-language background for each guide. There are no prices, hours or percentages in this file:
 * every number on a guide page is worked out from the price data when the page is built.
 */
export const guides: Guide[] = [
  {
    slug: "clutch-replacement",
    subject: "tractor clutch replacement",
    heading: "Tractor Clutch Replacement",
    summary: "Why clutches wear out, how to tell yours is going, and why most of the bill is labor.",
    what: [
      "The clutch connects the engine to the transmission. When you push the pedal it lets go so you can shift, and when you let the pedal up it grips so the tractor moves. Over time the friction disc wears thin, a bit like brake pads. Heavy loader work, a lot of stop and go, and resting a foot on the pedal all wear it faster.",
      "On many tractors the engine and transmission have to be separated to reach the clutch. That is why the job is mostly labor, and why a shop will often want to replace the release bearing and check the flywheel while it is apart. This guide is for gear-drive tractors. Hydrostatic tractors have no clutch pedal for driving.",
    ],
    signs: [
      "The engine revs but the tractor does not pull, especially under load or going uphill.",
      "The pedal feels spongy, sticks, or the tractor grinds when you shift even with the pedal all the way down.",
      "The clutch only grabs at the very top of the pedal travel.",
      "A burning smell after heavy work.",
      "A chirp or rattle when you press the pedal, which can point to the release bearing.",
    ],
    priceExtra: [
      "Two tractors of the same model can get very different bills. If a shop finds a scored flywheel or a leaking seal while the tractor is apart, it will want to fix it then, because splitting the tractor a second time means paying for the same labor again. Ask for any extra work to be written down before it starts.",
    ],
    diy: [
      "A clutch job is heavy work. You have to split the tractor, support both halves safely, and line the disc up when you put it back together. Some owners do it with a service manual, a hoist and plenty of time. If you do not have those, paying a shop is a reasonable choice. Our price pages keep do-it-yourself jobs out of the typical price.",
    ],
    faq: [
      {
        question: "Can I keep driving with a slipping clutch?",
        answer: "A slipping clutch usually gets worse, and the heat can damage the flywheel, which can make the repair cost more. If it only slips under heavy load, avoid heavy work and have it looked at soon.",
      },
      {
        question: "Why is labor so much of a clutch bill?",
        answer: "On many tractors the engine and transmission are separated to reach the clutch. Taking the tractor apart takes much more time than fitting the parts.",
      },
    ],
  },
  {
    slug: "hydrostatic-transmission",
    subject: "tractor hydrostatic transmission repair",
    heading: "Tractor Hydrostatic Transmission Repair",
    summary: "What an HST is, the signs of trouble, and why quotes range from a small fix to a rebuild.",
    what: [
      "A hydrostatic transmission (HST) uses a pump and a motor, with oil in between, instead of gears and a clutch to move the tractor. You press a pedal forward or back and the tractor speeds up, slows down or reverses. It is popular on compact tractors because it is easy to drive, especially with a loader.",
      "The oil does several jobs at once: it carries the power, cools the parts and lubricates them. Low or dirty fluid and old filters can cause trouble, so the first checks are often the fluid level, the filter and the linkage.",
    ],
    signs: [
      "The tractor creeps when the pedal is released, which can be linkage or neutral setting.",
      "Weak or slow movement, especially uphill or with a loaded bucket.",
      "A whine from the transmission that gets louder under load.",
      "The tractor works fine cold and loses drive once it warms up.",
      "Oil leaking from the transmission case.",
    ],
    priceExtra: [
      "The biggest swing is what is actually wrong. A linkage adjustment or a clogged filter is a small job. A worn pump or motor is a large one, often with the tractor split and parts rebuilt or replaced. Owners in our data reported both kinds of job, and the posts do not always say which, so the range is wide. A diagnosis first is worth paying for.",
    ],
    diy: [
      "Checking the fluid and changing the fluid and filter as your manual says is a job many owners do themselves. Opening up the pump or motor is specialist work that needs clean conditions and the right tools, so most owners leave it to a shop.",
    ],
    faq: [
      {
        question: "Can changing the fluid fix a weak hydrostatic transmission?",
        answer: "Sometimes low or dirty fluid is the cause, but not always. Check the fluid level and filter first, following your manual, before paying for a bigger repair.",
      },
      {
        question: "Does a hydrostatic transmission have a clutch?",
        answer: "Not for driving. You change speed and direction with the pedal. Many HST tractors still have a separate control to switch the PTO on and off.",
      },
    ],
  },
  {
    slug: "hydraulic-cylinder-reseal",
    subject: "tractor hydraulic cylinder reseal",
    heading: "Tractor Hydraulic Cylinder Reseal",
    summary: "What a reseal involves, how to spot a leaking cylinder, and what to check on a quote.",
    what: [
      "A hydraulic cylinder is the tube and rod that pushes your loader arms, bucket, backhoe or three-point hitch. Oil pressure moves a piston inside, and rubber and plastic seals keep the oil on the right side. When the seals wear, the cylinder leaks or slowly drifts down.",
      "Resealing means taking the cylinder off, cleaning it, fitting new seals and putting it back. It is one of the more common repairs owners ask about, because loader cylinders work hard and sit in dirt.",
    ],
    signs: [
      "Oil on the rod or dripping from the cylinder.",
      "The loader or bucket slowly drops with the lever in neutral.",
      "Slow or weak lifting.",
      "Oil weeping where the rod leaves the cylinder or at the ends.",
      "Low or foamy fluid in the hydraulic reservoir.",
    ],
    priceExtra: [
      "Check whether a quote is for one cylinder or a pair. Loader tractors usually have two lift cylinders and one or two for the bucket, and some of the prices on our page are for one cylinder while others cover several. A scored or bent rod needs more than seals: it may need to be polished, re-plated or replaced.",
    ],
    diy: [
      "Owners often reseal cylinders themselves, since the work is mostly cleaning and fitting seals. It needs the right seal kit for your cylinder, clean work, and care not to scratch the rod or bore. Lower the loader, relieve the pressure and support it safely before taking any hose off.",
    ],
    faq: [
      {
        question: "How do I know which seal kit I need?",
        answer: "Seal kits are matched to the cylinder. Give the parts counter your tractor model, the loader or implement model, and which cylinder it is (lift or bucket). Some cylinders have a part number stamped on them.",
      },
      {
        question: "Is a leaking cylinder safe to keep using?",
        answer: "A small weep is a nuisance, but a cylinder that drops under load is a safety risk. Do not work under a raised loader that is held up only by hydraulics.",
      },
    ],
  },
  {
    slug: "injectors",
    subject: "tractor injector repair",
    heading: "Tractor Injector Repair",
    summary: "What diesel injectors do, how bad ones show up, and why one injector costs less than a full set.",
    what: [
      "Fuel injectors spray a fine mist of diesel into the engine at the right moment. When they clog, wear or leak, the engine runs rough, makes smoke or uses more fuel. Older mechanical engines have injectors that can be taken out, tested and cleaned or rebuilt. Newer common-rail engines have more costly injectors and often need computer tools to set up.",
      "Our injector prices cover everything from a single injector to a full set and the injection pump, which is one reason the range is wide.",
    ],
    signs: [
      "Hard starting, especially when the engine is warm.",
      "A rough idle, misfire or knocking.",
      "Black or white smoke.",
      "Loss of power or higher fuel use.",
      "Diesel dripping around an injector or its lines.",
    ],
    priceExtra: [
      "A shop that tests and cleans your old injectors will charge differently from one that fits a full set of new ones. Bad fuel, water in the tank and old filters are common reasons injectors fail early, so ask the shop to check the fuel system too.",
    ],
    diy: [
      "Changing fuel filters and draining the water separator are regular owner jobs. Injectors are different: they work under very high pressure, and a bad install can cause leaks or engine damage. High-pressure fuel can injure skin, so never check for leaks with your hand. Many owners hand the whole job to a shop or send the injectors out for testing.",
    ],
    faq: [
      {
        question: "Can a fuel additive fix bad injectors?",
        answer: "Additives may help with light deposits, but they will not repair a worn or stuck injector. If the engine still runs rough, have the injectors tested.",
      },
      {
        question: "Should I replace all the injectors at once?",
        answer: "Ask the shop what testing shows. If one injector is bad and the others test well, replacing only one can make sense. If they are all worn, a full set avoids paying for the same labor again.",
      },
    ],
  },
  {
    slug: "transmission-and-rear-end",
    subject: "tractor transmission and rear end repair",
    heading: "Tractor Transmission and Rear End Repair",
    summary: "From a leaking seal to rebuilt gears, and the one question that explains most of the price gap.",
    what: [
      "The transmission and rear end carry power from the engine to the rear wheels and the PTO. They include the gearbox, the differential and the final drives, which sit in a case of oil. Problems run from a leaking seal or a failed switch on the outside, to worn gears and bearings inside the case.",
    ],
    signs: [
      "Grinding, or popping out of gear.",
      "A whine or growl that changes with speed.",
      "Oil leaking at a seal, or the oil level dropping.",
      "The tractor will not move in some gears.",
      "Metal flakes on the drain plug or in the fluid.",
    ],
    priceExtra: [
      "This repair covers everything from an outside seal to a rebuilt gearbox, so the range is wide. The key question is whether the tractor has to be split. Work on the outside of the case costs far less than work inside it, and hard-to-find parts on older tractors can add more. Ask which one your quote is before comparing prices.",
    ],
    diy: [
      "Changing the transmission fluid and filter on schedule is a basic owner job and the best way to avoid this repair. Work inside the case is heavy and needs the tractor split, so most owners hire it out.",
    ],
    faq: [
      {
        question: "Is it worth fixing an old tractor’s transmission?",
        answer: "It depends on what the tractor is worth to you and what the quote includes. Compare the quote with what similar tractors sell for near you, and ask the shop what else might be worn while it is open.",
      },
      {
        question: "What does it mean when a tractor has to be split?",
        answer: "The tractor is separated into two halves, usually at the engine and the transmission, so the parts in between can be reached. It adds labor, which is why quotes that include a split cost more.",
      },
    ],
  },
  {
    slug: "front-axle-and-steering",
    subject: "tractor front axle and steering repair",
    heading: "Tractor Front Axle and Steering Repair",
    summary: "Seals, bearings and steering parts on the front axle, and what the quotes usually include.",
    what: [
      "On a four-wheel-drive tractor the front axle carries the weight of the engine and loader, drives the front wheels and steers. It has seals, bearings, gears and a steering linkage. Wear shows up first in the seals, pivots and bushings, especially on tractors that work with a loader.",
    ],
    signs: [
      "Oil leaking at the wheel hubs or the ends of the axle.",
      "Loose or wandering steering.",
      "Clunking over bumps.",
      "Uneven front tire wear.",
      "Play in the wheel when it is rocked by hand with the tractor safely supported.",
    ],
    priceExtra: [
      "Many prices on our page are for front axle seals or a seal kit. Others include bearings, gears or a whole axle, so look at what was done before you compare. A seal on one side is a smaller job than a rebuilt axle. If a shop says the axle has to come off, ask why.",
    ],
    diy: [
      "Greasing the front axle pivots and checking the axle oil level are simple owner jobs, and skipping them can speed up wear. Taking the axle apart is bigger work with heavy parts, so many owners hire it out. Never work under a tractor held only by a jack.",
    ],
    faq: [
      {
        question: "Is a leaking front axle seal urgent?",
        answer: "Rarely an emergency, but if the axle runs low on oil the bearings and gears can wear faster. Check the level and fix a leak sooner rather than later.",
      },
      {
        question: "Does a two-wheel-drive tractor have this repair?",
        answer: "A two-wheel-drive tractor has a simpler front axle without drive parts, so it has fewer seals to leak. It can still need steering and bushing work.",
      },
    ],
  },
  {
    slug: "dpf-def-egr-emissions",
    subject: "tractor DPF, DEF and EGR emissions repair",
    heading: "Tractor DPF, DEF and EGR Emissions Repair",
    summary: "What the emissions parts on newer diesel tractors do, and what drives these repair bills.",
    what: [
      "Newer diesel tractors have emissions parts that older ones did not. A diesel particulate filter (DPF) catches soot and burns it off in a cleaning cycle called regeneration. Diesel exhaust fluid (DEF) is injected into the exhaust on some engines to cut emissions. An EGR valve sends some exhaust back into the engine. Sensors watch all of it.",
      "When something is off, the tractor can lose power or go into a limited mode until it is fixed.",
    ],
    signs: [
      "A warning light or error code on the dash.",
      "Power drops and the engine is limited.",
      "Cleaning cycles that run often or take a long time.",
      "DEF quality or level warnings.",
      "More smoke, or a rough idle.",
    ],
    priceExtra: [
      "These repairs vary because the fix can be a software update, a cleaned sensor or valve, or a new filter or DEF part. Dealers often need diagnostic software to read the codes, which is why many owners start with a dealer diagnosis. Short jobs and a lot of idling can stop the filter from getting hot enough to clean itself, so how the tractor is used matters. Ask whether any of the work is covered by a warranty.",
    ],
    diy: [
      "Keeping DEF fresh and the right grade, and running the tractor long enough under load for the filter to clean itself, are things owners can do. Removing or disabling emissions parts is not a repair. It can break federal rules and your warranty.",
    ],
    faq: [
      {
        question: "What does regeneration mean?",
        answer: "It is the cleaning cycle that burns soot out of the diesel particulate filter. It happens on its own when conditions are right, or it can be started by the operator or a technician.",
      },
      {
        question: "Why does the dealer want to run diagnostics first?",
        answer: "The same warning can come from a sensor, a clogged filter, or a failed valve. Reading the codes shows which part to fix, so you do not pay for parts that were not the problem.",
      },
    ],
  },
  {
    slug: "engine-rebuild",
    subject: "tractor engine rebuild",
    heading: "Tractor Engine Rebuild",
    summary: "What a rebuild includes, signs of a worn engine, and how to compare a rebuild with a replacement.",
    what: [
      "A rebuild means taking the engine apart, checking the cylinders, pistons, rings, bearings and head, replacing the worn parts and putting it back together. Some shops do a smaller top-end job and others a full overhaul. A replacement engine, new or remanufactured, is the other path.",
    ],
    signs: [
      "Heavy blue or white smoke, or an engine that uses a lot of oil.",
      "Hard starting or low compression.",
      "A knock from the bottom of the engine.",
      "Oil in the coolant, or coolant in the oil.",
      "Low oil pressure or a clear loss of power.",
    ],
    priceExtra: [
      "Engine jobs are the biggest bills on this site, and the range is wide because the word rebuild covers very different work. Compare what is replaced: pistons, liners, bearings, head work, seals, the water pump, and whether the clutch is done while the engine is out. A quote that looks cheap may leave parts out. Ask what warranty comes with the work.",
    ],
    diy: [
      "Some experienced owners rebuild engines themselves, mostly on older tractors with good manuals. It needs precision measuring tools and a machine shop for the block and head work. For most owners, a shop or a replacement engine is the practical choice.",
    ],
    faq: [
      {
        question: "Should I rebuild or replace the engine?",
        answer: "A rebuild can cost less if only part of the engine is worn, while a replacement engine may come with a longer warranty. Ask the shop to price both, and to say what each includes.",
      },
      {
        question: "Is it worth rebuilding an older tractor?",
        answer: "Compare the quote with what the tractor is worth to you and what similar tractors sell for near you. A sound tractor with a worn engine can still be a good deal.",
      },
    ],
  },
];

export function guideBySlug(slug: string): Guide | null {
  return guides.find((guide) => guide.slug === slug) ?? null;
}

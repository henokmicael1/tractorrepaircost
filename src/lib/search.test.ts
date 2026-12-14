import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rankSearch, type SearchItem } from "./search";

const items: SearchItem[] = [
  { kind: "repair", label: "Hydrostatic transmission (HST)", href: "/repairs/hydrostatic-transmission", aliases: ["hst", "hydro"] },
  { kind: "repair", label: "Injectors", href: "/repairs/injectors", aliases: ["injector", "fuel injection"] },
  { kind: "brand", label: "John Deere", href: "/john-deere", aliases: ["jd", "deere"] },
  { kind: "model", label: "Kubota L3901", href: "/kubota/model/l3901", aliases: ["l3901"] },
];

describe("rankSearch", () => {
  it("maps hydro, hst, injecter, JD, and a model number", () => {
    assert.equal(rankSearch("hst", items)[0]?.href, "/repairs/hydrostatic-transmission");
    assert.equal(rankSearch("hydro", items)[0]?.href, "/repairs/hydrostatic-transmission");
    assert.equal(rankSearch("injecter", items)[0]?.href, "/repairs/injectors");
    assert.equal(rankSearch("JD clutch", items)[0]?.label, "John Deere");
    assert.equal(rankSearch("l3901", items)[0]?.href, "/kubota/model/l3901");
  });
});

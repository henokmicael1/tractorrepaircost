import { test } from "node:test";
import assert from "node:assert/strict";
import { laborTakeaway, rateTypeLabel, repairsTakeaway, shopLabel } from "./takeaways";

test("shop labels read naturally", () => {
  assert.equal(shopLabel("(Reddit poster) Kubota dealer", "dealer"), "Kubota dealer (shared on Reddit)");
  assert.equal(shopLabel("(Reddit poster) John Deere dealer", "dealer"), "John Deere dealer (shared on Reddit)");
  assert.equal(shopLabel("(NewAgTalk poster) shop", "independent"), "Independent shop (shared on NewAgTalk)");
  assert.equal(shopLabel("(NewAgTalk poster) local independent", "independent"), "Local independent shop (shared on NewAgTalk)");
  assert.equal(shopLabel("Macon Ford Tractor", "independent"), "Macon Ford Tractor");
});

test("rate types", () => {
  assert.equal(rateTypeLabel("field"), "Field call");
  assert.equal(rateTypeLabel("shop"), "In the shop");
});

test("labor takeaway", () => {
  assert.equal(laborTakeaway({ typical: 160, count: 16 }, { typical: 140, count: 8 }), "Dealers charge about $20 more per hour than independent shops.");
  assert.equal(laborTakeaway({ typical: 140, count: 16 }, { typical: 142, count: 8 }), "Dealers and independent shops charge about the same per hour.");
  assert.equal(laborTakeaway({ typical: 160, count: 2 }, { typical: 140, count: 8 }), null);
});

test("repairs takeaway", () => {
  const text = repairsTakeaway([
    { name: "Clutch replacement", count: 29, typical: 2500 },
    { name: "Hydraulic cylinder reseal", count: 43, typical: 250 },
    { name: "Hydrostatic transmission (HST)", count: 10, typical: 4900 },
    { name: "Head gasket", count: 3, typical: 9000 },
  ]);
  assert.deepEqual(text, { main: "Hydraulic cylinder reseal is the repair owners report most, typically $250.", extra: "Of repairs with 10 or more prices, the costliest is hydrostatic transmission (HST), at about $4,900." });
  assert.equal(repairsTakeaway([]), null);
});

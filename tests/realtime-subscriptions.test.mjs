import fs from "node:fs";
import {parse} from "@babel/parser";
import assert from "node:assert/strict";
import test from "node:test";

const screens = ["PharmacyAdmin", "DrugRecalls", "PharmacyStorageLog", "MedicationSafetyWard", "OwnMedicinesPharmacy", "ConsentsAnaesthesia", "SafetyChecklist"];

for (const screen of screens) {
  test(screen + " passes one callback to the native event bridge", () => {
    const source = fs.readFileSync(new URL("../src/screens/" + screen + ".tsx", import.meta.url), "utf8");
    const ast = parse(source, {sourceType: "module", plugins: ["typescript", "jsx"]});
    const subscriptions = [];
    function visit(node) {
      if (!node || typeof node !== "object") return;
      if (node.type?.endsWith("CallExpression") && node.callee.property?.name === "subscribe") {
        subscriptions.push(node);
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach(visit);
        else if (value?.type) visit(value);
      }
    }
    visit(ast.program);
    assert.equal(subscriptions.length, 1);
    const [{callee, arguments: args}] = subscriptions;
    assert.equal(callee.object.object.name, "window");
    assert.equal(callee.object.property.name, "terminal");
    assert.deepEqual(args.map(arg => arg.type), ["ArrowFunctionExpression"]);
  });
}

import assert from "node:assert/strict";
import { nextTopologySelection } from "../src/lib/topology-navigation.ts";

const unmodified = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

assert.equal(
  nextTopologySelection({ ...unmodified, key: "ArrowDown" }, "file"),
  "relationship",
  "ArrowDown must advance the topology selection",
);

for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"] as const) {
  assert.equal(
    nextTopologySelection({ ...unmodified, [modifier]: true, key: "ArrowDown" }, "file"),
    undefined,
    `${modifier} + ArrowDown must leave browser and assistive-technology gestures unhandled`,
  );
}

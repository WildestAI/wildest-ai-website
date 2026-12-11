import assert from "node:assert/strict";
import { handleTopologyKey } from "../src/lib/topology-key-handler.ts";
import { nextTopologySelection } from "../src/lib/topology-navigation.ts";

const unmodified = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

assert.equal(
  nextTopologySelection({ ...unmodified, key: "ArrowDown" }, "file"),
  "relationship",
  "ArrowDown must advance the topology selection",
);

for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"] as const) {
  const sideEffects: string[] = [];
  const handled = handleTopologyKey(
    {
      ...unmodified,
      [modifier]: true,
      key: "ArrowDown",
      preventDefault: () => sideEffects.push("preventDefault"),
    },
    "file",
    {
      select: (selection) => sideEffects.push(`select:${selection}`),
      focus: (selection) => sideEffects.push(`focus:${selection}`),
    },
  );

  assert.equal(handled, false, `${modifier} + ArrowDown must remain unhandled`);
  assert.deepEqual(
    sideEffects,
    [],
    `${modifier} + ArrowDown must not prevent the browser gesture or change topology selection/focus`,
  );
}

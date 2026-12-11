export const topologySelections = ["file", "relationship", "symbol"] as const;

export type TopologySelection = typeof topologySelections[number];

export function nextTopologySelection(
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "key">,
  currentSelection: TopologySelection,
): TopologySelection | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return undefined;

  const currentIndex = topologySelections.indexOf(currentSelection);
  if (event.key === "Home") return topologySelections[0];
  if (event.key === "End") return topologySelections[topologySelections.length - 1];
  if (event.key === "ArrowDown" || event.key === "ArrowRight") return topologySelections[(currentIndex + 1) % topologySelections.length];
  if (event.key === "ArrowUp" || event.key === "ArrowLeft") return topologySelections[(currentIndex - 1 + topologySelections.length) % topologySelections.length];
  return undefined;
}

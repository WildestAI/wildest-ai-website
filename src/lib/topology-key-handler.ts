import { nextTopologySelection, type TopologySelection } from "@/lib/topology-navigation";

type TopologyKeyEvent = Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "key" | "preventDefault">;

type TopologyKeyActions = {
  select: (selection: TopologySelection) => void;
  focus: (selection: TopologySelection) => void;
};

export function handleTopologyKey(
  event: TopologyKeyEvent,
  currentSelection: TopologySelection,
  actions: TopologyKeyActions,
): boolean {
  const nextSelection = nextTopologySelection(event, currentSelection);
  if (nextSelection === undefined) return false;

  event.preventDefault();
  actions.select(nextSelection);
  actions.focus(nextSelection);
  return true;
}

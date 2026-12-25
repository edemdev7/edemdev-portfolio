import type { State } from "@/lib/blog/queries";

const names: Record<State, string> = { draft: "Brouillon", published: "Publié", scheduled: "Programmé", archived: "Archivé" };
export const StateTag = ({ state }: { state: State }) => <span className="state" data-state={state}>{names[state]}</span>;

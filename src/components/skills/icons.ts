import { AppWindow, ArrowLeftRight, Atom, Boxes, Braces, Brain, Cable, ChartSpline, Cloud, Code, Coffee, Container, Database, DatabaseZap, FileCode, Flame, FlaskConical, GitBranch, Globe, Infinity as InfinityIcon, Layers, LayoutTemplate, Leaf, MessageSquareText, Monitor, Package, Paintbrush, Puzzle, ReceiptText, Rocket, Route, Server, Sparkles, SquareTerminal, Triangle, Workflow, Zap, type LucideIcon } from "lucide-react";

/** Neutral icons on purpose: technology logos belong to their owners. */
export const skillIcons: Record<string, LucideIcon> = {
  coffee: Coffee, route: Route, layers: Layers, "file-code": FileCode, terminal: SquareTerminal, boxes: Boxes, server: Server, flask: FlaskConical, package: Package, triangle: Triangle,
  atom: Atom, braces: Braces, code: Code, "app-window": AppWindow, paintbrush: Paintbrush, database: Database, "database-zap": DatabaseZap, flame: Flame, leaf: Leaf, puzzle: Puzzle, workflow: Workflow, cable: Cable, receipt: ReceiptText,
  "arrow-left-right": ArrowLeftRight, "layout-template": LayoutTemplate, container: Container, cloud: Cloud, infinity: InfinityIcon, rocket: Rocket, "git-branch": GitBranch, zap: Zap, monitor: Monitor,
  message: MessageSquareText, globe: Globe, sparkles: Sparkles, brain: Brain, chart: ChartSpline,
};

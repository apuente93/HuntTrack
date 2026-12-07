import { Activity, BellDot, BriefcaseBusiness, ChartNoAxesCombined, Compass, ContactRound, FileText, LayoutGrid, Settings, Workflow } from "lucide-react";
export const navigation = [
  { label: "Overview", href: "/", icon: LayoutGrid },
  { label: "Discover", href: "/discovery", icon: Compass },
  { label: "Applications", href: "/applications", icon: BriefcaseBusiness },
  { label: "Resume Studio", href: "/studio", icon: FileText },
  { label: "Contacts", href: "/contacts", icon: ContactRound },
  { label: "Interviews", href: "/interviews", icon: Activity },
  { label: "Analytics", href: "/outcomes", icon: ChartNoAxesCombined },
  { label: "Automation", href: "/automation", icon: Workflow, secondary: true },
  { label: "Needs attention", href: "/attention", icon: BellDot, secondary: true },
  { label: "Settings", href: "/settings", icon: Settings, secondary: true },
] as const;

import { ChevronRight } from "lucide-react";
import { RouteLink } from "./route-link";

export function Breadcrumbs({ current, parent }: { current: string; parent?: { label: string; href: string } }) {
  return <nav className="breadcrumbs" aria-label="Breadcrumb"><RouteLink href="/">Home</RouteLink><ChevronRight size={14} />{parent && <><RouteLink href={parent.href}>{parent.label}</RouteLink><ChevronRight size={14} /></>}<span aria-current="page">{current}</span></nav>;
}

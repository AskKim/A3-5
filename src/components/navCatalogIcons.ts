/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The icons for the phone bottom bar, matched by key to the single nav catalog.
 * PART 2 — FOR AI / DEVELOPERS: Icon component map for `NavIconKey` from `@app/activeNavParent`;
 * shared by the full mobile bar so icon metadata has one home.
 */
import {
  ArrowDownUp,
  BookOpen,
  Calendar,
  CalendarCheck,
  Dna,
  DollarSign,
  FileBarChart2,
  GitFork,
  Home,
  ListChecks,
  ListFilter,
  Package,
  Scale,
  Settings,
  Sparkles,
  StickyNote,
  TrendingUp,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { NavIconKey } from '../app/activeNavParent';

export const NAV_ICONS: Readonly<Record<NavIconKey, LucideIcon>> = {
  home: Home,
  calCheck: CalendarCheck,
  filter: ListFilter,
  sparkles: Sparkles,
  fork: GitFork,
  chart: FileBarChart2,
  checks: ListChecks,
  calendar: Calendar,
  trophy: Trophy,
  trend: TrendingUp,
  scale: Scale,
  note: StickyNote,
  dna: Dna,
  package: Package,
  money: DollarSign,
  users: Users,
  book: BookOpen,
  arrows: ArrowDownUp,
  settings: Settings,
};

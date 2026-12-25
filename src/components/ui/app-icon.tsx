import type { ColorValue } from "react-native";

import {
  AlertCircle,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  FileText,
  Home,
  House,
  IndianRupee,
  LogOut,
  Pencil,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
  X,
} from "lucide-react-native";

const iconMap = {
  home: Home,
  users: Users,
  wrench: Wrench,
  "user-round": UserRound,
  house: House,
  "clipboard-list": ClipboardList,
  "building-2": Building2,
  "file-text": FileText,
  bell: Bell,
  settings: Settings,
  "log-out": LogOut,
  "chevron-right": ChevronRight,
  "calendar-days": CalendarDays,
  "chevron-left": ChevronLeft,
  "edit-2": Pencil,
  search: Search,
  x: X,
  "shield-check": ShieldCheck,
  // Owner dashboard icons
  "check-circle-2": CheckCircle2,
  "indian-rupee": IndianRupee,
  "clock-3": Clock3,
  "alert-circle": AlertCircle,
  "clipboard-check": ClipboardCheck,
} as const;

export type AppIconName = keyof typeof iconMap;

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: ColorValue | null;
  strokeWidth?: number;
}

export function AppIcon({
  name,
  size = 22,
  color,
  strokeWidth = 2,
}: AppIconProps) {
  const IconComponent = iconMap[name];

  const iconColor = typeof color === "string" ? color : "#0E3B2E";

  return (
    <IconComponent size={size} color={iconColor} strokeWidth={strokeWidth} />
  );
}

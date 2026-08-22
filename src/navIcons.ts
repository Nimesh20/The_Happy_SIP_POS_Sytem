import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  ClipboardList,
  Ellipsis,
  LogOut,
  Package,
  Settings,
  ShoppingCart,
  User,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import type { Screen } from "./types";

export const NAV_ICONS: Record<Screen | "more" | "logout" | "account", LucideIcon> = {
  pos: ShoppingCart,
  stock: Package,
  orders: ClipboardList,
  dashboard: BarChart3,
  expenses: Wallet,
  menu: UtensilsCrossed,
  settings: Settings,
  more: Ellipsis,
  logout: LogOut,
  account: User,
};

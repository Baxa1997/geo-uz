import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/helpers/utils";

/**
 * One sidebar row: grey pill when active; icon only (with the label for screen readers) when collapsed. `alert` is a
 * count that asks for the reader's attention, in a red badge (Harakatlar's actions to do: the user, 2 Dec 2026); on a
 * collapsed sidebar it sits on the icon's corner.
 */
export function NavLink({
  href,
  label,
  icon,
  active,
  collapsed,
  badge,
  alert,
  onNavigate,
  className,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  active: boolean;
  collapsed: boolean;
  badge?: string;
  alert?: { count: number; label: string };
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? (alert ? `${label}, ${alert.label}` : label) : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        "relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors [&_svg]:size-[18px]",
        active
          ? "bg-black/[0.06] font-medium text-foreground"
          : "text-foreground/70 hover:bg-black/[0.04] hover:text-foreground",
        collapsed && "justify-center px-0",
        className,
      )}
    >
      {icon}
      {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {!collapsed && badge && <span className="shrink-0 text-[0.65rem] text-foreground/60">{badge}</span>}
      {alert && (
        <span
          className={cn(
            "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-destructive px-1.5 text-[0.7rem] font-semibold text-white tabular-nums",
            collapsed && "absolute top-0.5 right-0.5 h-4 min-w-4 px-1 text-[0.6rem] ring-2 ring-sidebar",
          )}
        >
          <span aria-hidden>{alert.count}</span>
          {!collapsed && <span className="sr-only">{alert.label}</span>}
        </span>
      )}
    </Link>
  );
}

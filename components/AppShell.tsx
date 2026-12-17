import NavLinks from "./NavLinks";
import LogoutButton from "./LogoutButton";
import { OrderAlertsBell, OrderAlertsEnable, OrderAlertsProvider, OrderAlertsToasts } from "./OrderAlerts";

export default function AppShell({ nav, who, role, title, subtitle, badge, brand, alerts, children }: {
  nav: { href: string; label: string; icon: string }[]; who: string; role: string;
  title: string; subtitle?: string; badge?: React.ReactNode; brand?: { name: string; logoUrl?: string }; alerts?: boolean; children: React.ReactNode;
}) {
  const shell = (
    <div className="sh">
      <aside className="sh-side">
        {brand ? (
          <div className="sh-shop">
            {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} /> : <span className="sh-shop-ph">{brand.name.trim().charAt(0).toUpperCase()}</span>}
            <b>{brand.name}</b>
          </div>
        ) : (
          <a className="sh-logo" href="/"><img src="/suvai-logo.png" alt="Suvai Menu" /></a>
        )}
        <div className="sh-label">{brand ? "MENU DASHBOARD" : "SUVAI MENU"}</div>
        <NavLinks items={nav} />
        {alerts && <OrderAlertsBell className="sh-side-bell" />}
        <div className="sh-user">
          <div className="sh-avatar">{who.trim().charAt(0).toUpperCase() || "S"}</div>
          <div className="grow"><b>{who}</b><small>{role}</small></div>
          <LogoutButton />
        </div>
        {!brand && <div className="sh-credit"><span>Suvai Menu</span></div>}
      </aside>
      <div className="sh-main">
        <div className="sh-top">
          <div className="grow"><h3>{title}</h3>{subtitle && <div className="sub">{subtitle}</div>}</div>
          {alerts && (
            <>
              <OrderAlertsBell />
              <OrderAlertsEnable />
            </>
          )}
          {badge}
        </div>
        <div className="sh-body">{children}</div>
      </div>
      {alerts && <OrderAlertsToasts />}
    </div>
  );
  return alerts ? <OrderAlertsProvider>{shell}</OrderAlertsProvider> : shell;
}

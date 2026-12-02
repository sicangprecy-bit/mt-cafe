import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  LayoutDashboard,
  ShoppingBag,
  Coffee,
  Users,
  CreditCard,
  ChartColumn,
  Settings,
  LogOut,
  Store,
  Camera,
  Mail,
  Search,
  Moon,
  Sun,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  CornerDownLeft,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { API_ORIGIN } from "../config";


const API_URL = `${API_ORIGIN}/api`;


/* ------------------------------------------------------------------ */
/* NAVIGATION                                                          */
/* ------------------------------------------------------------------ */

type NavItem = {
  title: string;
  path: string;
  icon: LucideIcon;
  keywords?: string;
  badge?: "orders" | "messages";
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", path: "/admin", icon: LayoutDashboard, keywords: "home overview stats" }],
  },
  {
    label: "Operations",
    items: [
      { title: "Orders", path: "/cashier/orders", icon: ShoppingBag, badge: "orders", keywords: "queue cashier" },
      { title: "Payments", path: "/admin/payments", icon: CreditCard, keywords: "paid money gcash" },
      { title: "Reports", path: "/admin/reports", icon: ChartColumn, keywords: "sales revenue analytics" },
    ],
  },
  {
    label: "Menu",
    items: [
      { title: "Products", path: "/admin/products", icon: Coffee, keywords: "drinks items menu price" },
      { title: "Categories", path: "/admin/categories", icon: Store, keywords: "groups menu" },
    ],
  },
  {
    label: "Community",
    items: [
      { title: "Customers", path: "/admin/customers", icon: Users, keywords: "users accounts" },
      { title: "Messages", path: "/admin/messages", icon: Mail, badge: "messages", keywords: "contact inbox" },
      { title: "Photo Wall", path: "/admin/photos", icon: Camera, keywords: "memories moderation" },
    ],
  },
  {
    label: "System",
    items: [{ title: "Settings", path: "/admin/settings", icon: Settings, keywords: "preferences cafe info" }],
  },
];

const ORDERS_PATH = "/cashier/orders";

/* ------------------------------------------------------------------ */
/* SMALL HELPERS (exported for pages that want them)                   */
/* ------------------------------------------------------------------ */

// Numbers that count up smoothly when they appear or change.
export function CountUp({
  value,
  format = (n: number) => Math.round(n).toLocaleString(),
  duration = 900,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(origin + (value - origin) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = value;
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return <>{format(shown)}</>;
}

function useBadges() {
  const [badges, setBadges] = useState({ orders: 0, messages: 0 });

  useEffect(() => {
    let alive = true;

    const load = async () => {
      const headers = { Authorization: `Bearer ${localStorage.getItem("mtCafeToken") || ""}` };
      const active = ["pending", "confirmed", "preparing", "ready", "out_for_delivery"];

      try {
        const [o, m] = await Promise.all([
          fetch(`${API_URL}/staff/orders`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_URL}/staff/contact-messages`, { headers }).then((r) => r.json()).catch(() => null),
        ]);

        if (!alive) return;

        setBadges({
          orders: o?.success ? (o.orders || []).filter((x: { status: string }) => active.includes(x.status)).length : 0,
          messages: m?.success ? (m.messages || []).filter((x: { isRead: boolean }) => !x.isRead).length : 0,
        });
      } catch {
        /* badges are optional */
      }
    };

    void load();
    const timer = window.setInterval(load, 30000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  return badges;
}

/* ------------------------------------------------------------------ */
/* THE SHELL                                                           */
/* ------------------------------------------------------------------ */

export default function AdminShell({
  children,
  onLogout,
}: {
  children: ReactNode;
  onLogout?: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const badges = useBadges();

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("mtCafeUser") || "{}");
    } catch {
      return {};
    }
  })();
  const adminName: string = user.fullName || user.full_name || "Administrator";
  const role = String(user.role || localStorage.getItem("mtCafeAccess") || "").toLowerCase();
  const isCashier = role.includes("cashier");

  // Cashiers only get the Orders page; admins get everything.
  const groups = useMemo(
    () =>
      isCashier
        ? NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => i.path === ORDERS_PATH) })).filter((g) => g.items.length)
        : NAV_GROUPS,
    [isCashier]
  );
  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem("mtAdminTheme") === "dark";
    } catch {
      return false;
    }
  });
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("mtAdminCollapsed") === "1";
    } catch {
      return false;
    }
  });
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("mtAdminTheme", dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem("mtAdminCollapsed", collapsed ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [collapsed]);

  // Close the mobile drawer whenever the page changes.
  useEffect(() => setDrawer(false), [location.pathname]);

  // Ctrl/Cmd + K opens the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((open) => !open);
      }
      if (e.key === "Escape") {
        setPalette(false);
        setDrawer(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const logout = useCallback(() => {
    if (onLogout) {
      onLogout();
      return;
    }
    localStorage.removeItem("mtCafeToken");
    localStorage.removeItem("mtCafeUser");
    localStorage.removeItem("mtCafeAccess");
    window.dispatchEvent(new Event("authChanged"));
    window.location.assign("/");
  }, [onLogout]);

  // Cards glow where the mouse is.
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = (e.target as HTMLElement).closest<HTMLElement>('div[class*="rounded-2xl"].bg-white');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    card.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const isActive = (path: string) =>
    path === "/admin" ? location.pathname === "/admin" : location.pathname.startsWith(path);

  const current = allItems.find((item) => isActive(item.path));

  const sidebar = (
    <>
      <div className="ad-logo">
        <div className="ad-logo-mark">
          <Coffee size={22} />
        </div>
        <div className="ad-label">
          <strong>M&T Cafe</strong>
          <span>{isCashier ? "Cashier Console" : "Admin Console"}</span>
        </div>
      </div>

      <button className="ad-search" onClick={() => setPalette(true)}>
        <Search size={16} />
        <span className="ad-label">Quick jump…</span>
        <kbd className="ad-label">Ctrl K</kbd>
      </button>

      <nav className="ad-nav">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="ad-group ad-label">{group.label}</p>

            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              const count = item.badge ? badges[item.badge] : 0;

              return (
                <NavLink key={item.path} to={item.path} className={`ad-link ${active ? "active" : ""}`} title={item.title}>
                  {active && <motion.span layoutId="ad-pill" className="ad-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className="ad-link-inner">
                    <Icon size={19} />
                    <span className="ad-label">{item.title}</span>
                    {count > 0 && <span className="ad-badge">{count > 99 ? "99+" : count}</span>}
                  </span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="ad-foot">
        <div className="ad-user">
          <div className="ad-avatar">{adminName.charAt(0).toUpperCase()}</div>
          <div className="ad-label">
            <strong>{adminName}</strong>
            <span>{isCashier ? "Cashier" : "Administrator"}</span>
          </div>
        </div>

        <div className="ad-foot-row">
          <button className="ad-icon-btn" onClick={() => setDark((d) => !d)} title="Toggle dark mode">
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button className="ad-icon-btn" onClick={() => navigate("/")} title="View website">
            <Globe size={17} />
          </button>
          <button className="ad-icon-btn danger" onClick={logout} title="Sign out">
            <LogOut size={17} />
          </button>
          <button className="ad-icon-btn ad-collapse" onClick={() => setCollapsed((c) => !c)} title="Collapse sidebar">
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className={`admin-app ${dark ? "dark" : ""} ${collapsed ? "collapsed" : ""}`}>
      <style>{CSS}</style>

      {/* DESKTOP SIDEBAR + MOBILE DRAWER */}
      <aside className={`ad-side ${drawer ? "open" : ""}`}>{sidebar}</aside>
      {drawer && <div className="ad-scrim" onClick={() => setDrawer(false)} />}

      <div className="admin-content" onMouseMove={onMouseMove}>
        {/* TOP BAR */}
        <div className="ad-topbar">
          <button className="ad-icon-btn ad-burger" onClick={() => setDrawer((d) => !d)} aria-label="Menu">
            {drawer ? <X size={19} /> : <Menu size={19} />}
          </button>

          <div className="ad-crumb">
            <span>{isCashier ? "Cashier" : "Admin"}</span>
            <span className="sep">/</span>
            <strong>{current?.title || "Page"}</strong>
          </div>

          <button className="ad-topsearch" onClick={() => setPalette(true)}>
            <Search size={15} />
            <span>Search or jump to a page</span>
            <kbd>Ctrl K</kbd>
          </button>

          <button className="ad-icon-btn" onClick={() => setDark((d) => !d)} aria-label="Toggle dark mode">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <div className="ad-avatar small">{adminName.charAt(0).toUpperCase()}</div>
        </div>

        {children}
      </div>

      {/* COMMAND PALETTE */}
      <AnimatePresence>
        {palette && (
          <Palette
            items={allItems}
            onClose={() => setPalette(false)}
            onGo={(path) => {
              setPalette(false);
              navigate(path);
            }}
            actions={[
              { title: dark ? "Switch to light mode" : "Switch to dark mode", icon: dark ? Sun : Moon, run: () => setDark((d) => !d) },
              { title: "View website", icon: Globe, run: () => navigate("/") },
              { title: "Sign out", icon: LogOut, run: logout },
            ]}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* COMMAND PALETTE                                                     */
/* ------------------------------------------------------------------ */

function Palette({
  items,
  onClose,
  onGo,
  actions,
}: {
  items: NavItem[];
  onClose: () => void;
  onGo: (path: string) => void;
  actions: { title: string; icon: LucideIcon; run: () => void }[];
}) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = items.filter((i) => !q || `${i.title} ${i.keywords || ""}`.toLowerCase().includes(q)).map((i) => ({
      key: i.path,
      title: i.title,
      hint: "Go to page",
      icon: i.icon,
      run: () => onGo(i.path),
    }));
    const acts = actions
      .filter((a) => !q || a.title.toLowerCase().includes(q))
      .map((a) => ({ key: a.title, title: a.title, hint: "Action", icon: a.icon, run: () => { a.run(); onClose(); } }));
    return [...pages, ...acts];
  }, [query, items, actions, onGo, onClose]);

  useEffect(() => setIndex(0), [query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(rows.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      rows[index]?.run();
    }
  };

  return (
    <motion.div className="ad-pal-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="ad-pal"
        initial={{ opacity: 0, y: -18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12, scale: 0.97 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ad-pal-input">
          <Search size={18} />
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} placeholder="Where do you want to go?" />
          <kbd>Esc</kbd>
        </div>

        <div className="ad-pal-list">
          {rows.length === 0 && <p className="ad-pal-empty">Nothing matches “{query}”.</p>}

          {rows.map((row, i) => {
            const Icon = row.icon;
            return (
              <button key={row.key} className={`ad-pal-row ${i === index ? "on" : ""}`} onMouseEnter={() => setIndex(i)} onClick={row.run}>
                <span className="ad-pal-ico"><Icon size={17} /></span>
                <span className="ad-pal-title">{row.title}</span>
                <span className="ad-pal-hint">{row.hint}</span>
                {i === index && <CornerDownLeft size={14} />}
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* STYLES                                                              */
/* ------------------------------------------------------------------ */

const CSS = String.raw`
.admin-app{--sbw:17rem;--bg:#f4f4f5;--line:#e4e4e7;min-height:100vh;background:var(--bg);color:#18181b;font-feature-settings:"cv11","ss01";transition:background .3s}
.admin-app.collapsed{--sbw:5.25rem}
.admin-app.dark{--bg:#0b0b0d;--line:#2a2a30;color:#f4f4f5}

/* ---------- sidebar ---------- */
.ad-side{position:fixed;inset:0 auto 0 0;width:var(--sbw);z-index:40;display:flex;flex-direction:column;padding:1rem .85rem;
  background:linear-gradient(180deg,#141416 0%,#0a0a0b 100%);color:#fff;border-right:1px solid rgba(255,255,255,.06);
  transition:width .3s cubic-bezier(.2,.8,.2,1),transform .3s cubic-bezier(.2,.8,.2,1)}
.ad-logo{display:flex;align-items:center;gap:.8rem;padding:.4rem .5rem 1rem}
.ad-logo-mark{width:2.6rem;height:2.6rem;border-radius:.9rem;background:#fff;color:#000;display:flex;align-items:center;justify-content:center;flex-shrink:0;
  box-shadow:0 0 0 4px rgba(255,255,255,.08);animation:adFloat 5s ease-in-out infinite}
.ad-logo strong{display:block;font-weight:900;font-size:1.1rem;letter-spacing:-.02em}
.ad-logo span,.ad-user span{display:block;font-size:.7rem;color:#8b8b94}
.ad-search{display:flex;align-items:center;gap:.6rem;width:100%;padding:.65rem .8rem;border-radius:.9rem;background:rgba(255,255,255,.06);color:#a1a1aa;font-size:.82rem;
  border:1px solid rgba(255,255,255,.06);transition:all .2s;margin-bottom:.6rem}
.ad-search:hover{background:rgba(255,255,255,.1);color:#fff}
.ad-search kbd,.ad-topsearch kbd,.ad-pal-input kbd{margin-left:auto;font-size:.65rem;padding:.12rem .4rem;border-radius:.4rem;background:rgba(255,255,255,.1);font-family:inherit;border:1px solid rgba(255,255,255,.12)}
.ad-nav{flex:1;overflow-y:auto;padding:.2rem 0;scrollbar-width:none}
.ad-nav::-webkit-scrollbar{display:none}
.ad-group{font-size:.65rem;letter-spacing:.14em;text-transform:uppercase;color:#55555d;padding:.9rem .7rem .35rem;font-weight:700}
.ad-link{position:relative;display:block;border-radius:.9rem;color:#a1a1aa;margin:.1rem 0;transition:color .2s,transform .2s}
.ad-link:hover{color:#fff;transform:translateX(3px)}
.ad-link.active{color:#000}
.ad-link:hover:not(.active) .ad-link-inner{background:rgba(255,255,255,.07)}
.ad-link-inner{position:relative;z-index:1;display:flex;align-items:center;gap:.75rem;padding:.68rem .85rem;border-radius:.9rem;font-size:.9rem;font-weight:600;transition:background .2s}
.ad-pill{position:absolute;inset:0;border-radius:.9rem;background:#fff;box-shadow:0 8px 24px -8px rgba(255,255,255,.35)}
.ad-badge{margin-left:auto;min-width:1.35rem;height:1.35rem;padding:0 .4rem;border-radius:999px;font-size:.68rem;font-weight:800;display:flex;align-items:center;justify-content:center;
  background:#fff;color:#000;animation:adPulse 2.4s ease-in-out infinite}
.ad-link.active .ad-badge{background:#000;color:#fff}
.ad-foot{border-top:1px solid rgba(255,255,255,.08);padding-top:.8rem}
.ad-user{display:flex;align-items:center;gap:.7rem;padding:.55rem;border-radius:.9rem;background:rgba(255,255,255,.05);margin-bottom:.6rem}
.ad-user strong{display:block;font-size:.85rem;max-width:9.5rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-avatar{width:2.3rem;height:2.3rem;border-radius:50%;background:linear-gradient(135deg,#fff,#a1a1aa);color:#000;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.ad-avatar.small{width:2.3rem;height:2.3rem;background:#000;color:#fff}
.admin-app.dark .ad-avatar.small{background:#fff;color:#000}
.ad-foot-row{display:flex;gap:.4rem}
.ad-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:2.4rem;height:2.4rem;border-radius:.8rem;transition:all .2s;flex-shrink:0}
.ad-side .ad-icon-btn{background:rgba(255,255,255,.06);color:#a1a1aa}
.ad-side .ad-icon-btn:hover{background:rgba(255,255,255,.14);color:#fff;transform:translateY(-2px)}
.ad-side .ad-icon-btn.danger:hover{background:rgba(239,68,68,.25);color:#fca5a5}
.ad-collapse{margin-left:auto}
.admin-app.collapsed .ad-label{display:none}
.admin-app.collapsed .ad-search{justify-content:center}
.admin-app.collapsed .ad-link-inner{justify-content:center;padding-left:0;padding-right:0}
.admin-app.collapsed .ad-badge{position:absolute;top:.15rem;right:.35rem;margin:0;min-width:1.05rem;height:1.05rem;font-size:.58rem}
.admin-app.collapsed .ad-foot-row{flex-direction:column;align-items:center}
.admin-app.collapsed .ad-collapse{margin-left:0}
.admin-app.collapsed .ad-user{justify-content:center}
.admin-app.collapsed .ad-logo{justify-content:center}

/* ---------- content + top bar ---------- */
.admin-content{margin-left:var(--sbw);min-width:0;transition:margin-left .3s cubic-bezier(.2,.8,.2,1)}
.ad-topbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:.75rem;padding:.7rem 1.5rem;
  background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.ad-crumb{display:flex;align-items:center;gap:.5rem;font-size:.85rem;color:#71717a}
.ad-crumb strong{color:inherit;font-weight:800}
.admin-app:not(.dark) .ad-crumb strong{color:#18181b}
.admin-app.dark .ad-crumb strong{color:#fff}
.ad-crumb .sep{opacity:.4}
.ad-topsearch{margin-left:auto;display:flex;align-items:center;gap:.6rem;min-width:17rem;padding:.55rem .8rem;border-radius:.9rem;border:1px solid var(--line);
  background:rgba(127,127,127,.08);color:#71717a;font-size:.82rem;transition:all .2s}
.ad-topsearch:hover{border-color:#71717a;transform:translateY(-1px)}
.ad-topsearch kbd{background:rgba(127,127,127,.15);border-color:var(--line)}
.ad-topbar .ad-icon-btn{border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit}
.ad-topbar .ad-icon-btn:hover{transform:rotate(12deg) scale(1.06)}
.ad-burger{display:none}
.ad-scrim{position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(4px);z-index:35;animation:adFade .2s}

@media (max-width:767px){
  .ad-side{transform:translateX(-100%);width:17rem}
  .ad-side.open{transform:none}
  .admin-app.collapsed .ad-label{display:revert}
  .admin-content{margin-left:0}
  .ad-burger{display:inline-flex}
  .ad-topsearch{min-width:0;padding:.55rem .7rem;margin-left:auto}
  .ad-topsearch span,.ad-topsearch kbd,.ad-crumb .sep,.ad-crumb span:first-child{display:none}
  .ad-topbar{padding:.6rem 1rem}
}

/* ---------- page header becomes a hero ---------- */
.admin-app header.admin-hero{position:relative;overflow:hidden;margin:1.25rem 1.5rem 0;border-radius:1.75rem;border:0;padding:2rem 2rem;color:#fff;
  background:radial-gradient(120% 140% at 0% 0%,#26262b 0%,#0b0b0c 60%);animation:adRise .6s cubic-bezier(.2,.7,.2,1) backwards}
.admin-app header.admin-hero::before,.admin-app header.admin-hero::after{content:"";position:absolute;border-radius:50%;filter:blur(40px);pointer-events:none}
.admin-app header.admin-hero::before{width:18rem;height:18rem;right:-4rem;top:-8rem;background:rgba(255,255,255,.14);animation:adDrift 9s ease-in-out infinite alternate}
.admin-app header.admin-hero::after{width:14rem;height:14rem;left:30%;bottom:-9rem;background:rgba(160,160,255,.16);animation:adDrift 12s ease-in-out infinite alternate-reverse}
.admin-app header.admin-hero>*{position:relative;z-index:1}
.admin-app header.admin-hero h1{color:#fff!important;font-size:clamp(1.6rem,3.2vw,2.4rem);letter-spacing:-.03em}
.admin-app header.admin-hero p{color:#a1a1aa!important}
.admin-app header.admin-hero .text-gray-900{color:#fff!important}
.admin-app header.admin-hero .admin-back{display:none!important}
.admin-app header.admin-hero button,.admin-app header.admin-hero a:not(.admin-back){background:#fff!important;color:#000!important;border-color:transparent!important;box-shadow:0 10px 30px -10px rgba(255,255,255,.35)}
.admin-app header.admin-hero button:hover,.admin-app header.admin-hero a:not(.admin-back):hover{transform:translateY(-2px) scale(1.03)}
.admin-app header.admin-hero .bg-black{background:#fff!important;color:#000!important}
@media (max-width:767px){.admin-app header.admin-hero{margin:1rem 1rem 0;padding:1.4rem 1.25rem;border-radius:1.4rem}}

/* ---------- entrance animations ---------- */
.admin-app main>*{animation:adRise .55s cubic-bezier(.2,.7,.2,1) backwards}
.admin-app main>*:nth-child(1){animation-delay:.03s}.admin-app main>*:nth-child(2){animation-delay:.08s}
.admin-app main>*:nth-child(3){animation-delay:.13s}.admin-app main>*:nth-child(4){animation-delay:.18s}
.admin-app main>*:nth-child(5){animation-delay:.23s}.admin-app main>*:nth-child(n+6){animation-delay:.28s}
.admin-app main .grid>*{animation:adRise .5s cubic-bezier(.2,.7,.2,1) backwards}
.admin-app main .grid>*:nth-child(1){animation-delay:.08s}.admin-app main .grid>*:nth-child(2){animation-delay:.14s}
.admin-app main .grid>*:nth-child(3){animation-delay:.2s}.admin-app main .grid>*:nth-child(4){animation-delay:.26s}
.admin-app main .grid>*:nth-child(5){animation-delay:.32s}.admin-app main .grid>*:nth-child(6){animation-delay:.38s}
.admin-app main .grid>*:nth-child(n+7){animation-delay:.44s}
.admin-app main tbody tr{animation:adFade .4s backwards}

/* ---------- cards: lift + spotlight ---------- */
.admin-app main div[class*="rounded-2xl"].bg-white:not(.overflow-hidden){position:relative;transition:transform .3s cubic-bezier(.2,.8,.2,1),box-shadow .3s,border-color .3s}
.admin-app main div[class*="rounded-2xl"].bg-white:not(.overflow-hidden):hover{transform:translateY(-4px);box-shadow:0 22px 44px -22px rgba(0,0,0,.35);border-color:#18181b}
.admin-app.dark main div[class*="rounded-2xl"].bg-white:not(.overflow-hidden):hover{border-color:#52525b;box-shadow:0 22px 44px -22px rgba(0,0,0,.9)}
.admin-app main div[class*="rounded-2xl"].bg-white:not(.overflow-hidden)::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .35s;
  background:radial-gradient(240px circle at var(--mx,50%) var(--my,50%),rgba(120,120,140,.16),transparent 65%)}
.admin-app main div[class*="rounded-2xl"].bg-white:not(.overflow-hidden):hover::before{opacity:1}
.admin-app main section[class*="rounded-2xl"].bg-white{transition:box-shadow .3s}
.admin-app main section[class*="rounded-2xl"].bg-white:hover{box-shadow:0 18px 40px -26px rgba(0,0,0,.3)}
.admin-app main img{transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.admin-app main div:hover>img,.admin-app main div:hover>div>img{transform:scale(1.04)}

/* ---------- buttons, inputs, rows ---------- */
.admin-app main button,.admin-app .fixed button,.admin-app main a{transition:transform .2s,box-shadow .2s,background-color .2s,color .2s,border-color .2s,opacity .2s}
.admin-app main button:not(:disabled):active,.admin-app .fixed button:not(:disabled):active{transform:scale(.96)}
.admin-app main button.bg-black:not(:disabled):hover,.admin-app .fixed button.bg-black:not(:disabled):hover{transform:translateY(-2px);box-shadow:0 12px 24px -12px rgba(0,0,0,.6)}
.admin-app main button.bg-red-50:hover,.admin-app main button.bg-green-50:hover{transform:translateY(-1px)}
.admin-app input:focus,.admin-app textarea:focus,.admin-app select:focus{box-shadow:0 0 0 4px rgba(120,120,140,.18);outline:none}
.admin-app tbody tr{transition:background-color .2s}
.admin-app tbody tr:hover{background:rgba(127,127,127,.07)}
.admin-app main [class*="rounded-xl"][class*="bg-red-50"],.admin-app main [class*="rounded-xl"][class*="bg-green-50"]{animation:adSlide .4s cubic-bezier(.2,.8,.2,1) backwards}
.admin-app .animate-spin{animation-duration:.7s}

/* ---------- modals ---------- */
.admin-app .fixed.inset-0:not(.ad-scrim):not(.ad-pal-wrap){backdrop-filter:blur(6px);animation:adFade .25s backwards}
.admin-app .fixed.inset-0:not(.ad-scrim):not(.ad-pal-wrap)>div{animation:adPop .35s cubic-bezier(.2,.9,.3,1.2) backwards}

/* ---------- command palette ---------- */
.ad-pal-wrap{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.55);backdrop-filter:blur(6px);display:flex;justify-content:center;align-items:flex-start;padding:12vh 1rem 1rem}
.ad-pal{width:100%;max-width:34rem;border-radius:1.4rem;overflow:hidden;background:#fff;color:#18181b;box-shadow:0 40px 80px -20px rgba(0,0,0,.6);border:1px solid rgba(127,127,127,.25)}
.admin-app.dark .ad-pal{background:#17171a;color:#f4f4f5}
.ad-pal-input{display:flex;align-items:center;gap:.75rem;padding:1rem 1.1rem;border-bottom:1px solid rgba(127,127,127,.2)}
.ad-pal-input input{flex:1;background:transparent!important;border:0!important;box-shadow:none!important;color:inherit!important;font-size:1rem;outline:none}
.ad-pal-input kbd{background:rgba(127,127,127,.15);border-color:rgba(127,127,127,.25)}
.ad-pal-list{max-height:22rem;overflow-y:auto;padding:.5rem}
.ad-pal-row{display:flex;align-items:center;gap:.8rem;width:100%;padding:.65rem .75rem;border-radius:.85rem;text-align:left;transition:background .12s}
.ad-pal-row.on{background:#18181b;color:#fff}
.admin-app.dark .ad-pal-row.on{background:#fff;color:#000}
.ad-pal-ico{width:2rem;height:2rem;border-radius:.65rem;display:flex;align-items:center;justify-content:center;background:rgba(127,127,127,.15)}
.ad-pal-row.on .ad-pal-ico{background:rgba(127,127,127,.3)}
.ad-pal-title{font-weight:700;font-size:.92rem}
.ad-pal-hint{margin-left:auto;font-size:.72rem;opacity:.55}
.ad-pal-empty{padding:1.5rem;text-align:center;font-size:.9rem;opacity:.6}

/* ---------- dark mode: recolor the existing Tailwind classes ---------- */
.admin-app.dark .bg-white{background-color:#17171a!important}
.admin-app.dark .bg-gray-50{background-color:#1d1d21!important}
.admin-app.dark .bg-gray-100{background-color:#25252a!important}
.admin-app.dark .bg-gray-200{background-color:#34343a!important}
.admin-app.dark .text-black,.admin-app.dark .text-gray-900,.admin-app.dark .text-gray-800{color:#f4f4f5!important}
.admin-app.dark .text-gray-700,.admin-app.dark .text-gray-600{color:#d4d4d8!important}
.admin-app.dark .text-gray-500{color:#a1a1aa!important}
.admin-app.dark .text-gray-400,.admin-app.dark .text-gray-300{color:#71717a!important}
.admin-app.dark .border-gray-100,.admin-app.dark .border-gray-200,.admin-app.dark .border-gray-300{border-color:#2a2a30!important}
.admin-app.dark .divide-gray-100>*+*,.admin-app.dark .divide-gray-200>*+*{border-color:#2a2a30!important}
.admin-app.dark input,.admin-app.dark select,.admin-app.dark textarea{background-color:#0f0f11!important;color:#f4f4f5!important;border-color:#2a2a30!important}
.admin-app.dark input::placeholder,.admin-app.dark textarea::placeholder{color:#55555d}
.admin-app.dark .hover\:bg-gray-50:hover,.admin-app.dark .hover\:bg-gray-100:hover{background-color:#222227!important}
.admin-app.dark main .bg-black.text-white,.admin-app.dark .fixed .bg-black.text-white{background-color:#fafafa!important;color:#0a0a0b!important}
.admin-app.dark main .bg-black:not(.text-white){background-color:#fafafa!important}
.admin-app.dark main .text-white:has(>.bg-black){color:#0a0a0b!important}
.admin-app.dark .bg-red-50{background-color:rgba(239,68,68,.14)!important}
.admin-app.dark .bg-green-50,.admin-app.dark .bg-green-100{background-color:rgba(34,197,94,.14)!important}
.admin-app.dark .bg-yellow-50,.admin-app.dark .bg-yellow-100,.admin-app.dark .bg-amber-50,.admin-app.dark .bg-amber-100{background-color:rgba(234,179,8,.14)!important}
.admin-app.dark .bg-blue-50,.admin-app.dark .bg-blue-100,.admin-app.dark .bg-sky-50{background-color:rgba(59,130,246,.15)!important}
.admin-app.dark .bg-red-100{background-color:rgba(239,68,68,.18)!important}
.admin-app.dark .text-red-700,.admin-app.dark .text-red-600{color:#fca5a5!important}
.admin-app.dark .text-green-700,.admin-app.dark .text-green-600{color:#86efac!important}
.admin-app.dark .text-yellow-700,.admin-app.dark .text-amber-700,.admin-app.dark .text-amber-800{color:#fde047!important}
.admin-app.dark .text-blue-700,.admin-app.dark .text-sky-700{color:#93c5fd!important}
.admin-app.dark .border-red-200,.admin-app.dark .border-green-200{border-color:rgba(127,127,127,.25)!important}
.admin-app.dark main div[class*="rounded-2xl"].bg-white{box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}

.admin-app.dark .ad-pal-input input{background:transparent!important;border:0!important;color:#f4f4f5!important}
.admin-app header.admin-hero button,.admin-app header.admin-hero a{transition:transform .2s,box-shadow .2s}

/* ---------- misc ---------- */
.admin-app *{scrollbar-width:thin;scrollbar-color:rgba(127,127,127,.4) transparent}
@keyframes adRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes adFade{from{opacity:0}to{opacity:1}}
@keyframes adPop{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}
@keyframes adSlide{from{opacity:0;transform:translateX(-14px)}to{opacity:1;transform:none}}
@keyframes adFloat{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(-4deg)}}
@keyframes adPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.5)}50%{box-shadow:0 0 0 6px rgba(255,255,255,0)}}
@keyframes adDrift{from{transform:translate(0,0) scale(1)}to{transform:translate(-30px,24px) scale(1.2)}}
@media (prefers-reduced-motion:reduce){.admin-app *,.admin-app *::before,.admin-app *::after{animation:none!important;transition:none!important}}
`;

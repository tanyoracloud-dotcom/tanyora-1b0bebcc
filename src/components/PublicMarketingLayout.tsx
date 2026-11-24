import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import { Brand } from "@/components/Brand";
import { LegalFooter } from "@/components/LegalFooter";
import { Button } from "@/components/ui/button";

const navLinks = [
  { to: "/cloud-storage", label: "Cloud Storage" },
  { to: "/file-sharing", label: "File Sharing" },
  { to: "/creator-program", label: "Creator Program" },
  { to: "/android-app", label: "Android App" },
  { to: "/guides", label: "Guides" },
] as const;

export type Crumb = { label: string; to?: string };

export function PublicMarketingLayout({
  crumbs,
  children,
}: {
  crumbs: ReadonlyArray<Crumb>;
  children: ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div className="landing min-h-screen flex flex-col">
      <a href="#main" className="website-skip">Skip to content</a>
      <header className="website-header">
        <div className="website-container website-header-inner">
          <Link to="/" aria-label="Tanyora home"><Brand /></Link>
          <nav aria-label="Main navigation" className="website-desktop-nav">
            {navLinks.map((item) => (
              <Link key={item.to} to={item.to}>{item.label}</Link>
            ))}
          </nav>
          <div className="website-header-actions">
            <Button asChild variant="ghost" className="website-signin">
              <Link to="/auth" search={{ mode: "login" }}>Sign in</Link>
            </Button>
            <Button asChild className="website-join">
              <Link to="/auth" search={{ mode: "signup" }}>Join us</Link>
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="website-menu-button"
              aria-label={menu ? "Close navigation" : "Open navigation"}
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
            >
              {menu ? <X /> : <Menu />}
            </Button>
          </div>
        </div>
        {menu && (
          <nav className="website-mobile-nav" aria-label="Mobile navigation">
            {navLinks.map((item) => (
              <Link key={item.to} to={item.to} onClick={() => setMenu(false)}>{item.label}</Link>
            ))}
          </nav>
        )}
      </header>

      <main id="main" className="flex-1">
        <nav aria-label="Breadcrumb" className="website-container pt-6">
          <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-primary transition-colors">Home</Link></li>
            {crumbs.map((c) => (
              <li key={c.label} className="inline-flex items-center gap-1.5">
                <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                {c.to ? (
                  <Link to={c.to} className="hover:text-primary transition-colors">{c.label}</Link>
                ) : (
                  <span className="font-medium text-foreground" aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        {children}
      </main>

      <LegalFooter variant="marketing" />
    </div>
  );
}
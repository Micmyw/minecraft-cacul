"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { MenuIcon } from "@/components/icons";
import { GearPixel } from "@/components/icons/gear-pixel";
import { siteConfig } from "@/lib/site-config";

const navigation = [
  { href: "/#calculator", label: "Calculator", className: "nav-calculator" },
  { href: "/minecraft-enchantments", label: "Enchantments" },
  { href: "/#guides", label: "Guides" },
  { href: "/about", label: "About" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const mobileMenuRef = useRef<HTMLDetailsElement>(null);
  const isCurrentPage = (href: string) => {
    if (href === "/#calculator") return pathname === "/";
    if (href.includes("#")) return false;
    return pathname === href;
  };

  return (
    <header className="site-header">
      <div className="page-width header-inner">
        <Link
          className="brand"
          href="/"
          aria-label={`${siteConfig.name} – ${siteConfig.productName}`}
        >
          <span className="brand-mark" aria-hidden="true">
            <GearPixel itemId="anvil" size={38} />
          </span>
          <span className="brand-copy">
            <strong><span className="brand-name-anvil">Anvil</span><span className="brand-name-pilot">Pilot</span></strong>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navigation.map((item) => (
            <Link
              key={item.href}
              className={"className" in item ? item.className : undefined}
              href={item.href}
              aria-current={isCurrentPage(item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <details
          className="mobile-nav-menu"
          ref={mobileMenuRef}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label="More navigation"><MenuIcon size={22} /></summary>
          <nav aria-label="Mobile navigation">
            {navigation.slice(1).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrentPage(item.href) ? "page" : undefined}
                onClick={() => mobileMenuRef.current?.removeAttribute("open")}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

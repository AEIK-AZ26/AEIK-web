"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  Instagram,
  Linkedin,
  LogIn,
  Mail,
  Menu,
  Phone,
  X,
} from "lucide-react";
import SectionLink from "@/components/SectionLink";
import AnchorLink from "@/components/AnchorLink";
import { CONTACT, NAV, type NavItem } from "@/data/brief";

function isActive(link: NavItem, pathname: string) {
  const paths = [link.href, ...(link.match || [])];
  return paths.some((path) => (path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`)));
}

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  // Masaüstü açılan menyu: YALNIZ BİR menyu açıq ola bilər (hover və ya klik).
  const [menu, setMenu] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setExpanded(null);
    setMenu(null);

    // Başqa səhifədən `#bölmə` keçidi ilə gələndə hədəf bölməyə scroll et.
    if (!window.location.hash) return;
    const id = window.location.hash.slice(1);
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 140);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return (
    <>
      {/* ── Üst əlaqə zolağı (yalnız masaüstü, sticky deyil) ── */}
      <div className="hidden bg-[#17214D] text-white/75 lg:block">
        <div className="mx-auto flex h-9 w-full max-w-[1320px] items-center justify-between gap-4 px-8 text-[13px]">
          <div className="flex items-center gap-5">
            <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
              <Mail size={12} /> {CONTACT.email}
            </a>
            <span className="h-3 w-px bg-white/15" />
            <a href={CONTACT.phoneHref} className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
              <Phone size={12} /> {CONTACT.phone}
            </a>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/sertifikat" className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
              <BadgeCheck size={12} /> Sertifikatı yoxla
            </Link>
            <span className="h-3 w-px bg-white/15" />
            <a
              href={CONTACT.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="AEİK Instagram"
              className="transition-colors hover:text-white"
            >
              <Instagram size={13} />
            </a>
            <a
              href={CONTACT.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="AEİK LinkedIn"
              className="transition-colors hover:text-white"
            >
              <Linkedin size={13} />
            </a>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled ? "border-b border-[#D9DCE6] bg-white shadow-[0_2px_10px_rgba(23,33,77,0.06)]" : "border-b border-[#D9DCE6] bg-white"
        }`}
      >
        <div
          className={`mx-auto w-full transition-all duration-300 ${
            "max-w-[1320px]"
          }`}
        >
          <div className="flex h-[64px] w-full items-center justify-between gap-3 px-4 sm:px-6 lg:h-[76px] lg:px-8">
            <Link href="/" aria-label="AEİK ana səhifə" className="relative block h-7 w-[134px] shrink-0 sm:h-8 sm:w-[152px] lg:h-8 lg:w-[152px] xl:h-9 xl:w-[172px]">
              <Image
                src="/assets/logo-primary-trim.png"
                alt="Azərbaycan Elm və İnnovasiya Könüllüləri"
                fill
                sizes="(min-width: 1280px) 172px, 152px"
                className="object-contain object-left"
                priority
              />
            </Link>

            <nav className="hidden items-center gap-1 xl:flex 2xl:gap-2">
              {NAV.map((link) => {
                const active = isActive(link, pathname);
                return (
                  <div
                    key={link.label}
                    className="group relative"
                    onMouseEnter={() => link.children && setMenu(link.label)}
                    onMouseLeave={() => setMenu((current) => (current === link.label ? null : current))}
                    onFocus={() => link.children && setMenu(link.label)}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setMenu((current) => (current === link.label ? null : current));
                      }
                    }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMenu(null)}
                      aria-expanded={link.children ? menu === link.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`relative inline-flex items-center gap-1 px-2 py-2 text-[13.5px] transition-colors xl:px-1.5 2xl:px-3 2xl:text-[14.5px] ${
                        active ? "font-semibold text-[#17214D] underline decoration-2 underline-offset-[10px]" : "font-medium text-[#2E344A] hover:text-[#17214D] hover:underline hover:decoration-2 hover:underline-offset-[10px]"
                      }`}
                    >
                      <span className="relative z-10 whitespace-nowrap">{link.label}</span>
                      {link.children && (
                        <ChevronDown
                          size={12}
                          strokeWidth={2.5}
                          className={`relative z-10 opacity-60 transition-transform duration-300 ${
                            menu === link.label ? "rotate-180" : ""
                          }`}
                        />
                      )}
                    </Link>

                    {link.children && (
                      <div
                        className={`absolute left-1/2 top-full z-50 w-[288px] -translate-x-1/2 pt-2 transition-all duration-200 ${
                          menu === link.label ? "visible opacity-100" : "invisible opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden rounded-[3px] border border-[#D9DCE6] border-t-2 border-t-[#17214D] bg-white py-1.5 shadow-[0_12px_30px_-12px_rgba(23,33,77,0.25)]">
                          {link.children.map((child) =>
                            child.href.startsWith("/#") ? (
                              <SectionLink
                                key={child.label}
                                href={child.href}
                                className="block px-4 py-2 text-[14px] font-semibold text-[#2E344A] transition-colors hover:bg-[#F3F5FA] hover:text-[#17214D]"
                              >
                                {child.label}
                              </SectionLink>
                            ) : (
                              <AnchorLink
                                key={child.label}
                                href={child.href}
                                onClick={() => setMenu(null)}
                                className="block px-4 py-2 transition-colors hover:bg-[#F3F5FA]"
                              >
                                <span className="block text-[14px] font-semibold text-[#17214D]">{child.label}</span>
                                {child.desc && <span className="mt-0.5 block text-[13px] text-[#535A72]">{child.desc}</span>}
                              </AnchorLink>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/elaqe"
                className="hidden h-9 items-center px-2 text-[13.5px] font-semibold text-[#2E344A] transition-colors hover:text-[#17214D] hover:underline 2xl:inline-flex"
              >
                Əlaqə
              </Link>
              <Link
                href="/sertifikat"
                className="hidden h-9 items-center gap-1.5 rounded-[3px] border border-[#D9DCE6] px-3 text-[13px] font-semibold text-[#17214D] transition-colors hover:border-[#17214D] 2xl:inline-flex"
              >
                <BadgeCheck size={14} /> Sertifikat
              </Link>
              <Link
                href="/login"
                className="group hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#17214D] px-4 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#202C63] xl:inline-flex"
              >
                Daxil ol
                <LogIn size={14} className="shrink-0" />
              </Link>
              {/* Mobil header: Daxil ol — düymə kimi (mətn kimi deyil) */}
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                aria-label="Daxil ol"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[3px] bg-[#17214D] px-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#202C63] max-[339px]:px-2.5 xl:hidden"
              >
                <LogIn size={13} />
                <span className="max-[339px]:hidden">Daxil ol</span>
              </Link>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-label="Menyu"
                aria-expanded={open}
                className="rounded-[3px] p-2 text-[#17214D] transition-colors hover:bg-[#F3F5FA] xl:hidden"
              >
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {open && (
            <div className="max-h-[calc(100vh-90px)] overflow-y-auto border-t border-[#F0EEF8] bg-white px-4 pb-6 pt-2 xl:hidden ">
              <nav className="flex flex-col">
                {NAV.map((link) => {
                  const active = isActive(link, pathname);
                  const isOpen = expanded === link.label;
                  return (
                    <div key={link.label} className="border-b border-[#F4F2FB] last:border-0">
                      <div className="flex items-center">
                        <Link
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className={`flex-1 py-3 text-[14px] transition-colors ${
                            active ? "font-semibold text-[#17214D]" : "font-medium text-[#1A1F33]"
                          }`}
                        >
                          {link.label}
                        </Link>
                        {link.children && (
                          <button
                            type="button"
                            onClick={() => setExpanded(isOpen ? null : link.label)}
                            aria-label={`${link.label} alt bölmələri`}
                            aria-expanded={isOpen}
                            className="rounded-lg p-2 text-[#8A83A0] hover:bg-[#F5F3FE]"
                          >
                            <ChevronDown size={16} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                          </button>
                        )}
                      </div>
                      {link.children && isOpen && (
                        <div className="pb-2 pl-2">
                          {link.children.map((child) =>
                            child.href.startsWith("/#") ? (
                              <SectionLink
                                key={child.label}
                                href={child.href}
                                onNavigate={() => setOpen(false)}
                                className="block py-2 text-[14px] text-[#535A72]"
                              >
                                {child.label}
                              </SectionLink>
                            ) : (
                              <AnchorLink
                                key={child.label}
                                href={child.href}
                                onNavigate={() => setOpen(false)}
                                className="block py-2 text-[14px] text-[#535A72]"
                              >
                                {child.label}
                              </AnchorLink>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </nav>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-[3px] bg-[#17214D] text-[15px] font-semibold text-white transition-colors hover:bg-[#202C63] sm:col-span-2"
                >
                  <LogIn size={15} /> Daxil ol
                </Link>
                <Link
                  href="/muraciet"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[3px] border border-[#D9DCE6] text-[14px] font-semibold text-[#17214D]"
                >
                  Müraciət et
                </Link>
                <Link
                  href="/sertifikat"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[3px] border border-[#D9DCE6] text-[14px] font-semibold text-[#17214D]"
                >
                  <BadgeCheck size={14} /> Sertifikatı yoxla
                </Link>
              </div>

              <div className="mt-3 flex flex-col gap-2 bg-[#F3F5FA] p-3.5 text-[14px] text-[#2E344A]">
                <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2">
                  <Mail size={13} className="text-[#2C3A7A]" /> {CONTACT.email}
                </a>
                <a href={CONTACT.phoneHref} className="inline-flex items-center gap-2">
                  <Phone size={13} className="text-[#2C3A7A]" /> {CONTACT.phone}
                </a>
                <Link href="/elaqe" onClick={() => setOpen(false)} className="inline-flex items-center gap-2">
                  <ArrowUpRight size={13} className="text-[#2C3A7A]" /> Əlaqə səhifəsi
                </Link>
                <div className="mt-1 flex items-center gap-3">
                  <a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-[#2C3A7A]">
                    <Instagram size={15} />
                  </a>
                  <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="text-[#2C3A7A]">
                    <Linkedin size={15} />
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
}

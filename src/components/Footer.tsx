import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUp,
  BadgeCheck,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import SectionLink from "@/components/SectionLink";
import { CONTACT, SITE } from "@/data/brief";

const SECTION_LINKS = [
  { label: "Haqqımızda", href: "/haqqimizda" },
  { label: "Tədbirlər", href: "/tedbirler" },
  { label: "Layihələr", href: "/layiheler" },
  { label: "AEİK Jurnalı", href: "/jurnal" },
  { label: "Elmi imkanlar", href: "/elmi-imkanlar" },
  { label: "Tərəfdaşlar", href: "/terefdaslar" },
  { label: "Xəbərlər", href: "/xeberler" },
  { label: "Elanlar", href: "/elanlar" },
];

const SERVICE_LINKS = [
  { label: "Sertifikatı yoxla", href: "/sertifikat" },
  { label: "Əlaqə", href: "/elaqe" },
  { label: "Media haqqında", href: "/media" },
  { label: "Məxfilik siyasəti", href: "/mexfilik" },
];

const JOIN_LINKS = [
  { label: "Müraciət et", href: "/muraciet" },
  { label: "Şəxsi kabinet", href: "/kabinet" },
  { label: "Tezis göndər", href: "/tedbirler/tezis" },
  { label: "Tərəfdaş ol", href: "/terefdaslar" },
];

export default function Footer() {
  return (
    <footer id="elaqe" className="relative bg-[#121A3D] text-white">

      <div className="relative mx-auto w-full max-w-[1320px] px-5 pb-7 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20">

        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-10">
          <div>
            <Link href="/" aria-label="AEİK" className="relative block h-10 w-[189px]">
              <Image
                src="/assets/logo-white-trim.png"
                alt="Azərbaycan Elm və İnnovasiya Könüllüləri"
                fill
                sizes="189px"
                className="object-contain object-left"
              />
            </Link>
            <p className="mt-5 max-w-[320px] text-[14.5px] leading-relaxed text-white/65">
              Elm. Əməkdaşlıq. İnnovasiya. {SITE.motto}
            </p>

            <ul className="mt-5 space-y-2.5 text-[14.5px] text-white/80">
              <li>
                <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-2 transition-colors hover:text-white">
                  <Mail size={13} className="text-white/60" /> {CONTACT.email}
                </a>
              </li>
              <li>
                <a href={`mailto:${CONTACT.journalEmail}`} className="inline-flex items-center gap-2 transition-colors hover:text-white">
                  <Mail size={13} className="text-white/60" /> {CONTACT.journalEmail}
                </a>
              </li>
              <li>
                <a href={CONTACT.phoneHref} className="inline-flex items-center gap-2 transition-colors hover:text-white">
                  <Phone size={13} className="text-white/60" /> {CONTACT.phone}
                </a>
              </li>
              <li className="inline-flex items-center gap-2 text-white/65">
                <MapPin size={13} className="text-white/60" /> Bakı, Azərbaycan
              </li>
            </ul>

            <div className="mt-5 flex items-center gap-2.5">
              <a
                href={CONTACT.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AEİK Instagram"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-white/15 text-white/75 transition-colors hover:border-white/35 hover:text-white"
              >
                <Instagram size={15} />
              </a>
              <a
                href={CONTACT.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AEİK LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-white/15 text-white/75 transition-colors hover:border-white/35 hover:text-white"
              >
                <Linkedin size={15} />
              </a>
              <Link
                href="/sertifikat"
                className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-white/15 px-3 text-[13px] font-semibold text-white/75 transition-colors hover:border-white/35 hover:text-white"
              >
                <BadgeCheck size={13} /> Sertifikat yoxla
              </Link>
            </div>
          </div>

          <div>
            <h4 className="text-[15px] font-semibold text-white">Bölmələr</h4>
            <ul className="mt-4 space-y-2.5">
              {SECTION_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-[14.5px] text-white/80 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[15px] font-semibold text-white">Xidmətlər</h4>
            <ul className="mt-4 space-y-2.5">
              {SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-[14.5px] text-white/80 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <SectionLink href="/#fealiyyet" className="text-[14.5px] text-white/80 transition-colors hover:text-white">
                  Fəaliyyət planı
                </SectionLink>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[15px] font-semibold text-white">Qoşul</h4>
            <ul className="mt-4 space-y-2.5">
              {JOIN_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="text-[14.5px] text-white/80 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-5 max-w-[240px] text-[13px] leading-relaxed text-white/55">{CONTACT.status}.</p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-5 text-[13px] text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Azərbaycan Elm və İnnovasiya Könüllüləri</p>
          <div className="flex flex-wrap items-center gap-3">
            <p>Elm və İnnovasiya Proqramı</p>
            <span className="hidden h-3 w-px bg-white/15 sm:block" />
            <Link href="/mexfilik" className="text-white/60 transition-colors hover:text-white">
              Məxfilik
            </Link>
            <SectionLink href="/" className="inline-flex items-center gap-1 text-white/60 transition-colors hover:text-white">
              Yuxarı <ArrowUp size={12} />
            </SectionLink>
          </div>
        </div>
      </div>
    </footer>
  );
}

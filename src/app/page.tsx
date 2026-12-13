"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, BookOpen, CalendarDays, ChevronRight, FileText, MapPin, UserPlus } from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContentCarousel, { detailHref } from "@/components/ContentCarousel";
import {
  DEFAULT_CONTENT,
  FALLBACK_IMAGE,
  SiteItem,
  cleanImage,
  fetchSiteContent,
  formatDate,
  groupContent,
  isExpired,
} from "@/lib/siteContent";
import { HERO } from "@/data/program";
import { ABOUT, CONTACT, EVENTS, JOURNAL } from "@/data/brief";

/* ───────────────────────── köməkçilər ───────────────────────── */

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];

/** "Dekabr 2026" → { month: 11, year: 2026 }. Tanınmırsa null. */
function parseMonth(label?: string): { month: number; year: number } | null {
  if (!label) return null;
  const clean = label.toLocaleLowerCase("az").replace(/̇/g, "").trim();
  const match = /^([a-zəöüğışç]+)\s+(\d{4})$/.exec(clean);
  if (!match) return null;
  const month = MONTHS.indexOf(match[1]);
  return month === -1 ? null : { month, year: Number(match[2]) };
}

function MediaImage({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cleanImage(src) || FALLBACK_IMAGE}
      alt={alt}
      loading="lazy"
      className={`h-full w-full object-cover ${className}`}
      onError={(e) => {
        const node = e.currentTarget as HTMLImageElement;
        if (!node.src.endsWith(FALLBACK_IMAGE)) node.src = FALLBACK_IMAGE;
      }}
    />
  );
}

const shell = "mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8";

/** Rəsmi bölmə başlığı: solda tünd göy xətt, sağda "hamısı" keçidi. */
function SectionTitle({
  title,
  text,
  href,
  linkLabel,
}: {
  title: string;
  text?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-[720px]">
        <h2 className="border-l-4 border-navy pl-4 font-display text-[26px] font-semibold leading-[1.2] text-navy sm:text-[32px]">
          {title}
        </h2>
        {text && <p className="mt-3 pl-5 text-[16px] leading-[1.6] text-muted">{text}</p>}
      </div>
      {href && linkLabel && (
        <Link href={href} className="inline-flex shrink-0 items-center gap-1 pl-5 text-[15px] font-semibold text-navy-600 hover:underline sm:pl-0">
          {linkLabel}
          <ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { open: "Qeydiyyat açıqdır", soon: "Tezliklə", closed: "Başa çatıb" };

/* ───────────────────────── fəaliyyət planı ───────────────────────── */

function ProgramPlan({ months }: { months: SiteItem[] }) {
  // Bugünkü ay yalnız brauzerdə hesablanır — server və klient eyni HTML versin.
  const [today, setToday] = useState<{ month: number; year: number } | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    setToday({ month: now.getMonth(), year: now.getFullYear() });
  }, []);

  const parsed = months.map((item) => parseMonth(item.subtitle));
  const key = (value: { month: number; year: number }) => value.year * 12 + value.month;
  const currentIndex = today ? parsed.findIndex((value) => value && key(value) === key(today)) : -1;
  const activeIndex = selected ?? (currentIndex >= 0 ? currentIndex : 0);
  const active = months[activeIndex];

  if (!months.length) return null;

  return (
    <div className="mt-8">
      <div className="-mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Fəaliyyət planının ayları">
        <div
          className="grid min-w-[760px] border border-line bg-white"
          style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}
        >
          {months.map((item, index) => {
            const value = parsed[index];
            const isCurrent = index === currentIndex;
            const isPast = !!(today && value && key(value) < key(today));
            const isActive = index === activeIndex;
            const [monthName, year] = (item.subtitle || `Ay ${index + 1}`).split(" ");
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="plan-panel"
                onClick={() => setSelected(index)}
                className={`flex flex-col items-start border-r border-line px-3 py-3.5 text-left transition-colors last:border-r-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy-600 ${
                  isActive ? "bg-navy text-white" : "hover:bg-navy-50"
                }`}
              >
                <span className={`text-[15px] font-semibold ${isActive ? "text-white" : isPast ? "text-[#8A90A6]" : "text-navy"}`}>{monthName}</span>
                <span className={`text-[13px] ${isActive ? "text-white/70" : "text-[#8A90A6]"}`}>{year}</span>
                <span className={`mt-2 text-[12.5px] font-medium ${isActive ? "text-white/85" : "text-muted"}`}>
                  {isCurrent ? "Cari ay" : isPast ? "Keçib" : " "}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {active && (
        <div id="plan-panel" role="tabpanel" aria-live="polite" className="grid gap-2 border-x border-b border-line bg-white px-6 py-6 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-8">
          <p className="text-[14px] font-semibold text-navy-600">{active.subtitle}</p>
          <div className="max-w-[720px]">
            <h3 className="font-display text-[21px] font-semibold leading-[1.3] text-navy">{active.title}</h3>
            {active.text && <p className="mt-2 text-[16px] leading-[1.6] text-muted">{active.text}</p>}
            {active.meta && <p className="mt-3 text-[14px] text-muted">{active.meta}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── səhifə ───────────────────────── */

export default function HomePage() {
  const [content, setContent] = useState<SiteItem[]>(DEFAULT_CONTENT);

  useEffect(() => {
    let cancelled = false;
    fetchSiteContent().then((res) => {
      if (!cancelled) setContent(res.items);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => groupContent(content), [content]);

  // Yalnız tarixi keçməmiş elanlar aktiv siyahıda göstərilir.
  const activeAnnouncements = groups.announcement.filter((item) => !isExpired(item));
  const [leadNews, ...otherNews] = groups.news;

  const quickLinks = [
    { icon: FileText, title: "Tezis göndər", text: "Konfrans və forumlara tezis təqdimatı", href: "/tedbirler/tezis" },
    { icon: BookOpen, title: "AEİK Jurnalı", text: "Elmi icmalların DOI ilə nəşri", href: "/jurnal" },
    { icon: BadgeCheck, title: "Sertifikatı yoxla", text: "İştirak sertifikatının həqiqiliyi", href: "/sertifikat" },
    { icon: UserPlus, title: "Üzvlük müraciəti", text: "Könüllü komandaya qoşulmaq", href: "/muraciet" },
  ];

  const directions = [
    ...ABOUT.what.map((item) => ({
      ...item,
      href: item.title === "AEİK Jurnalı" ? "/jurnal" : item.title === "Böyük tədbirlər" ? "/tedbirler" : "/haqqimizda",
    })),
    {
      title: "Elmi imkanlar",
      text: "Laboratoriyalar xəritəsi, akademik karyera, beynəlxalq təqaüdlər və mentor görüşləri üzrə bələdçilər.",
      href: "/elmi-imkanlar",
    },
  ];

  const facts = [
    { value: CONTACT.participants, label: "iştirakçı AEİK fəaliyyətlərinə qoşulub" },
    { value: String(EVENTS.length), label: "elmi tədbir və layihə təqvimdədir" },
    { value: String(JOURNAL.calendar.length), label: "jurnal buraxılışı 2026–2027 üçün planlaşdırılıb" },
    { value: "9 ay", label: `fəaliyyət planı: ${HERO.period}` },
  ];

  return (
    <div className="min-h-screen bg-white text-[#1A1F33]">
      <Navbar />

      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="border-b border-line bg-navy">
        <div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 lg:min-h-[520px] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="flex flex-col justify-center px-5 py-12 sm:px-6 lg:py-16 lg:pl-[max(2rem,calc((min(100vw,1600px)-1320px)/2+2rem))] lg:pr-14">
            <p className="text-[15px] font-medium text-white/70">Elmi-tədqiqat yönümlü qeyri-hökumət təşkilatı</p>
            <h1 className="mt-4 font-display text-[34px] font-semibold leading-[1.15] text-white sm:text-[44px] lg:text-[48px]">
              Azərbaycan Elm və İnnovasiya Könüllüləri
            </h1>
            <p className="mt-5 max-w-[540px] text-[17px] leading-[1.65] text-white/85">{ABOUT.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/haqqimizda"
                className="inline-flex h-12 items-center rounded-[3px] bg-white px-6 text-[15px] font-semibold text-navy transition-colors hover:bg-navy-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Təşkilat haqqında
              </Link>
              <Link
                href="/tedbirler"
                className="inline-flex h-12 items-center rounded-[3px] border border-white/50 px-6 text-[15px] font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Tədbir təqvimi
              </Link>
            </div>
          </div>
          <div className="relative min-h-[260px] sm:min-h-[360px] lg:min-h-0">
            <MediaImage src="/assets/pages/about-lab-clean.jpg" alt="Laboratoriyada iki gənc tədqiqatçı optik qurğu üzərində işləyir" className="absolute inset-0" />
          </div>
        </div>
      </section>

      {/* ───────────────────────── QUICK ACCESS ───────────────────────── */}
      <section aria-label="Tez keçidlər" className="border-b border-line bg-white">
        <div className={shell}>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map(({ icon: Icon, title, text, href }, index) => (
              <li
                key={title}
                className={`border-line ${index > 0 ? "border-t sm:border-t-0" : ""} ${index >= 2 ? "sm:border-t lg:border-t-0" : ""} ${
                  index > 0 ? "lg:border-l" : ""
                } ${index % 2 === 1 ? "sm:border-l" : ""}`}
              >
                <Link href={href} className={`group flex items-start gap-4 py-6 ${index % 2 === 1 ? "sm:pl-6" : ""} ${index > 0 ? "lg:pl-6" : ""}`}>
                  <Icon size={26} strokeWidth={1.6} className="mt-0.5 shrink-0 text-navy-600" />
                  <span>
                    <span className="block text-[16px] font-bold text-navy group-hover:underline">{title}</span>
                    <span className="mt-1 block text-[14px] leading-snug text-muted">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────────────────── NEWS + ANNOUNCEMENTS ───────────────────────── */}
      <section id="xeberler" className="scroll-mt-24 bg-navy-50 py-14 lg:py-20">
        <div className={`${shell} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-10`}>
          <div>
            <SectionTitle title="Xəbərlər" href="/xeberler" linkLabel="Bütün xəbərlər" />
            {leadNews && (
              <Link href={detailHref(leadNews)} className="group mt-8 grid grid-cols-1 gap-6 border border-line bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:p-5">
                <div className="aspect-[16/10] overflow-hidden bg-line">
                  <MediaImage src={leadNews.image} alt={leadNews.title} />
                </div>
                <div className="flex flex-col">
                  <p className="text-[14px] text-muted">
                    {formatDate(leadNews.date)}
                    {leadNews.subtitle ? ` · ${leadNews.subtitle}` : ""}
                  </p>
                  <h3 className="mt-2 font-display text-[22px] font-semibold leading-[1.3] text-navy group-hover:underline">{leadNews.title}</h3>
                  {leadNews.text && <p className="mt-3 line-clamp-4 text-[16px] leading-[1.6] text-muted">{leadNews.text}</p>}
                </div>
              </Link>
            )}
            <ul className="mt-2 divide-y divide-line">
              {otherNews.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <Link href={detailHref(item)} className="group grid grid-cols-1 gap-1 py-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-4">
                    <span className="text-[14px] text-muted">{formatDate(item.date)}</span>
                    <span>
                      <span className="block text-[17px] font-semibold leading-snug text-navy group-hover:underline">{item.title}</span>
                      {item.text && <span className="mt-1 line-clamp-2 text-[15px] leading-[1.55] text-muted">{item.text}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <aside id="elanlar" className="scroll-mt-24">
            <SectionTitle title="Elanlar" href="/elanlar" linkLabel="Hamısı" />
            {activeAnnouncements.length ? (
              <ul className="mt-8 space-y-3">
                {activeAnnouncements.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link href={detailHref(item)} className="group block border border-l-4 border-line border-l-navy-600 bg-white px-5 py-4">
                      {item.subtitle && <span className="block text-[13.5px] font-semibold text-navy-600">{item.subtitle}</span>}
                      <span className="mt-1 block text-[16.5px] font-semibold leading-snug text-navy group-hover:underline">{item.title}</span>
                      {item.date && (
                        <span className="mt-2 flex items-center gap-1.5 text-[14px] text-muted">
                          <CalendarDays size={15} className="text-navy-600" /> Son tarix: {formatDate(item.date)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-8 text-[16px] leading-[1.6] text-muted">Hazırda açıq elan yoxdur. Yeni elanlar bu bölmədə dərc olunur.</p>
            )}
          </aside>
        </div>
      </section>

      {/* ───────────────────────── DIRECTIONS ───────────────────────── */}
      <section id="haqqimizda" className="scroll-mt-24 bg-white py-14 lg:py-20">
        <div className={shell}>
          <SectionTitle title="Fəaliyyət istiqamətləri" text={ABOUT.paragraphs[0]} href="/haqqimizda" linkLabel="Təşkilat haqqında" />
          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {directions.map((item) => (
              <article key={item.title} className="flex flex-col border-t-2 border-navy pt-5">
                <h3 className="font-display text-[21px] font-semibold leading-[1.3] text-navy">{item.title}</h3>
                <p className="mt-3 text-[15.5px] leading-[1.6] text-muted">{item.text}</p>
                <Link href={item.href} className="mt-auto inline-flex items-center gap-1 pt-4 text-[15px] font-semibold text-navy-600 hover:underline">
                  Ətraflı <ChevronRight size={16} />
                </Link>
              </article>
            ))}
          </div>
          <p className="mt-12 border-t border-line pt-6 text-[14.5px] leading-[1.6] text-muted">
            <span className="font-semibold text-navy">Hüquqi status:</span> {CONTACT.status}.
          </p>
        </div>
      </section>

      {/* ───────────────────────── EVENTS ───────────────────────── */}
      <section id="tedbirler" className="scroll-mt-24 border-t border-line bg-white py-14 lg:py-20">
        <div className={shell}>
          <SectionTitle
            title="Elmi tədbirlər"
            text="Konfrans, forum, master-klas və hackathonlar. Hər tədbirin öz səhifəsi, tarixi və qeydiyyat qaydası var."
            href="/tedbirler"
            linkLabel="Tədbir təqvimi"
          />
          <ul className="mt-6 divide-y divide-line border-y border-line md:hidden">
            {EVENTS.slice(0, 6).map((event) => (
              <li key={event.slug} className="py-4">
                <Link href={`/layiheler/${event.slug}`} className="text-[16.5px] font-semibold leading-snug text-navy hover:underline">
                  {event.title}
                </Link>
                <p className="mt-1 text-[14.5px] text-muted">
                  {event.kind} · {event.place}
                </p>
                <p className="mt-1 text-[14.5px] text-muted">{event.dateNote}</p>
                <span
                  className={`mt-2 inline-block rounded-[3px] px-2 py-0.5 text-[13px] font-semibold ${
                    event.registration || event.thesis ? "bg-navy text-white" : "bg-navy-100 text-navy"
                  }`}
                >
                  {event.thesis ? "Tezis qəbulu açıqdır" : event.registration ? "Qeydiyyat açıqdır" : STATUS_LABEL[event.status] || "Tezliklə"}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-navy text-[14px] text-muted">
                  <th scope="col" className="py-3 pr-4 font-semibold">Tədbir</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Növ</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Tarix</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Məkan</th>
                  <th scope="col" className="py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {EVENTS.slice(0, 6).map((event) => (
                  <tr key={event.slug} className="border-b border-line align-top">
                    <td className="py-4 pr-4">
                      <Link href={`/layiheler/${event.slug}`} className="text-[16px] font-semibold leading-snug text-navy hover:underline">
                        {event.title}
                      </Link>
                    </td>
                    <td className="py-4 pr-4 text-[15px] text-muted">{event.kind}</td>
                    <td className="py-4 pr-4 text-[15px] text-muted">{event.dateNote}</td>
                    <td className="whitespace-nowrap py-4 pr-4 text-[15px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} className="text-navy-600" /> {event.place}
                      </span>
                    </td>
                    <td className="py-4">
                      <span
                        className={`inline-block whitespace-nowrap rounded-[3px] px-2 py-0.5 text-[13px] font-semibold ${
                          event.registration || event.thesis ? "bg-navy text-white" : "bg-navy-100 text-navy"
                        }`}
                      >
                        {event.thesis ? "Tezis qəbulu açıqdır" : event.registration ? "Qeydiyyat açıqdır" : STATUS_LABEL[event.status] || "Tezliklə"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ───────────────────────── FACTS ───────────────────────── */}
      <section aria-label="Rəqəmlərlə AEİK" className="bg-navy text-white">
        <div className={`${shell} py-12 lg:py-14`}>
          <dl className="grid grid-cols-2 gap-y-8 lg:grid-cols-4 lg:divide-x lg:divide-white/20">
            {facts.map((fact) => (
              <div key={fact.label} className="pr-6 lg:px-8 lg:first:pl-0">
                <dt className="sr-only">{fact.label}</dt>
                <dd className="font-display text-[38px] font-semibold leading-none sm:text-[46px]">{fact.value}</dd>
                <dd className="mt-3 max-w-[240px] text-[15px] leading-snug text-white/75">{fact.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────────────────── PROJECTS ───────────────────────── */}
      <section id="layiheler" className="scroll-mt-24 bg-white py-14 lg:py-20">
        <div className={shell}>
          <SectionTitle
            title="Layihələr"
            text="Bir neçə ay davam edən, tərəfdaş qurumlarla birgə həyata keçirilən və nəticəsi hesabatla təqdim olunan layihələr."
            href="/layiheler"
            linkLabel="Bütün layihələr"
          />
          <ContentCarousel variant="project" items={groups.project} className="mt-8" />
        </div>
      </section>

      {/* ───────────────────────── JOURNAL ───────────────────────── */}
      <section id="jurnal" className="scroll-mt-24 bg-navy-50 py-14 lg:py-20">
        <div className={`${shell} grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14`}>
          <div>
            <SectionTitle title="AEİK Jurnalı" />
            <p className="mt-6 text-[16.5px] leading-[1.7] text-[#2E344A]">{JOURNAL.intro}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/jurnal#icmal"
                className="inline-flex h-11 items-center rounded-[3px] bg-navy px-5 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700"
              >
                İcmal göndər
              </Link>
              <a
                href={JOURNAL.links.zenodo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center rounded-[3px] border border-navy/40 bg-white px-5 text-[15px] font-semibold text-navy transition-colors hover:border-navy"
              >
                Zenodo arxivi
              </a>
            </div>
          </div>
          <div className="self-start border border-line bg-white">
            <table className="w-full border-collapse text-left">
              <caption className="bg-navy px-5 py-3 text-left text-[15px] font-semibold text-white">Nəşr təqvimi</caption>
              <thead>
                <tr className="border-b border-line text-[14px] text-muted">
                  <th scope="col" className="px-5 py-3 font-semibold">Buraxılış</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Qəbul</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Nəşr</th>
                </tr>
              </thead>
              <tbody>
                {JOURNAL.calendar.map((row) => (
                  <tr key={row.issue} className="border-b border-line align-top last:border-b-0">
                    <th scope="row" className="px-5 py-4 text-[15px] font-semibold text-navy">{row.issue}</th>
                    <td className="px-5 py-4 text-[15px] text-muted">{row.submission}</td>
                    <td className="px-5 py-4 text-[15px] text-muted">{row.publish}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-line px-5 py-3 text-[13.5px] text-muted">{JOURNAL.note}</p>
          </div>
        </div>
      </section>

      {/* ───────────────────────── PLAN ───────────────────────── */}
      <section id="fealiyyet" className="scroll-mt-24 bg-white py-14 lg:py-20">
        <div className={shell}>
          <SectionTitle
            title="Fəaliyyət planı"
            text={`${HERO.period} dövrü üçün aylıq mərhələlər. Ayı seçərək həmin dövrün işlərinə baxın.`}
          />
          <ProgramPlan months={groups.plan.slice(0, 12)} />
        </div>
      </section>

      {/* ───────────────────────── MEMBERSHIP + PARTNERS ───────────────────────── */}
      <section id="uzvluk" className="scroll-mt-24 border-t border-line bg-white py-14 lg:py-20">
        <div className={`${shell} grid grid-cols-1 gap-6 md:grid-cols-2`}>
          <div className="flex flex-col border border-line p-7 lg:p-9">
            <h2 className="font-display text-[24px] font-semibold text-navy">Üzvlük</h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-muted">
              Bakalavr, magistr və doktorantlar könüllü komandaya qoşula bilər. Müraciətdən sonra tanışlıq görüşü keçirilir və üzv uyğun işçi qrupuna təyin olunur.
            </p>
            <ol className="mt-5 space-y-2 text-[15px] text-[#2E344A]">
              {groups.membership.slice(0, 3).map((step, index) => (
                <li key={step.id} className="flex gap-3">
                  <span className="font-semibold text-navy-600">{index + 1}.</span>
                  <span>
                    {step.title}
                    {step.meta ? <span className="text-muted"> ({step.meta})</span> : null}
                  </span>
                </li>
              ))}
            </ol>
            <Link
              href="/muraciet"
              className="mt-7 inline-flex h-11 items-center self-start rounded-[3px] bg-navy px-5 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700"
            >
              Müraciət formu
            </Link>
          </div>
          <div className="flex flex-col border border-line p-7 lg:p-9">
            <h2 className="font-display text-[24px] font-semibold text-navy">Tərəfdaşlıq</h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-muted">
              Universitetlər, elmi-tədqiqat institutları, dövlət və özəl qurumlarla birgə tədbir, mentorluq və tədqiqat layihələri həyata keçiririk.
            </p>
            <dl className="mt-5 space-y-2 text-[15px] text-[#2E344A]">
              <div className="flex gap-2">
                <dt className="font-semibold text-navy">E-poçt:</dt>
                <dd>
                  <a href={`mailto:${CONTACT.email}`} className="hover:underline">{CONTACT.email}</a>
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-semibold text-navy">Telefon:</dt>
                <dd>
                  <a href={CONTACT.phoneHref} className="hover:underline">{CONTACT.phone}</a>
                </dd>
              </div>
            </dl>
            <Link
              href="/terefdaslar"
              className="mt-7 inline-flex h-11 items-center self-start rounded-[3px] border border-navy/40 px-5 text-[15px] font-semibold text-navy transition-colors hover:border-navy"
            >
              Tərəfdaşlıq imkanları
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

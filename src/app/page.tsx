"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  BookOpen,
  ChevronRight,
  FileText,
  FlaskConical,
  GraduationCap,
  MapPin,
  Presentation,
  UserPlus,
  Users,
} from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContentCarousel, { detailHref } from "@/components/ContentCarousel";
import {
  DEFAULT_CONTENT,
  FALLBACK_IMAGE,
  SiteItem,
  cleanImage,
  excerpt,
  fetchSiteContent,
  formatDate,
  groupContent,
  isExpired,
} from "@/lib/siteContent";
import { DEFAULT_TEAM, TeamMember, teamSlugValue } from "@/lib/team";
import { HERO } from "@/data/program";
import { ABOUT, CONTACT, EVENTS, JOURNAL } from "@/data/brief";

/* ───────────────────────── köməkçilər ───────────────────────── */

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
const MONTHS_SHORT = ["Yan", "Fev", "Mar", "Apr", "May", "İyn", "İyl", "Avq", "Sen", "Okt", "Noy", "Dek"];

/** "Dekabr 2026" → { month: 11, year: 2026 }. Tanınmırsa null. */
function parseMonth(label?: string): { month: number; year: number } | null {
  if (!label) return null;
  const clean = label.toLocaleLowerCase("az").replace(/̇/g, "").trim();
  const match = /^([a-zəöüğışç]+)\s+(\d{4})$/.exec(clean);
  if (!match) return null;
  const month = MONTHS.indexOf(match[1]);
  return month === -1 ? null : { month, year: Number(match[2]) };
}

/** "2026-12-15" → { day: "15", month: "Dek" } */
function dateParts(value?: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "");
  if (!iso) return null;
  return { day: String(Number(iso[3])), month: MONTHS_SHORT[Number(iso[2]) - 1] || "", year: iso[1] };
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
const section = "py-16 lg:py-24";

function SectionHeader({
  title,
  text,
  href,
  linkLabel,
  dark = false,
}: {
  title: string;
  text?: string;
  href?: string;
  linkLabel?: string;
  dark?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-[680px]">
        <span aria-hidden className={`block h-[3px] w-12 ${dark ? "bg-white" : "bg-navy"}`} />
        <h2 className={`mt-5 font-display text-[30px] font-semibold leading-[1.15] sm:text-[38px] ${dark ? "text-white" : "text-navy"}`}>
          {title}
        </h2>
        {text && <p className={`mt-4 text-[16.5px] leading-[1.65] ${dark ? "text-white/75" : "text-muted"}`}>{text}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className={`group inline-flex shrink-0 items-center gap-1.5 text-[15px] font-semibold ${dark ? "text-white" : "text-navy-600"}`}
        >
          <span className="border-b border-current pb-0.5">{linkLabel}</span>
          <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { open: "Qeydiyyat açıqdır", soon: "Tezliklə", closed: "Başa çatıb" };

function eventStatus(event: (typeof EVENTS)[number]) {
  if (event.thesis) return { label: "Tezis qəbulu açıqdır", open: true };
  if (event.registration) return { label: "Qeydiyyat açıqdır", open: true };
  return { label: STATUS_LABEL[event.status] || "Tezliklə", open: false };
}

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
    <div className="mt-10 bg-white shadow-[0_1px_2px_rgba(23,33,77,0.06),0_8px_24px_-12px_rgba(23,33,77,0.12)]">
      <div className="overflow-x-auto" role="tablist" aria-label="Fəaliyyət planının ayları">
        <div className="grid min-w-[760px] border-b border-line" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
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
                className={`relative flex flex-col items-start px-4 py-4 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy-600 ${
                  isActive ? "bg-navy-50" : "hover:bg-navy-50/60"
                }`}
              >
                <span aria-hidden className={`absolute inset-x-0 bottom-[-1px] h-[3px] ${isActive ? "bg-navy" : "bg-transparent"}`} />
                <span className={`text-[15px] font-semibold ${isPast && !isActive ? "text-[#8A90A6]" : "text-navy"}`}>{monthName}</span>
                <span className="text-[13px] text-[#8A90A6]">{year}</span>
                {isCurrent && <span className="mt-2 rounded-[2px] bg-navy px-1.5 py-0.5 text-[11.5px] font-semibold text-white">Cari ay</span>}
              </button>
            );
          })}
        </div>
      </div>

      {active && (
        <div id="plan-panel" role="tabpanel" aria-live="polite" className="grid gap-2 px-6 py-7 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-10 sm:px-8">
          <p className="text-[14px] font-semibold text-navy-600">{active.subtitle}</p>
          <div className="max-w-[720px]">
            <h3 className="font-display text-[22px] font-semibold leading-[1.3] text-navy">{active.title}</h3>
            {active.text && <p className="mt-2 text-[16px] leading-[1.65] text-muted">{active.text}</p>}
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
  const [team, setTeam] = useState<TeamMember[]>(DEFAULT_TEAM);

  useEffect(() => {
    let cancelled = false;
    fetchSiteContent().then((res) => {
      if (!cancelled) setContent(res.items);
    });
    fetch("/api/team", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const data = Array.isArray(json?.data) ? (json.data as TeamMember[]) : [];
        if (!cancelled && data.length) setTeam(data.filter((m) => m.status !== "draft"));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => groupContent(content), [content]);

  // Yalnız tarixi keçməmiş elanlar aktiv siyahıda göstərilir.
  const activeAnnouncements = groups.announcement.filter((item) => !isExpired(item));
  const recentAnnouncements = activeAnnouncements.length ? activeAnnouncements : groups.announcement;
  const [leadNews, ...otherNews] = groups.news;

  const nextEvent = EVENTS.find((event) => event.thesis || event.registration) || EVENTS[0];
  const openIssue = JOURNAL.calendar.find((row) => !/bağlan/i.test(row.submission)) || JOURNAL.calendar[0];

  const highlights = [
    activeAnnouncements[0] && {
      label: "Aktual elan",
      title: activeAnnouncements[0].title,
      meta: activeAnnouncements[0].date ? `Son tarix: ${formatDate(activeAnnouncements[0].date)}` : activeAnnouncements[0].meta || "",
      href: detailHref(activeAnnouncements[0]),
    },
    nextEvent && {
      label: "Növbəti tədbir",
      title: nextEvent.title,
      meta: nextEvent.dateNote,
      href: `/layiheler/${nextEvent.slug}`,
    },
    openIssue && {
      label: "AEİK Jurnalı",
      title: `${openIssue.issue}: icmal qəbulu`,
      meta: openIssue.submission,
      href: "/jurnal",
    },
  ].filter(Boolean) as { label: string; title: string; meta: string; href: string }[];

  const facts = [
    { value: CONTACT.participants, label: "iştirakçı tədbir və proqramlarımıza qoşulub" },
    { value: String(EVENTS.length), label: "elmi tədbir və layihə cari təqvimdədir" },
    { value: String(JOURNAL.calendar.length), label: "jurnal buraxılışı 2026–2027 üçün planlaşdırılıb" },
    { value: "9 ay", label: `davamlı fəaliyyət dövrü: ${HERO.period}` },
  ];

  const directions = [
    { icon: Presentation, title: ABOUT.what[0].title, text: ABOUT.what[0].text, href: "/haqqimizda" },
    { icon: FlaskConical, title: ABOUT.what[1].title, text: ABOUT.what[1].text, href: "/tedbirler" },
    { icon: BookOpen, title: ABOUT.what[2].title, text: ABOUT.what[2].text, href: "/jurnal" },
    {
      icon: GraduationCap,
      title: "Elmi imkanlar",
      text: "Laboratoriyalar xəritəsi, akademik karyera, beynəlxalq təqaüdlər və mentor görüşləri üzrə bələdçilər.",
      href: "/elmi-imkanlar",
    },
  ];

  const services = [
    { icon: FileText, title: "Tezis göndər", href: "/tedbirler/tezis" },
    { icon: BookOpen, title: "İcmal təqdim et", href: "/jurnal#icmal" },
    { icon: BadgeCheck, title: "Sertifikatı yoxla", href: "/sertifikat" },
    { icon: UserPlus, title: "Üzvlük müraciəti", href: "/muraciet" },
  ];

  return (
    <div className="min-h-screen bg-white text-[#1A1F33]">
      <Navbar />

      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="relative isolate overflow-hidden bg-navy">
        <MediaImage
          src="/assets/pages/about-lab-clean.jpg"
          alt=""
          className="absolute inset-0 -z-20 object-[70%_center]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#17214D_0%,rgba(23,33,77,0.94)_38%,rgba(23,33,77,0.55)_68%,rgba(23,33,77,0.25)_100%)] max-lg:bg-[rgba(23,33,77,0.86)]"
        />

        <div className={`${shell} pb-10 pt-16 sm:pt-20 lg:pb-14 lg:pt-28`}>
          <div className="max-w-[660px]">
            <p className="flex items-center gap-3 text-[15px] font-medium text-white/80">
              <span aria-hidden className="h-px w-8 bg-white/60" />
              Azərbaycan Elm və İnnovasiya Könüllüləri
            </p>
            <h1 className="mt-6 font-display text-[38px] font-semibold leading-[1.1] text-white sm:text-[50px] lg:text-[58px]">
              Gənc tədqiqatçılar üçün elmi əməkdaşlıq platforması
            </h1>
            <p className="mt-6 max-w-[560px] text-[17.5px] leading-[1.7] text-white/85">
              Tələbə və gənc alimləri elmi tədbirlər, mentorluq, nəşr və tədqiqat layihələri vasitəsilə bir araya gətiririk.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/haqqimizda"
                className="inline-flex h-[52px] items-center rounded-[2px] bg-white px-7 text-[15.5px] font-semibold text-navy transition-colors hover:bg-navy-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Təşkilat haqqında
              </Link>
              <Link
                href="/tedbirler"
                className="inline-flex h-[52px] items-center rounded-[2px] border border-white/60 px-7 text-[15.5px] font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Tədbir təqvimi
              </Link>
            </div>
          </div>

          {highlights.length > 0 && (
            <ul className="mt-16 grid grid-cols-1 border-t border-white/25 md:grid-cols-3 lg:mt-24">
              {highlights.map((item, index) => (
                <li key={item.label} className={`border-white/25 ${index > 0 ? "border-t md:border-l md:border-t-0" : ""}`}>
                  <Link href={item.href} className={`group block py-6 ${index > 0 ? "md:pl-8" : ""} md:pr-8`}>
                    <span className="text-[13.5px] font-semibold text-white/65">{item.label}</span>
                    <span className="mt-2 line-clamp-2 block text-[17px] font-semibold leading-snug text-white group-hover:underline">
                      {item.title}
                    </span>
                    {item.meta && <span className="mt-2 block text-[14px] text-white/70">{item.meta}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ───────────────────────── FACTS ───────────────────────── */}
      <section aria-label="Rəqəmlərlə AEİK" className="border-b border-line bg-white">
        <div className={shell}>
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {facts.map((fact, index) => (
              <div
                key={fact.label}
                className={`border-line py-9 ${index % 2 === 1 ? "border-l pl-5 sm:pl-8" : "pr-5"} ${index >= 2 ? "border-t lg:border-t-0" : ""} ${
                  index === 2 ? "lg:border-l lg:pl-8" : ""
                } ${index > 0 ? "lg:pl-8" : ""}`}
              >
                <dt className="sr-only">{fact.label}</dt>
                <dd className="font-display text-[34px] font-semibold leading-none text-navy sm:text-[42px]">{fact.value}</dd>
                <dd className="mt-3 max-w-[230px] text-[14.5px] leading-snug text-muted">{fact.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────────────────── ABOUT ───────────────────────── */}
      <section id="haqqimizda" className={`scroll-mt-24 bg-white ${section}`}>
        <div className={`${shell} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20`}>
          <div>
            <SectionHeader title="Missiyamız" />
            <p className="mt-6 font-display text-[22px] leading-[1.5] text-navy">
              Gəncləri elmə yaxınlaşdırmaq və elmi cəmiyyəti hər kəs üçün əlçatan etmək.
            </p>
            <ul className="mt-8 grid grid-cols-2 gap-px bg-line">
              {ABOUT.values.map((value) => (
                <li key={value} className="bg-white py-3 pr-3 text-[15px] font-semibold text-navy">
                  <span aria-hidden className="mr-2 inline-block h-2 w-2 bg-navy-600 align-middle" />
                  {value}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-5 text-[17px] leading-[1.75] text-[#2E344A]">
            {ABOUT.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
            <div className="flex flex-wrap gap-x-8 gap-y-3 border-t border-line pt-6 text-[15px]">
              <Link href="/haqqimizda" className="inline-flex items-center gap-1 font-semibold text-navy-600 hover:underline">
                Təşkilat haqqında <ChevronRight size={16} />
              </Link>
              <Link href="/komanda" className="inline-flex items-center gap-1 font-semibold text-navy-600 hover:underline">
                Komandamız <ChevronRight size={16} />
              </Link>
              <Link href="/haqqimizda#hesabatlar" className="inline-flex items-center gap-1 font-semibold text-navy-600 hover:underline">
                Hesabatlar <ChevronRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── DIRECTIONS ───────────────────────── */}
      <section className={`bg-navy-50 ${section}`}>
        <div className={shell}>
          <SectionHeader title="Fəaliyyət istiqamətləri" text="Elmi maarifləndirmədən nəşrə və tədqiqat layihələrinə qədər dörd əsas istiqamətdə işləyirik." />
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {directions.map(({ icon: Icon, title, text, href }) => (
              <Link
                key={title}
                href={href}
                className="group flex flex-col border border-line bg-white p-7 transition-colors hover:border-navy"
              >
                <Icon size={30} strokeWidth={1.5} className="text-navy-600" />
                <h3 className="mt-6 font-display text-[21px] font-semibold leading-[1.3] text-navy">{title}</h3>
                <p className="mt-3 flex-1 text-[15.5px] leading-[1.6] text-muted">{text}</p>
                <span className="mt-6 inline-flex items-center gap-1 text-[15px] font-semibold text-navy-600">
                  Ətraflı <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────────── NEWS + ANNOUNCEMENTS ───────────────────────── */}
      <section id="xeberler" className={`scroll-mt-24 bg-white ${section}`}>
        <div className={shell}>
          <SectionHeader title="Xəbərlər və elanlar" href="/xeberler" linkLabel="Bütün xəbərlər" />

          <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-14">
            <div>
              {leadNews && (
                <Link href={detailHref(leadNews)} className="group block">
                  <div className="aspect-[16/9] overflow-hidden bg-line">
                    <MediaImage src={leadNews.image} alt={leadNews.title} className="transition-transform duration-500 group-hover:scale-[1.02]" />
                  </div>
                  <p className="mt-5 text-[14px] text-muted">
                    {formatDate(leadNews.date)}
                    {leadNews.subtitle ? ` · ${leadNews.subtitle}` : ""}
                  </p>
                  <h3 className="mt-2 font-display text-[26px] font-semibold leading-[1.25] text-navy group-hover:underline">{leadNews.title}</h3>
                  {leadNews.text && <p className="mt-3 line-clamp-3 text-[16.5px] leading-[1.65] text-muted">{excerpt(leadNews.text, 260)}</p>}
                </Link>
              )}

              <ul className="mt-10 grid grid-cols-1 gap-8 border-t border-line pt-8 sm:grid-cols-3">
                {otherNews.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <Link href={detailHref(item)} className="group block">
                      <div className="aspect-[3/2] overflow-hidden bg-line">
                        <MediaImage src={item.image} alt={item.title} className="transition-transform duration-500 group-hover:scale-[1.03]" />
                      </div>
                      <p className="mt-3 text-[13.5px] text-muted">{formatDate(item.date)}</p>
                      <h4 className="mt-1 line-clamp-3 text-[16.5px] font-semibold leading-snug text-navy group-hover:underline">{item.title}</h4>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <aside id="elanlar" className="scroll-mt-24 lg:border-l lg:border-line lg:pl-10">
              <div className="flex items-baseline justify-between border-b-2 border-navy pb-3">
                <h3 className="font-display text-[22px] font-semibold text-navy">Elanlar</h3>
                <Link href="/elanlar" className="text-[14.5px] font-semibold text-navy-600 hover:underline">
                  Hamısı
                </Link>
              </div>
              <ul className="divide-y divide-line">
                {recentAnnouncements.slice(0, 5).map((item) => {
                  const parts = dateParts(item.date);
                  const expired = isExpired(item);
                  return (
                    <li key={item.id}>
                      <Link href={detailHref(item)} className="group grid grid-cols-[60px_minmax(0,1fr)] gap-4 py-5">
                        <span className={`flex h-[64px] flex-col items-center justify-center ${expired ? "bg-navy-50 text-[#8A90A6]" : "bg-navy text-white"}`}>
                          {parts ? (
                            <>
                              <span className="font-display text-[22px] font-semibold leading-none">{parts.day}</span>
                              <span className="mt-1 text-[12px] font-semibold">{parts.month}</span>
                            </>
                          ) : (
                            <span className="text-[12px] font-semibold">Elan</span>
                          )}
                        </span>
                        <span>
                          <span className={`block text-[13px] font-semibold ${expired ? "text-[#8A90A6]" : "text-navy-600"}`}>
                            {expired ? "Müraciət bitib" : item.subtitle || "Aktiv elan"}
                          </span>
                          <span className="mt-1 line-clamp-3 block text-[15.5px] font-semibold leading-snug text-navy group-hover:underline">
                            {item.title}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {/* ───────────────────────── EVENTS ───────────────────────── */}
      <section id="tedbirler" className={`scroll-mt-24 bg-navy-50 ${section}`}>
        <div className={shell}>
          <SectionHeader
            title="Elmi tədbirlər"
            text="Konfrans, forum, master-klas və hackathonlar. Hər tədbirin öz səhifəsi, tarixi və qeydiyyat qaydası var."
            href="/tedbirler"
            linkLabel="Tədbir təqvimi"
          />
          <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {EVENTS.slice(0, 6).map((event) => {
              const status = eventStatus(event);
              return (
                <li key={event.slug}>
                  <Link
                    href={`/layiheler/${event.slug}`}
                    className="group flex h-full flex-col border border-line border-t-[3px] border-t-navy bg-white p-7 transition-shadow hover:shadow-[0_10px_30px_-14px_rgba(23,33,77,0.35)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-semibold text-navy-600">{event.kind}</span>
                      <span
                        className={`whitespace-nowrap rounded-[2px] px-2 py-0.5 text-[12.5px] font-semibold ${
                          status.open ? "bg-navy text-white" : "bg-navy-100 text-navy"
                        }`}
                      >
                        {status.label}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-[21px] font-semibold leading-[1.3] text-navy group-hover:underline">{event.title}</h3>
                    <p className="mt-3 line-clamp-3 flex-1 text-[15px] leading-[1.6] text-muted">{event.text}</p>
                    <dl className="mt-6 space-y-1.5 border-t border-line pt-4 text-[14px] text-muted">
                      <div className="flex gap-2">
                        <dt className="w-[52px] shrink-0 font-semibold text-navy">Tarix</dt>
                        <dd>{event.dateNote}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="w-[52px] shrink-0 font-semibold text-navy">Məkan</dt>
                        <dd className="inline-flex items-center gap-1">
                          <MapPin size={13} className="text-navy-600" /> {event.place}
                        </dd>
                      </div>
                    </dl>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ───────────────────────── PROJECTS ───────────────────────── */}
      <section id="layiheler" className={`scroll-mt-24 bg-white ${section}`}>
        <div className={shell}>
          <SectionHeader
            title="Layihələr"
            text="Tərəfdaş qurumlarla birgə həyata keçirilən, bir neçə ay davam edən və nəticəsi hesabatla təqdim olunan layihələr."
            href="/layiheler"
            linkLabel="Bütün layihələr"
          />
          <ContentCarousel variant="project" items={groups.project} className="mt-12" />
        </div>
      </section>

      {/* ───────────────────────── JOURNAL ───────────────────────── */}
      <section id="jurnal" className="scroll-mt-24 bg-navy text-white">
        <div className={`${shell} grid grid-cols-1 gap-12 ${section} lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16`}>
          <div>
            <SectionHeader title="AEİK Jurnalı" dark />
            <p className="mt-6 text-[17px] leading-[1.75] text-white/85">{JOURNAL.intro}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jurnal#icmal"
                className="inline-flex h-12 items-center rounded-[2px] bg-white px-6 text-[15px] font-semibold text-navy transition-colors hover:bg-navy-100"
              >
                İcmal göndər
              </Link>
              <a
                href={JOURNAL.links.zenodo}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center rounded-[2px] border border-white/60 px-6 text-[15px] font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                Zenodo arxivi
              </a>
            </div>
          </div>
          <div className="self-start bg-white text-[#1A1F33]">
            <table className="w-full border-collapse text-left">
              <caption className="border-b border-line px-6 pb-4 pt-5 text-left font-display text-[20px] font-semibold text-navy">Nəşr təqvimi</caption>
              <thead>
                <tr className="bg-navy-50 text-[13.5px] text-muted">
                  <th scope="col" className="px-6 py-3 font-semibold">Buraxılış</th>
                  <th scope="col" className="px-6 py-3 font-semibold">Qəbul dövrü</th>
                  <th scope="col" className="px-6 py-3 font-semibold">Nəşr</th>
                </tr>
              </thead>
              <tbody>
                {JOURNAL.calendar.map((row) => (
                  <tr key={row.issue} className="border-t border-line align-top">
                    <th scope="row" className="px-6 py-4 text-[15px] font-semibold text-navy">{row.issue}</th>
                    <td className="px-6 py-4 text-[15px] text-muted">{row.submission}</td>
                    <td className="px-6 py-4 text-[15px] text-muted">{row.publish}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-line px-6 py-4 text-[13.5px] text-muted">{JOURNAL.note}</p>
          </div>
        </div>
      </section>

      {/* ───────────────────────── PLAN ───────────────────────── */}
      <section id="fealiyyet" className={`scroll-mt-24 bg-navy-50 ${section}`}>
        <div className={shell}>
          <SectionHeader
            title="Fəaliyyət planı"
            text={`${HERO.period} dövrü üçün aylıq mərhələlər. Ayı seçərək həmin dövrün işlərinə baxın.`}
          />
          <ProgramPlan months={groups.plan.slice(0, 12)} />
        </div>
      </section>

      {/* ───────────────────────── TEAM ───────────────────────── */}
      {team.length > 0 && (
        <section className={`bg-white ${section}`}>
          <div className={shell}>
            <SectionHeader title="Layihə rəhbərləri" text="Proqram və layihələri idarə edən komanda üzvləri." href="/komanda" linkLabel="Bütün komanda" />
            <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
              {team.slice(0, 4).map((member) => (
                <li key={member.id}>
                  <Link href={`/komanda/${member.slug || teamSlugValue(member.name)}`} className="group block">
                    <div className="aspect-[4/5] overflow-hidden bg-navy-50">
                      {member.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={member.image} alt={member.name} loading="lazy" className="h-full w-full object-cover object-top" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-navy-600">
                          <Users size={40} strokeWidth={1.2} />
                        </span>
                      )}
                    </div>
                    <p className="mt-4 text-[17px] font-semibold text-navy group-hover:underline">{member.name}</p>
                    {member.role && <p className="mt-1 text-[14.5px] text-navy-600">{member.role}</p>}
                    {member.project && <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-muted">{member.project}</p>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ───────────────────────── JOIN ───────────────────────── */}
      <section id="uzvluk" className="scroll-mt-24 border-t border-line bg-white">
        <div className={`${shell} ${section} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20`}>
          <div>
            <SectionHeader title="Bizimlə əməkdaşlıq" />
            <p className="mt-6 text-[17px] leading-[1.7] text-muted">
              Bakalavr, magistr və doktorantlar könüllü komandaya üzv ola bilər. Universitetlər, elmi-tədqiqat institutları, dövlət və
              özəl qurumlar isə tədbir, mentorluq və tədqiqat layihələrində tərəfdaş kimi iştirak edə bilər.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/muraciet"
                className="inline-flex h-12 items-center rounded-[2px] bg-navy px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700"
              >
                Üzvlük müraciəti
              </Link>
              <Link
                href="/terefdaslar"
                className="inline-flex h-12 items-center rounded-[2px] border border-navy/40 px-6 text-[15px] font-semibold text-navy transition-colors hover:border-navy"
              >
                Tərəfdaş olmaq
              </Link>
            </div>
            <p className="mt-8 text-[15px] text-muted">
              Sorğular üçün:{" "}
              <a href={`mailto:${CONTACT.email}`} className="font-semibold text-navy hover:underline">
                {CONTACT.email}
              </a>{" "}
              ·{" "}
              <a href={CONTACT.phoneHref} className="font-semibold text-navy hover:underline">
                {CONTACT.phone}
              </a>
            </p>
          </div>

          <div>
            <h3 className="border-b-2 border-navy pb-3 font-display text-[22px] font-semibold text-navy">Onlayn xidmətlər</h3>
            <ul className="divide-y divide-line">
              {services.map(({ icon: Icon, title, href }) => (
                <li key={title}>
                  <Link href={href} className="group flex items-center gap-4 py-5">
                    <Icon size={24} strokeWidth={1.6} className="shrink-0 text-navy-600" />
                    <span className="flex-1 text-[17px] font-semibold text-navy group-hover:underline">{title}</span>
                    <ChevronRight size={18} className="text-navy-600 transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[13.5px] leading-[1.6] text-muted">
              <span className="font-semibold text-navy">Hüquqi status:</span> {CONTACT.status}.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

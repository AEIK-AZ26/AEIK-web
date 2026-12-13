"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Instagram, Linkedin } from "lucide-react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContentCarousel, { detailHref } from "@/components/ContentCarousel";
import EventCard from "@/components/EventCard";
import {
  DEFAULT_CONTENT,
  FALLBACK_IMAGE,
  cleanImage,
  SiteItem,
  fetchSiteContent,
  formatDate,
  groupContent,
  isExpired,
} from "@/lib/siteContent";
import { ACTIVITIES, HERO, OUTCOMES, ROTATION } from "@/data/program";
import { CONTACT, EVENTS } from "@/data/brief";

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

function SectionHeading({
  title,
  text,
  action,
  tone = "light",
}: {
  title: React.ReactNode;
  text?: string;
  action?: React.ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-[640px]">
        <h2
          className={`font-display text-[30px] font-semibold leading-[1.12] tracking-[-0.015em] sm:text-[38px] lg:text-[44px] ${
            tone === "dark" ? "text-white" : "text-ink"
          }`}
        >
          {title}
        </h2>
        {text && (
          <p className={`mt-4 max-w-[560px] text-[16px] leading-[1.65] ${tone === "dark" ? "text-[#CFC8EA]" : "text-[#555068]"}`}>
            {text}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex shrink-0 items-center gap-1.5 self-start text-[15px] font-semibold text-brand-700 underline decoration-brand-200 decoration-2 underline-offset-[6px] transition-colors hover:decoration-brand-600 sm:self-auto"
    >
      {children}
      <ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </Link>
  );
}

const shell = "mx-auto w-full max-w-[1320px] px-5 sm:px-6 lg:px-8";

/* ───────────────────────── proqram təqvimi ───────────────────────── */

function ProgramCalendar({ months }: { months: SiteItem[] }) {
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

  const stateOf = (index: number) => {
    const value = parsed[index];
    if (!today || !value) return "future";
    const diff = key(value) - key(today);
    return diff < 0 ? "past" : diff === 0 ? "current" : "future";
  };

  if (!months.length) return null;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[22px] font-semibold tracking-[-0.01em] text-ink sm:text-[26px]">Proqram təqvimi</h2>
        <p className="hidden text-[14px] text-[#6B6580] sm:block">{HERO.period}</p>
      </div>

      <div className="-mx-5 mt-5 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="tablist" aria-label="Proqramın ayları">
        <div className="grid min-w-[760px] border-t-2 border-ink" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
          {months.map((item, index) => {
            const state = stateOf(index);
            const isActive = index === activeIndex;
            const [monthName, year] = (item.subtitle || `Ay ${index + 1}`).split(" ");
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="program-month-panel"
                onClick={() => setSelected(index)}
                className={`group relative flex flex-col items-start border-r border-rule px-3 pb-4 pt-3.5 text-left transition-colors last:border-r-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 ${
                  isActive ? "bg-mist" : "hover:bg-mist/60"
                }`}
              >
                {state === "current" && (
                  <span aria-hidden className="marker-sweep absolute inset-x-0 top-0 h-[6px] -translate-y-[4px] bg-marker" />
                )}
                <span
                  className={`text-[15px] font-semibold ${
                    state === "past" ? "text-[#8F8AA3]" : "text-ink"
                  } ${isActive ? "underline decoration-brand-600 decoration-2 underline-offset-[5px]" : ""}`}
                >
                  {monthName}
                </span>
                <span className="mt-0.5 text-[12.5px] text-[#8F8AA3]">{year}</span>
                <span className="mt-2 text-[12.5px] font-medium text-[#6B6580]">
                  {state === "current" ? "İndi" : state === "past" ? "Keçib" : " "}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {active && (
        <div
          id="program-month-panel"
          role="tabpanel"
          aria-live="polite"
          className="grid gap-3 border-b border-rule py-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-8"
        >
          <p className="text-[14px] font-semibold text-brand-700">{active.subtitle}</p>
          <div key={active.id} className="home-rise max-w-[680px]">
            <h3 className="font-display text-[22px] font-semibold leading-[1.25] text-ink">{active.title}</h3>
            {active.text && <p className="mt-2 text-[16px] leading-[1.65] text-[#555068]">{active.text}</p>}
            {active.meta && <p className="mt-3 text-[14px] text-[#6B6580]">{active.meta}</p>}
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

  const about = groups.about[0] || DEFAULT_CONTENT[0];
  const aboutPoints = (about.body || "")
    .split("\n")
    .map((line) => line.replace(/^[-•]\s*/, "").trim())
    .filter(Boolean);

  // Yalnız tarixi keçməmiş elanlar aktiv siyahıda göstərilir.
  const activeAnnouncements = groups.announcement.filter((item) => !isExpired(item));

  const scheduleFor = (group: string) => ROTATION.groups.find((g) => group.startsWith(g.name));

  return (
    <div className="min-h-screen bg-white text-ink">
      <Navbar />

      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="relative -mt-[64px] bg-white pt-[64px] lg:-mt-[76px] lg:pt-[76px]">
        <div className={`${shell} pb-14 pt-10 sm:pt-14 lg:pb-20 lg:pt-20`}>
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
            <div className="home-rise">
              <p className="text-[15px] font-semibold text-brand-700">Azərbaycan Elm və İnnovasiya Könüllüləri</p>
              <h1 className="mt-5 max-w-[760px] font-display text-[44px] font-semibold leading-[1.04] tracking-[-0.025em] text-ink sm:text-[64px] lg:text-[80px]">
                {HERO.title.join(" ")}
              </h1>
              <p className="mt-7 max-w-[540px] text-[17px] leading-[1.65] text-[#4A4560] sm:text-[18px]">{HERO.text}</p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link
                  href="/muraciet"
                  className="inline-flex h-12 items-center rounded-lg bg-brand-600 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Komandaya qoşul
                </Link>
                <Link
                  href={HERO.primary.href}
                  className="inline-flex h-12 items-center rounded-lg border border-rule px-6 text-[15px] font-semibold text-ink transition-colors hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Tədbirlərə bax
                </Link>
              </div>
            </div>

            <aside className="home-rise flex flex-col gap-8 [animation-delay:120ms] lg:pt-11">
              <div className="border-l-2 border-brand-600 pl-5">
                <p className="font-display text-[52px] font-semibold leading-none tracking-[-0.02em] text-ink">{CONTACT.participants}</p>
                <p className="mt-2 text-[15px] leading-snug text-[#555068]">iştirakçı AEİK-in tədbir və proqramlarına qoşulub</p>
              </div>

              {activeAnnouncements.length > 0 && (
                <div>
                  <h2 className="text-[14px] font-semibold text-[#6B6580]">Açıq müraciətlər</h2>
                  <ul className="mt-3 divide-y divide-rule border-y border-rule">
                    {activeAnnouncements.slice(0, 3).map((item) => (
                      <li key={item.id}>
                        <Link href={detailHref(item)} className="group block py-3.5">
                          <span className="block text-[15.5px] font-semibold leading-snug text-ink group-hover:text-brand-700">
                            {item.title}
                          </span>
                          {item.date && (
                            <span className="mt-1 block text-[13.5px] text-[#6B6580]">Son tarix: {formatDate(item.date)}</span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>

          <div id="fealiyyet" className="mt-16 scroll-mt-28 lg:mt-20">
            <ProgramCalendar months={groups.plan.slice(0, 12)} />
          </div>
        </div>
      </section>

      {/* ───────────────────────── ANNOUNCEMENTS ───────────────────────── */}
      <section id="elanlar" className="scroll-mt-24 bg-mist py-16 lg:py-24">
        <div className={shell}>
          <SectionHeading
            title="Elanlar"
            text="Müraciət, qeydiyyat və seçim elanları. Son tarixi keçən elanlar siyahıdan avtomatik çıxır."
            action={<TextLink href="/elanlar">Bütün elanlar</TextLink>}
          />
          {activeAnnouncements.length ? (
            <ContentCarousel variant="announcement" items={activeAnnouncements} className="mt-10" />
          ) : (
            <p className="mt-10 max-w-[560px] text-[16px] leading-[1.65] text-[#555068]">
              Hazırda açıq elan yoxdur. Yeni elanları ilk görmək üçün{" "}
              <a href={CONTACT.instagram} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline underline-offset-4">
                Instagram səhifəmizi
              </a>{" "}
              izləyin.
            </p>
          )}
        </div>
      </section>

      {/* ───────────────────────── EVENTS ───────────────────────── */}
      <section id="tedbirler" className="scroll-mt-24 bg-white py-16 lg:py-24">
        <div className={shell}>
          <SectionHeading
            title="Yaxın tədbirlər"
            text="Forumlar, festivallar və master-klaslar. Hər tədbirin öz səhifəsi və qeydiyyat formu var."
            action={<TextLink href="/tedbirler">Tədbir təqvimi</TextLink>}
          />
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {EVENTS.slice(0, 3).map((event) => (
              <EventCard key={event.slug} event={event} />
            ))}
          </div>
        </div>
      </section>

      {/* ───────────────────────── PROJECTS ───────────────────────── */}
      <section id="layiheler" className="scroll-mt-24 border-t border-rule bg-white py-16 lg:py-24">
        <div className={shell}>
          <SectionHeading
            title="Böyük layihələr"
            text="Elmi forumdan startap akseleratoruna qədər, bir neçə ay davam edən və nəticəsi ölçülən layihələr."
            action={<TextLink href="/layiheler">Bütün layihələr</TextLink>}
          />
          <ContentCarousel variant="project" items={groups.project} className="mt-10" />
        </div>
      </section>

      {/* ───────────────────────── OUTCOMES ───────────────────────── */}
      <section className="bg-night text-white">
        <div className={`${shell} py-16 lg:py-20`}>
          <SectionHeading title={OUTCOMES.title} text={OUTCOMES.text} tone="dark" />
          <dl className="mt-12 grid grid-cols-2 gap-y-10 border-t border-white/15 pt-8 lg:grid-cols-4">
            {OUTCOMES.items.map((item) => (
              <div key={item.label} className="pr-6">
                <dt className="sr-only">{item.label}</dt>
                <dd className="font-display text-[40px] font-semibold leading-none tracking-[-0.02em] sm:text-[52px]">{item.value}</dd>
                <dd className="mt-3 max-w-[220px] text-[15px] leading-snug text-[#CFC8EA]">{item.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ───────────────────────── NEWS ───────────────────────── */}
      <section id="xeberler" className="scroll-mt-24 bg-white py-16 lg:py-24">
        <div className={shell}>
          <SectionHeading
            title="Xəbərlər"
            text="Görüşlər, tərəfdaşlıqlar və yeni formatlar haqqında qısa yazılar."
            action={<TextLink href="/xeberler">Bütün xəbərlər</TextLink>}
          />
          <ContentCarousel variant="news" items={groups.news} className="mt-10" />
        </div>
      </section>

      {/* ───────────────────────── ABOUT ───────────────────────── */}
      <section id="haqqimizda" className="scroll-mt-24 bg-mist py-16 lg:py-24">
        <div className={shell}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            <div className="relative aspect-[2348/1620] w-full overflow-hidden rounded-xl bg-rule">
              <MediaImage src={about.image || "/assets/pages/about-lab-clean.jpg"} alt="Laboratoriyada iki gənc tədqiqatçı birgə işləyir" />
            </div>

            <div>
              <SectionHeading title={about.title} text={about.text} />
              <ul className="mt-7 space-y-3 border-t border-rule pt-6">
                {(aboutPoints.length ? aboutPoints : ["Elmi əməkdaşlıq", "Mentorluq", "İnstitusional dəstək"]).slice(0, 6).map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[16px] leading-[1.55] text-ink">
                    <span aria-hidden className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full bg-brand-600" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-8">
                <TextLink href="/haqqimizda">AEİK haqqında ətraflı</TextLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────────────────── ACTIVITIES ───────────────────────── */}
      <section className="bg-white py-16 lg:py-24">
        <div className={shell}>
          <SectionHeading title="Hər ay keçirilən görüşlər" text={ACTIVITIES.text} />

          <div className="mt-10 border-t-2 border-ink">
            {ACTIVITIES.items.map((item) => {
              const schedule = scheduleFor(item.group);
              return (
                <article
                  key={item.title}
                  className="grid grid-cols-1 gap-2 border-b border-rule py-6 md:grid-cols-[200px_minmax(0,1fr)_300px] md:gap-8"
                >
                  <h3 className="font-display text-[22px] font-semibold leading-tight text-ink">{item.title}</h3>
                  <div>
                    <p className="text-[16px] leading-[1.6] text-[#4A4560]">{item.text}</p>
                    <p className="mt-2 text-[14px] text-[#6B6580]">{item.audience}</p>
                  </div>
                  <p className="text-[14px] leading-snug text-[#6B6580] md:text-right">
                    <span className="font-semibold text-ink">{schedule ? schedule.schedule : item.group}</span>
                    {schedule && (
                      <>
                        <br />
                        {schedule.months}
                      </>
                    )}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────────────────────── MEMBERSHIP ───────────────────────── */}
      <section id="uzvluk" className="scroll-mt-24 bg-mist py-16 lg:py-24">
        <div className={shell}>
          <SectionHeading
            title="Komandaya necə qoşulmaq olar"
            text="Elmi maraq və komanda ilə işləmək istəyi kifayətdir. Müraciətdən sonra sizi uyğun qrupa yönləndiririk."
          />

          <ol className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
            {groups.membership.slice(0, 5).map((step, index) => (
              <li key={step.id} className="border-t-2 border-ink pt-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-[40px] font-semibold leading-none text-brand-600">{index + 1}</span>
                  {step.meta && <span className="text-[14px] text-[#6B6580]">{step.meta}</span>}
                </div>
                <h3 className="mt-4 text-[19px] font-bold text-ink">{step.title}</h3>
                {step.text && <p className="mt-2 text-[16px] leading-[1.6] text-[#4A4560]">{step.text}</p>}
              </li>
            ))}
          </ol>

          <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              href="/muraciet"
              className="inline-flex h-12 items-center rounded-lg bg-brand-600 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Müraciət formunu aç
            </Link>
            <p className="text-[15px] text-[#555068]">Formu doldurmaq təxminən 5 dəqiqə çəkir.</p>
          </div>
        </div>
      </section>

      {/* ───────────────────────── SOCIAL ───────────────────────── */}
      <section className="bg-white py-16 lg:py-20">
        <div className={shell}>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-14">
            <div>
              <SectionHeading
                title="Tədbirlərdən görüntülər"
                text="Görüş və tədbirlərin fotoları ilk olaraq Instagram-da paylaşılır. Elmi və peşəkar yeniliklər isə LinkedIn səhifəmizdədir."
              />
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={CONTACT.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-ink px-5 text-[15px] font-semibold text-white transition-colors hover:bg-[#2E2552]"
                >
                  <Instagram size={17} /> @aeikvolunteer
                </a>
                <a
                  href={CONTACT.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-rule px-5 text-[15px] font-semibold text-ink transition-colors hover:border-ink"
                >
                  <Linkedin size={17} /> LinkedIn
                </a>
              </div>
            </div>

            <div className="grid grid-cols-6 grid-rows-2 gap-3">
              {[
                { src: "/assets/pages/about-lab-clean.jpg", alt: "Laboratoriya işi", span: "col-span-4 row-span-2" },
                { src: "/assets/pages/project-forum-clean.jpg", alt: "Elmi forum", span: "col-span-2" },
                { src: "/assets/pages/project-startup-clean.jpg", alt: "Startap akseleratoru", span: "col-span-2" },
              ].map((photo) => (
                <a
                  key={photo.src}
                  href={CONTACT.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`relative block min-h-[120px] overflow-hidden rounded-lg bg-rule ${photo.span}`}
                  aria-label={`${photo.alt} — Instagram-da bax`}
                >
                  <MediaImage src={photo.src} alt={photo.alt} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

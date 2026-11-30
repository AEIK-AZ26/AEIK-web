"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Mail, X } from "lucide-react";
import { CONTACT } from "@/data/brief";
import { TeamMember, teamSlugValue } from "@/lib/team";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function memberSlug(member: TeamMember) {
  return member.slug || teamSlugValue(member.name);
}

function paragraphs(text: string) {
  return String(text || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function TeamGrid({ members }: { members: TeamMember[] }) {
  const [active, setActive] = useState<TeamMember | null>(null);
  const close = useCallback(() => setActive(null), []);

  useEffect(() => {
    if (!active) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [active]);

  if (!members.length) {
    return (
      <p className="rounded-[22px] border border-dashed border-[#DCD7EF] bg-white/60 px-5 py-10 text-center text-[12.5px] font-semibold text-[#6E6788]">
        Komanda məlumatı tezliklə əlavə olunacaq.
      </p>
    );
  }

  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {members.map((leader) => (
          <article
            key={leader.id}
            className="group relative flex flex-col overflow-hidden rounded-[22px] border border-[#EAE7F7] bg-white transition-shadow hover:premium-shadow-soft"
          >
            <button
              type="button"
              onClick={() => setActive(leader)}
              aria-label={`${leader.name} — ətraflı oxu`}
              className="absolute inset-0 z-10 rounded-[22px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
            />
            <div className="relative aspect-square w-full overflow-hidden bg-[#F4F2FC]">
              {leader.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={leader.image}
                  alt={leader.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-[34px] font-extrabold tracking-[-0.02em] text-brand-600/60">
                  {initials(leader.name)}
                </span>
              )}
              {leader.role && (
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-brand-700 backdrop-blur">
                  {leader.role}
                </span>
              )}
            </div>
            <div className="flex flex-1 flex-col p-4">
              <p className="text-[13.5px] font-extrabold tracking-[-0.01em] text-ink">{leader.name}</p>
              {leader.project && (
                <p className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-brand-600">
                  {leader.project}
                </p>
              )}
              {leader.text && (
                <p className="mt-2 line-clamp-4 flex-1 text-[11.5px] leading-[1.75] text-[#5E5776]">
                  {leader.text}
                </p>
              )}
              <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-600 group-hover:text-brand-700">
                Ətraflı oxu
                <ArrowUpRight
                  size={12}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
            </div>
          </article>
        ))}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center overflow-y-auto bg-[#160F2E]/60 backdrop-blur-sm sm:items-center sm:p-6"
          role="presentation"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-member-modal-name"
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-[26px] bg-white shadow-2xl sm:rounded-[26px]"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Bağla"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-ink shadow-sm transition-colors hover:bg-white"
            >
              <X size={16} />
            </button>

            <div className="grid sm:grid-cols-[190px_minmax(0,1fr)]">
              <div className="relative aspect-square w-full overflow-hidden bg-[#F4F2FC] sm:aspect-auto sm:h-full">
                {active.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={active.image} alt={active.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-[40px] font-extrabold tracking-[-0.02em] text-brand-600/50">
                    {initials(active.name)}
                  </span>
                )}
              </div>

              <div className="p-5 sm:p-6">
                {active.role && (
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand-600">{active.role}</p>
                )}
                <h3
                  id="team-member-modal-name"
                  className="mt-1.5 text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-ink"
                >
                  {active.name}
                </h3>
                {active.project && (
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A83A0]">
                    {active.project}
                  </p>
                )}

                <div className="mt-4 max-h-[42vh] space-y-3 overflow-y-auto pr-1">
                  {paragraphs(active.text).length ? (
                    paragraphs(active.text).map((paragraph, index) => (
                      <p
                        key={`${index}-${paragraph.slice(0, 12)}`}
                        className="text-[13px] leading-[1.85] text-[#4E4768]"
                      >
                        {paragraph}
                      </p>
                    ))
                  ) : (
                    <p className="text-[12.5px] leading-relaxed text-[#8A83A0]">
                      Ətraflı bio tezliklə əlavə olunacaq.
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <a
                    href={`mailto:${active.email || CONTACT.email}?subject=${encodeURIComponent(
                      `${active.name}${active.project ? ` — ${active.project}` : ""}`
                    )}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-4 text-[11.5px] font-bold text-white transition-colors hover:bg-brand-700"
                  >
                    <Mail size={13} /> Əlaqə saxla
                  </a>
                  <Link
                    href={`/komanda/${memberSlug(active)}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E4E0F2] bg-white px-4 text-[11.5px] font-bold text-ink transition-colors hover:border-brand-200 hover:text-brand-700"
                  >
                    Tam profil <ArrowUpRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, Home, Mail, Search } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { CONTACT } from "@/data/brief";

export const metadata: Metadata = {
  title: "404 — Səhifə tapılmadı",
  description: "Axtardığınız səhifə tapılmadı. AEİK-in əsas bölmələrinə keçid edin.",
  robots: { index: false, follow: false },
};

const LINKS = [
  { label: "Elanlar", href: "/elanlar", text: "Aktiv imkanlar və müraciətlər" },
  { label: "Tədbirlər", href: "/tedbirler", text: "Forum, konfrans və master-klaslar" },
  { label: "Layihələr", href: "/layiheler", text: "Böyük layihələr və nəticələr" },
  { label: "Komanda", href: "/komanda", text: "Layihə rəhbərləri və rollar" },
];

export default function NotFound() {
  return (
    <PageShell>
      <section className="hero-mesh relative -mt-[64px] overflow-hidden pt-[64px] lg:-mt-[76px] lg:pt-[76px]">
        <div className="pointer-events-none absolute -left-24 top-16 h-64 w-64 rounded-full bg-brand-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 -top-10 h-72 w-72 rounded-full bg-[#9C8AF8]/20 blur-3xl" />

        <div className="relative mx-auto w-full max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/80 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-brand-700 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                Xəta 404
              </span>

              <h1 className="mt-5 text-[34px] font-extrabold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[46px] lg:text-[58px]">
                Bu səhifə
                <br />
                <span className="text-gradient">tapılmadı.</span>
              </h1>

              <p className="mt-5 max-w-[520px] text-[13px] leading-[1.85] text-[#4E4768] sm:text-[14.5px]">
                Keçid köhnəlib, ünvan səhv yazılıb və ya səhifə başqa bölməyə köçürülüb. Aşağıdaki
                bölmələrdən davam edin — axtardığınız məlumat çox güman oradadır.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/"
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-[12.5px] font-bold text-white shadow-[0_18px_34px_-20px_rgba(101,82,245,0.9)] transition-all hover:bg-brand-700"
                >
                  <Home size={15} /> Ana səhifə
                  <ArrowRight size={15} strokeWidth={2.5} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                <a
                  href={`mailto:${CONTACT.email}?subject=${encodeURIComponent("Saytda xəta: 404")}`}
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/80 bg-white/85 px-6 text-[12.5px] font-bold text-ink backdrop-blur transition-colors hover:border-brand-200 hover:text-brand-700"
                >
                  <Mail size={15} /> Xəbər ver
                </a>
              </div>
            </div>

            <div className="relative">
              <div className="relative overflow-hidden rounded-[26px] border border-white/70 bg-gradient-to-br from-[#F1EEFE] via-[#EBE6FE] to-[#E4DDFD] px-6 py-8 shadow-[0_36px_70px_-46px_rgba(32,26,63,0.55)] lg:rounded-[30px] lg:px-8 lg:py-10">
                <div className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full bg-white/60 blur-3xl" />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-brand-700">
                      AEİK / naviqasiya
                    </span>
                    <Compass size={18} className="text-brand-600" />
                  </div>

                  <p className="mt-4 text-[86px] font-extrabold leading-none tracking-[-0.06em] text-white/70 sm:text-[104px]">
                    404
                  </p>

                  <div className="mt-2 h-px w-full bg-white/60" />

                  <div className="mt-4 space-y-2.5">
                    {[
                      { icon: Search, text: "Ünvanı yoxlayın və ya əsas bölmələrdən istifadə edin" },
                      { icon: ArrowUpRight, text: "Köhnə linklər yeni səhifələrə yönləndirilmir" },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <p key={item.text} className="flex items-start gap-2 text-[11.5px] leading-relaxed text-[#4E4768]">
                          <Icon size={13} className="mt-0.5 shrink-0 text-brand-600" />
                          {item.text}
                        </p>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#EAE7F7] bg-white/85 px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:bg-white hover:shadow-[0_22px_44px_-34px_rgba(32,26,63,0.5)]"
              >
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-bold text-ink group-hover:text-brand-700">
                    {link.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-[#8A83A0]">{link.text}</span>
                </span>
                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-brand-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}

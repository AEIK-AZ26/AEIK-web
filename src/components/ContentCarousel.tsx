"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperClass } from "swiper";
import { A11y, Keyboard, Navigation, Pagination } from "swiper/modules";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import { FALLBACK_IMAGE, cleanImage, SiteItem, SiteSection, excerpt, formatDate, isExpired, itemSlug } from "@/lib/siteContent";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const DETAIL_BASE: Partial<Record<SiteSection, string>> = {
  announcement: "/elanlar",
  news: "/xeberler",
  project: "/layiheler",
};

/** Məzmun kartının detal səhifəsi (xarici link varsa o saxlanılır). */
export function detailHref(item: SiteItem) {
  if (item.link && /^https?:\/\//i.test(item.link)) return item.link;
  const base = DETAIL_BASE[item.sec];
  return base ? `${base}/${encodeURIComponent(itemSlug(item))}` : "/";
}

function Thumb({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={cleanImage(src) || FALLBACK_IMAGE}
      alt={alt}
      loading="lazy"
      className={`h-full w-full object-cover ${className}`}
      onError={(event) => {
        const node = event.currentTarget as HTMLImageElement;
        if (!node.src.endsWith(FALLBACK_IMAGE)) node.src = FALLBACK_IMAGE;
      }}
    />
  );
}

export function AnnouncementCard({ item }: { item: SiteItem }) {
  const external = /^https?:\/\//i.test(item.link || "");
  const expired = isExpired(item);
  return (
    <Link
      href={detailHref(item)}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex h-full flex-col overflow-hidden rounded-[3px] border border-[#D9DCE6] bg-white transition-colors hover:border-[#BFB8D6] sm:flex-row"
    >
      {item.image && (
        <div className="relative h-40 w-full shrink-0 overflow-hidden bg-[#EFECFA] sm:h-auto sm:w-[42%]">
          <Thumb src={item.image} alt={item.title} className="transition-transform duration-500 group-hover:scale-105" />
          
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col p-5">
        {item.subtitle && (
          <p className="text-[14px] font-semibold text-[#2C3A7A]">{item.subtitle}</p>
        )}
        <h3 className="mt-1.5 font-display text-[20px] font-semibold leading-[1.25] text-[#17214D] group-hover:underline">
          {item.title}
        </h3>
        {item.text && <p className="mt-2.5 line-clamp-3 text-[15px] leading-[1.6] text-[#535A72]">{item.text}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="inline-flex items-center gap-1.5 text-[14px] text-[#535A72]">
            <CalendarDays size={15} className="text-[#2C3A7A]" />
            {item.date ? formatDate(item.date) : item.meta || "Davam edir"}
            {expired && (
              <span className="rounded bg-[#F4F3F9] px-2 py-0.5 text-[13px] font-semibold text-[#535A72]">
                Bitib
              </span>
            )}
          </span>
          <ArrowUpRight size={18} className="text-[#2C3A7A] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
}

export function NewsCard({ item }: { item: SiteItem }) {
  const external = /^https?:\/\//i.test(item.link || "");
  return (
    <Link
      href={detailHref(item)}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex h-full flex-col"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[3px] bg-[#E3E0EE]">
        <Thumb src={item.image} alt={item.title} />
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-[14px] text-[#535A72]">
          {item.date ? formatDate(item.date) : "Xəbər"}
          {item.subtitle ? ` · ${item.subtitle}` : ""}
        </p>
        <h3 className="mt-1.5 font-display text-[20px] font-semibold leading-[1.3] text-[#17214D] group-hover:underline">{item.title}</h3>
        {item.text && <p className="mt-2 line-clamp-3 text-[15px] leading-[1.6] text-[#535A72]">{excerpt(item.text)}</p>}
      </div>
    </Link>
  );
}

export function ProjectCard({ item }: { item: SiteItem }) {
  const external = /^https?:\/\//i.test(item.link || "");
  return (
    <Link
      href={detailHref(item)}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex h-full flex-col"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[3px] bg-[#17214D]">
        <Thumb src={item.image} alt={item.title} />
      </div>

      <div className="flex flex-1 flex-col pt-5">
        {item.subtitle && <p className="text-[14px] font-semibold text-[#2C3A7A]">{item.subtitle}</p>}
        <h3 className="mt-1.5 font-display text-[22px] font-semibold leading-[1.2] text-[#17214D] group-hover:underline lg:text-[24px]">
          {item.title}
        </h3>
        {item.text && <p className="mt-2.5 text-[15px] leading-[1.6] text-[#535A72]">{excerpt(item.text)}</p>}
        {item.meta && <p className="mt-4 line-clamp-2 border-t border-[#D9DCE6] pt-3 text-[14px] leading-relaxed text-[#535A72]">{item.meta}</p>}

      </div>
    </Link>
  );
}

export type CarouselVariant = "announcement" | "news" | "project";

const BREAKPOINTS: Record<CarouselVariant, Record<number, { slidesPerView: number; spaceBetween: number }>> = {
  announcement: {
    0: { slidesPerView: 1, spaceBetween: 14 },
    1024: { slidesPerView: 2, spaceBetween: 20 },
  },
  news: {
    0: { slidesPerView: 1, spaceBetween: 14 },
    640: { slidesPerView: 2, spaceBetween: 16 },
    1024: { slidesPerView: 3, spaceBetween: 20 },
  },
  project: {
    0: { slidesPerView: 1, spaceBetween: 14 },
    768: { slidesPerView: 2, spaceBetween: 18 },
    1280: { slidesPerView: 3, spaceBetween: 20 },
  },
};

interface ContentCarouselProps {
  items: SiteItem[];
  variant: CarouselVariant;
  className?: string;
}

export default function ContentCarousel({ items, variant, className = "" }: ContentCarouselProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const prevId = `${uid}-prev`;
  const nextId = `${uid}-next`;
  const dotsId = `${uid}-dots`;

  // Bütün slaydlar bir ekrana sığanda Swiper naviqasiyanı "kilidləyir" və
  // düymələri gizlədir — boş idarəetmə sətri qalmasın deyə onu biz də gizlədirik.
  const [locked, setLocked] = useState<boolean | null>(null);

  if (!items.length) return null;

  const Card = variant === "announcement" ? AnnouncementCard : variant === "news" ? NewsCard : ProjectCard;
  // 4-dən çox olduqda sonsuz (infinite) dövrə.
  const loop = items.length > 4;

  const handleSwiper = (instance: SwiperClass) => {
    const sync = () => setLocked(instance.isLocked);
    sync();
    ["lock", "unlock", "resize", "breakpoint", "update"].forEach((event) =>
      instance.on(event as never, sync)
    );
  };

  return (
    <div className={`content-swiper ${className}`}>
      <Swiper
        key={items.length}
        onSwiper={handleSwiper}
        modules={[Navigation, Pagination, A11y, Keyboard]}
        breakpoints={BREAKPOINTS[variant]}
        slidesPerView={1}
        spaceBetween={14}
        loop={loop}
        loopAdditionalSlides={1}
        speed={520}
        grabCursor
        keyboard={{ enabled: true }}
        navigation={{ prevEl: `#${prevId}`, nextEl: `#${nextId}` }}
        pagination={{ el: `#${dotsId}`, clickable: true }}
        a11y={{
          prevSlideMessage: "Əvvəlki",
          nextSlideMessage: "Növbəti",
          paginationBulletMessage: "Slayd {{index}}",
        }}
      >
        {items.map((item) => (
          <SwiperSlide key={item.id} className="!h-auto pb-1">
            <Card item={item} />
          </SwiperSlide>
        ))}
      </Swiper>

      {/*
        İdarəetmə sətri HƏMİŞƏ DOM-da olmalıdır: Swiper naviqasiya düymələrini
        yalnız init zamanı tapır. Əvvəl bu blok `locked === false` olanda
        render olunurdu, yəni Swiper işə düşəndə düymələr hələ yox idi və
        mobil görünüşdə onlar heç işləmirdi. İndi yalnız görünüşü idarə edirik.
      */}
      <div
        className={`mt-5 items-center justify-between gap-4 ${locked === false ? "flex" : "hidden"}`}
      >
        <div className="flex items-center gap-2">
          <button
            id={prevId}
            type="button"
            aria-label="Əvvəlki"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D9DCE6] bg-white text-ink transition-colors hover:border-ink disabled:opacity-40"
          >
            <ArrowLeft size={15} strokeWidth={2.4} />
          </button>
          <button
            id={nextId}
            type="button"
            aria-label="Növbəti"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D9DCE6] bg-white text-ink transition-colors hover:border-ink disabled:opacity-40"
          >
            <ArrowRight size={15} strokeWidth={2.4} />
          </button>
        </div>
        <div id={dotsId} className="flex flex-1 items-center justify-end" />
      </div>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import type { EventItem } from "@/data/brief";

export default function EventCard({ event }: { event: EventItem }) {
  return (
    <Link
      href={`/layiheler/${event.slug}`}
      className="group flex h-full flex-col rounded-xl border border-[#E3E0EE] bg-white p-6 transition-colors hover:border-[#BFB8D6]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-semibold text-brand-700">{event.kind}</span>
        <span
          className={`rounded px-2 py-0.5 text-[13px] font-semibold ${
            event.registration || event.thesis ? "bg-[#FFD84D] text-ink" : "bg-[#F4F3F9] text-[#6B6580]"
          }`}
        >
          {event.thesis ? "Tezis qəbulu açıqdır" : event.registration ? "Qeydiyyat açıqdır" : "Tezliklə"}
        </span>
      </div>

      <h3 className="mt-3 font-display text-[21px] font-semibold leading-[1.25] text-ink group-hover:text-brand-700">{event.title}</h3>
      <p className="mt-2.5 line-clamp-3 text-[15px] leading-[1.6] text-[#555068]">{event.text}</p>

      <ul className="mt-5 space-y-2 border-t border-[#E3E0EE] pt-4 text-[14px] text-[#6B6580]">
        <li className="inline-flex items-center gap-1.5">
          <CalendarDays size={15} className="shrink-0 text-brand-600" /> {event.dateNote}
        </li>
        <li className="inline-flex items-center gap-1.5">
          <MapPin size={15} className="shrink-0 text-brand-600" /> {event.place}
        </li>
        <li className="inline-flex items-start gap-1.5">
          <Users size={15} className="mt-0.5 shrink-0 text-brand-600" /> <span>{event.audience}</span>
        </li>
      </ul>

    </Link>
  );
}

import type { Metadata } from "next";
import ContentDetail from "@/components/ContentDetail";
import EventPage from "@/components/EventPage";
import { EVENTS } from "@/data/brief";

type Params = { params: { id: string } };

function decodeId(value: string) {
  try {
    return decodeURIComponent(value || "");
  } catch {
    return value || "";
  }
}

export function generateMetadata({ params }: Params): Metadata {
  const event = EVENTS.find((entry) => entry.slug === decodeId(params.id));
  if (!event) return { title: "Layihə" };
  return {
    title: event.title,
    description: event.text,
    alternates: { canonical: `/layiheler/${event.slug}` },
  };
}

export default function ProjectDetailPage({ params }: Params) {
  const id = decodeId(params.id);
  const event = EVENTS.find((entry) => entry.slug === id);
  if (event) return <EventPage event={event} />;
  return <ContentDetail section="project" id={id} />;
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Mail, Users } from "lucide-react";
import { PageCTA, PageHero, PageShell, Section } from "@/components/PageShell";
import { CONTACT } from "@/data/brief";
import { loadPublicTeam } from "@/lib/teamServer";
import { teamSlugValue } from "@/lib/team";

export const dynamic = "force-dynamic";

type Params = { params: { slug: string } };

async function findMember(value: string) {
  const members = await loadPublicTeam();
  let key = value || "";
  try {
    key = decodeURIComponent(value || "");
  } catch {
    /* kodlaşdırma xətası — olduğu kimi axtarırıq */
  }
  return {
    members,
    member: members.find(
      (entry) => (entry.slug || teamSlugValue(entry.name)) === key || entry.id === key
    ),
  };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { member } = await findMember(params.slug);
  if (!member) return { title: "Komanda üzvü tapılmadı" };
  return {
    title: `${member.name}${member.role ? ` — ${member.role}` : ""}`,
    description: member.text,
    alternates: { canonical: `/komanda/${member.slug || teamSlugValue(member.name)}` },
  };
}

export default async function TeamMemberPage({ params }: Params) {
  const { members, member } = await findMember(params.slug);
  if (!member) notFound();

  const others = members.filter((entry) => entry.id !== member.id).slice(0, 4);
  const paragraphs = String(member.text || "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <PageShell>
      <PageHero
        back="Komanda"
        backHref="/komanda"
        eyebrow={member.project || "Komanda"}
        title={member.name}
        text={member.role || "AEİK komandasının üzvü."}
      />

      <Section>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-12">
          <div className="overflow-hidden rounded-[26px] border border-[#EAE7F7] bg-[#F4F2FC]">
            {member.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={member.image}
                alt={member.name}
                className="aspect-square w-full object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center text-[64px] font-extrabold tracking-[-0.03em] text-brand-600/50">
                {member.name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>

          <div>
            {member.role && (
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand-600">{member.role}</p>
            )}
            {member.project && (
              <h2 className="mt-2 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-ink">
                {member.project}
              </h2>
            )}

            <div className="mt-5 space-y-4">
              {paragraphs.length ? (
                paragraphs.map((paragraph, index) => (
                  <p key={`${index}-${paragraph.slice(0, 12)}`} className="text-[13.5px] leading-[1.9] text-[#4E4768]">
                    {paragraph}
                  </p>
                ))
              ) : (
                <p className="text-[13px] leading-relaxed text-[#8A83A0]">
                  Ətraflı bio tezliklə əlavə olunacaq.
                </p>
              )}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${member.email || CONTACT.email}?subject=${encodeURIComponent(
                  `${member.name}${member.project ? ` — ${member.project}` : ""}`
                )}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-600 px-5 text-[12px] font-bold text-white transition-colors hover:bg-brand-700"
              >
                <Mail size={14} /> Əlaqə saxla
              </a>
              <Link
                href="/komanda"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#E4E0F2] bg-white px-5 text-[12px] font-bold text-ink transition-colors hover:border-brand-200 hover:text-brand-700"
              >
                <ArrowLeft size={13} /> Komandaya qayıt
              </Link>
            </div>
          </div>
        </div>
      </Section>

      {others.length > 0 && (
        <Section eyebrow="Komanda" title="Digər üzvlər" tone="tint">
          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((entry) => (
              <Link
                key={entry.id}
                href={`/komanda/${entry.slug || teamSlugValue(entry.name)}`}
                className="group flex items-center gap-3 rounded-2xl border border-[#EAE7F7] bg-white p-3.5 transition-colors hover:border-brand-200"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F1EEFE] text-[12px] font-bold text-brand-700">
                  {entry.image ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={entry.image} alt={entry.name} className="h-full w-full object-cover" />
                  ) : (
                    <Users size={16} />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-bold text-ink group-hover:text-brand-700">
                    {entry.name}
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] text-[#8A83A0]">{entry.role || "Komanda üzvü"}</span>
                </span>
                <ArrowUpRight size={13} className="ml-auto shrink-0 text-brand-500" />
              </Link>
            ))}
          </div>
        </Section>
      )}

      <PageCTA
        title="Komandada yer var."
        text="Könüllü, mentor və ya rəyçi kimi qoşulmaq üçün müraciət edin."
        href="/muraciet"
        label="Müraciət et"
      />
    </PageShell>
  );
}

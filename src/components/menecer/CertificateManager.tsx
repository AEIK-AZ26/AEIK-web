"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Link2,
  Loader2,
  Move,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { uploadImage } from "@/lib/contentApi";
import { IMGBB_LIBRARY, LOCAL_IMAGES } from "@/lib/siteContent";
import {
  CertificateBox,
  CertificateBoxes,
  CertificateElement,
  CertificateProgram,
  CertificateTheme,
  DEFAULT_DESIGN,
  DISTINCTION_DESIGN,
  DESIGN_HEIGHT,
  DESIGN_WIDTH,
  ElementKey,
  certificateImageProxy,
  defaultElement,
  elementLabel,
  ensureGuestElements,
  formatCertificateDate,
  guestIndexFromKey,
  isAutoElement,
  isGuestKey,
  loadCertificateImage,
  paintCertificate,
  renderCertificate,
} from "@/lib/certificate";

const SAMPLE_NAME = "Aysel Məmmədova";
const SAMPLE_CODE = "AEIK-2026-ABC123";
/** Bir sertifikatda göstərilə bilən maksimum loqo sayı (server də 12 limiti tətbiq edir). */
const MAX_LOGOS = 12;

/** Yeni loqo URL-lərini mövcud siyahıya təkrarsız əlavə edir (limit daxilində). */
function mergeLogos(current: string[], add: string[]): string[] {
  const next = Array.isArray(current) ? [...current] : [];
  for (const value of add) {
    const url = String(value || "").trim();
    if (!url) continue;
    if (!/^https?:\/\/\S+$/i.test(url) && !url.startsWith("/")) continue;
    if (!next.includes(url)) next.push(url);
  }
  return next.slice(0, MAX_LOGOS);
}

interface AdminProgram extends CertificateProgram {
  id: string;
  active: boolean;
  issuedCount?: number;
}

interface Draft {
  id?: string;
  title: string;
  date: string;
  guests: string[];
  active: boolean;
  theme: CertificateTheme;
  frameColor: string;
  accentColor: string;
  logoUrl: string;
  logoUrls: string[];
  backgroundUrl: string;
  elements: CertificateElement[];
}

const today = () => {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const EMPTY: Draft = {
  title: "",
  date: today(),
  guests: [],
  active: false,
  theme: DEFAULT_DESIGN.theme,
  frameColor: DEFAULT_DESIGN.frameColor,
  accentColor: DEFAULT_DESIGN.accentColor,
  logoUrl: "",
  logoUrls: [],
  backgroundUrl: "",
  elements: DEFAULT_DESIGN.elements.map((item) => ({ ...item })),
};

function authHeaders(json = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (json) headers["Content-Type"] = "application/json";
  const token = typeof window !== "undefined" ? localStorage.getItem("aeik_token") : "";
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function toDraft(program: AdminProgram): Draft {
  return {
    id: program.id,
    title: program.title,
    date: program.date,
    guests: [...(program.guests || [])],
    active: program.active,
    // `custom` (öz fon şəkli) teması da saxlanmalıdır — əks halda redaktəni
    // yenidən açanda fon itirdi və şablon “classic”ə qayıdırdı.
    theme:
      program.theme === "ribbon" || program.theme === "distinction" || program.theme === "custom"
        ? program.theme
        : "classic",
    frameColor: program.frameColor || DEFAULT_DESIGN.frameColor,
    accentColor: program.accentColor || DEFAULT_DESIGN.accentColor,
    logoUrl: program.logoUrl || "",
    logoUrls:
      Array.isArray(program.logoUrls) && program.logoUrls.length
        ? [...program.logoUrls]
        : program.logoUrl
          ? [program.logoUrl]
          : [],
    backgroundUrl: program.backgroundUrl || "",
    elements: ensureGuestElements(
      (program.elements && program.elements.length ? program.elements : DEFAULT_DESIGN.elements).map((item) => ({
        ...item,
      })),
      (program.guests || []).length
    ),
  };
}

function programFromDraft(draft: Draft): CertificateProgram {
  return {
    slug: "preview",
    title: draft.title || "Tədbirin adı",
    date: draft.date,
    // Önizləmədə yalnız həqiqi qonaqlar göstərilir — uydurma adlar sertifikatın
    // ortasında görünüb redaktə/silmə imkanı olmayan mətn yaradırdı.
    guests: draft.guests.map((guest) => guest.trim()).filter(Boolean),
    theme: draft.theme,
    frameColor: draft.frameColor,
    accentColor: draft.accentColor,
    logoUrl: draft.logoUrl,
    logoUrls: draft.logoUrls,
    backgroundUrl: draft.backgroundUrl,
    elements: draft.elements,
  };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

export default function CertificateManager({
  notify,
}: {
  notify: (message: string, kind?: "ok" | "error") => void;
}) {
  const [programs, setPrograms] = useState<AdminProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selected, setSelected] = useState<ElementKey>("name");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [guestInput, setGuestInput] = useState("");
  const [logoUrlInput, setLogoUrlInput] = useState("");
  const [logoLibraryOpen, setLogoLibraryOpen] = useState(false);
  const [backgroundUrlInput, setBackgroundUrlInput] = useState("");
  const [uploadingBackground, setUploadingBackground] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const backgroundFileRef = useRef<HTMLInputElement | null>(null);
  const replaceLogoFileRef = useRef<HTMLInputElement | null>(null);
  const replaceLogoIndexRef = useRef<number | null>(null);

  const mediaLibrary = useMemo(() => {
    const seen = new Set<string>();
    const list: { label: string; url: string }[] = [];
    const push = (item: { label: string; url: string }) => {
      if (!item.url || seen.has(item.url)) return;
      seen.add(item.url);
      list.push(item);
    };
    (draft?.logoUrls || []).forEach((url, index) => push({ label: `Sertifikatdakı loqo ${index + 1}`, url }));
    IMGBB_LIBRARY.forEach(push);
    LOCAL_IMAGES.forEach(push);
    return list;
  }, [draft?.logoUrls]);

  const applyLogos = (add: string[], replace = false) => {
    setDraft((current) => {
      if (!current) return current;
      const next = mergeLogos(replace ? [] : current.logoUrls, add);
      return { ...current, logoUrls: next, logoUrl: next[0] || "" };
    });
  };

  const removeLogo = (url: string) => {
    setDraft((current) => {
      if (!current) return current;
      const next = current.logoUrls.filter((item) => item !== url);
      return { ...current, logoUrls: next, logoUrl: next[0] || "" };
    });
  };

  const moveLogo = (index: number, direction: -1 | 1) => {
    setDraft((current) => {
      if (!current) return current;
      const target = index + direction;
      if (target < 0 || target >= current.logoUrls.length) return current;
      const next = [...current.logoUrls];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, logoUrls: next, logoUrl: next[0] || "" };
    });
  };

  const toggleLibraryLogo = (url: string) => {
    setDraft((current) => {
      if (!current) return current;
      const exists = current.logoUrls.includes(url);
      if (!exists && current.logoUrls.length >= MAX_LOGOS) {
        notify(`Ən çoxu ${MAX_LOGOS} loqo seçmək olar.`, "error");
        return current;
      }
      const next = exists ? current.logoUrls.filter((item) => item !== url) : [...current.logoUrls, url];
      return { ...current, logoUrls: next, logoUrl: next[0] || "" };
    });
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/certificate-programs", {
        headers: authHeaders(false),
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Sertifikat proqramları yüklənmədi.");
      setPrograms(Array.isArray(json?.data) ? json.data : []);
    } catch (error: any) {
      notify(error?.message || "Sertifikat proqramları yüklənmədi.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setSelected("name");
    setGuestInput("");
    setDraft({
      ...EMPTY,
      guests: [],
      elements: DEFAULT_DESIGN.elements.map((item) => ({ ...item })),
      date: today(),
    });
  };

  const openEdit = (program: AdminProgram) => {
    setSelected("name");
    setGuestInput("");
    setDraft(toDraft(program));
  };

  const addGuest = () => {
    const name = guestInput.replace(/\s+/g, " ").trim().slice(0, 80);
    if (!name) return;
    setDraft((current) => {
      if (!current) return current;
      if (current.guests.some((guest) => guest.toLowerCase() === name.toLowerCase())) {
        notify("Bu qonaq artıq siyahıdadır.", "error");
        return current;
      }
      if (current.guests.length >= 30) {
        notify("Bir sertifikata ən çoxu 30 qonaq əlavə etmək olar.", "error");
        return current;
      }
      const guests = [...current.guests, name];
      return { ...current, guests, elements: ensureGuestElements(current.elements, guests.length) };
    });
    setGuestInput("");
  };

  const updateGuest = (index: number, value: string) => {
    setDraft((current) =>
      current
        ? { ...current, guests: current.guests.map((guest, i) => (i === index ? value.slice(0, 80) : guest)) }
        : current
    );
  };

  const removeGuest = (index: number) => {
    setDraft((current) => {
      if (!current) return current;
      const guests = current.guests.filter((_, i) => i !== index);
      return { ...current, guests, elements: ensureGuestElements(current.elements, guests.length) };
    });
  };

  /** Fərqlənmə şablonu seçildikdə mətn, rəng və element yerləşməsi də tətbiq olunur. */
  const selectTheme = (theme: CertificateTheme) => {
    setDraft((current) => {
      if (!current) return current;
      if (theme !== "distinction") return { ...current, theme };
      const guests = current.elements.filter((item) => isGuestKey(item.key) || item.key === "guests");
      return {
        ...current,
        theme,
        frameColor: DISTINCTION_DESIGN.frameColor,
        accentColor: DISTINCTION_DESIGN.accentColor,
        elements: [...DISTINCTION_DESIGN.elements.map((item) => ({ ...item })), ...guests],
      };
    });
  };

  const updateElement = (key: ElementKey, patch: Partial<CertificateElement>) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            elements: current.elements.map((item) => (item.key === key ? { ...item, ...patch } : item)),
          }
        : current
    );
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    setUploading(true);
    const uploaded: string[] = [];
    for (const file of files.slice(0, MAX_LOGOS)) {
      const result = await uploadImage(file);
      if (result.ok && result.url) uploaded.push(result.url);
      else notify(result.error || `${file.name} yüklənmədi.`, "error");
    }
    setUploading(false);
    if (!uploaded.length) return;
    applyLogos(uploaded);
    notify(`${uploaded.length} şəkil yükləndi — loqo kimi əlavə olundu.`);
  };

  /** Hər loqonu ayrıca dəyişdirmək üçün (sıra saxlanılır). */
  const handleReplaceLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const index = replaceLogoIndexRef.current;
    const file = event.target.files?.[0];
    event.target.value = "";
    replaceLogoIndexRef.current = null;
    if (!file || index === null) return;
    setUploading(true);
    const result = await uploadImage(file);
    setUploading(false);
    if (!result.ok || !result.url) {
      notify(result.error || `${file.name} yüklənmədi.`, "error");
      return;
    }
    const url = result.url;
    setDraft((current) => {
      if (!current) return current;
      const next = current.logoUrls.map((item, i) => (i === index ? url : item));
      return { ...current, logoUrls: next, logoUrl: next[0] || "" };
    });
    notify("Loqo dəyişdirildi.");
  };

  /** Sertifikatın fon şəklini yükləyir və “Öz şəkilim” temasını seçir. */
  const handleBackgroundUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingBackground(true);
    const result = await uploadImage(file);
    setUploadingBackground(false);
    if (!result.ok || !result.url) {
      notify(result.error || `${file.name} yüklənmədi.`, "error");
      return;
    }
    const url = result.url;
    setDraft((current) => (current ? { ...current, backgroundUrl: url, theme: "custom" } : current));
    notify("Fon şəkli yükləndi — yazılar onun üzərinə çəkilir.");
  };

  const applyBackgroundUrl = () => {
    const value = backgroundUrlInput.trim();
    if (!/^(https?:\/\/\S+|\/[^\s]*)$/i.test(value)) {
      notify("Düzgün şəkil linki yazın (https://... və ya /assets/...).", "error");
      return;
    }
    setDraft((current) => (current ? { ...current, backgroundUrl: value, theme: "custom" } : current));
    setBackgroundUrlInput("");
  };

  const submit = async () => {
    if (!draft) return;
    if (draft.title.trim().length < 3) {
      notify("Tədbirin adını yazın.", "error");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
      notify("Tarixi seçin.", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: draft.title,
        date: draft.date,
        guests: draft.guests.map((guest) => guest.replace(/\s+/g, " ").trim()).filter(Boolean),
        active: draft.active,
        theme: draft.theme,
        frameColor: draft.frameColor,
        accentColor: draft.accentColor,
        logoUrl: draft.logoUrls[0] || "",
        logoUrls: draft.logoUrls,
        backgroundUrl: draft.backgroundUrl,
        elements: draft.elements,
      };

      const res = await fetch(
        draft.id ? `/api/certificate-programs/${encodeURIComponent(draft.id)}` : "/api/certificate-programs",
        {
          method: draft.id ? "PATCH" : "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        notify(json?.error || "Yadda saxlamaq alınmadı.", "error");
        return;
      }

      notify(draft.id ? "Sertifikat proqramı yeniləndi." : "Sertifikat proqramı yaradıldı.");
      setDraft(null);
      load();
    } catch (error: any) {
      notify(error?.message || "Şəbəkə xətası.", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (program: AdminProgram) => {
    setBusyId(program.id);
    try {
      const res = await fetch(`/api/certificate-programs/${encodeURIComponent(program.id)}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ active: !program.active }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        notify(json?.error || "Status dəyişdirilmədi.", "error");
        return;
      }
      setPrograms((prev) => prev.map((item) => (item.id === program.id ? { ...item, active: !program.active } : item)));
      notify(
        !program.active
          ? "Sertifikat səhifəsi aktiv edildi — iştirakçılar linkə girə bilər."
          : "Sertifikat səhifəsi deaktiv edildi."
      );
    } catch (error: any) {
      notify(error?.message || "Şəbəkə xətası.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (program: AdminProgram) => {
    if (
      !window.confirm(
        `"${program.title}" sertifikat proqramı silinsin? Artıq yüklənmiş sertifikatlar yoxlama üçün bazada qalacaq.`
      )
    ) {
      return;
    }
    setBusyId(program.id);
    try {
      const res = await fetch(`/api/certificate-programs/${encodeURIComponent(program.id)}`, {
        method: "DELETE",
        headers: authHeaders(false),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        notify(json?.error || "Silmək alınmadı.", "error");
        return;
      }
      setPrograms((prev) => prev.filter((item) => item.id !== program.id));
      notify("Sertifikat proqramı silindi.");
    } catch (error: any) {
      notify(error?.message || "Şəbəkə xətası.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const copyLink = async (program: AdminProgram) => {
    const url = `${window.location.origin}/sertifikat/${program.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Sertifikat linki kopyalandı.");
    } catch {
      notify(url, "ok");
    }
  };

  const activeCount = useMemo(() => programs.filter((program) => program.active).length, [programs]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-[-0.02em] text-ink sm:text-xl">Sertifikatlar</h2>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {programs.length} proqram · {activeCount} aktiv · dizayn redaktoru, tədbir məlumatı və iştirakçı yükləməsi
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
        >
          <Plus size={15} /> Yeni sertifikat
        </button>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50/60 p-4 text-[11.5px] leading-relaxed text-[#4E4768]">
        <Award size={16} className="mt-0.5 shrink-0 text-brand-600" />
        <div>
          <p className="font-bold text-ink">Hazır şablon və ya öz fon şəkliniz</p>
          <p className="mt-1">
            Klassik, müasir və fərqlənmə şablonlarında haşiyə və mətnlər kodla çəkilir. “Öz şəkilim” temasında isə sizin
            yüklədiyiniz şəkil tam fon olur, mətn və loqolar onun üzərinə çəkilir — yekun JPEG/PDF birləşmiş sənəd kimi
            yaranır. Loqoları bir-bir yükləyə, redaktorda elementləri sürüşdürə bilərsiniz.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#EAE7F7] bg-white py-24">
          <Loader2 className="animate-spin text-brand-600" size={24} />
        </div>
      ) : programs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DCD7EF] bg-white/60 px-6 py-14 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4F2FC] text-brand-600">
            <Award size={22} />
          </span>
          <p className="mt-4 text-sm font-semibold text-slate-700">Hələ sertifikat proqramı yoxdur</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            İlk tədbir üçün sertifikat dizaynını yaradın və iştirakçı yükləmə səhifəsini aktiv edin.
          </p>
          <button
            onClick={openNew}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
          >
            <Plus size={14} /> Sertifikat yarat
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {programs.map((program) => (
            <article
              key={program.id}
              className={`overflow-hidden rounded-2xl border bg-white premium-shadow-soft ${
                program.active ? "border-emerald-200" : "border-[#EAE7F7]"
              }`}
            >
              <div className="relative h-40 w-full overflow-hidden bg-[#F1EFF9]">
                <CertificateThumb program={program} />
                <span
                  className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] ${
                    program.active ? "bg-emerald-600 text-white" : "bg-slate-800/80 text-white"
                  }`}
                >
                  {program.active ? <Eye size={11} /> : <EyeOff size={11} />}
                  {program.active ? "Aktiv" : "Deaktiv"}
                </span>
                {typeof program.issuedCount === "number" && (
                  <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[9.5px] font-bold text-slate-700">
                    {program.issuedCount} sertifikat
                  </span>
                )}
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold leading-snug text-slate-900">{program.title}</h3>
                    <p className="mt-1 text-[10.5px] text-slate-500">
                      {formatCertificateDate(program.date) || "Tarix yoxdur"}
                      {program.guests?.length ? ` · ${program.guests.length} qonaq` : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleActive(program)}
                    disabled={busyId === program.id}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[10.5px] font-bold transition-colors disabled:opacity-60 ${
                      program.active
                        ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {busyId === program.id ? (
                      <Loader2 size={11} className="animate-spin" />
                    ) : program.active ? (
                      <EyeOff size={11} />
                    ) : (
                      <Eye size={11} />
                    )}
                    {program.active ? "Deaktiv et" : "Aktiv et"}
                  </button>
                </div>

                {program.guests?.length > 0 && (
                  <p className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-slate-500">
                    <Users size={11} className="mt-0.5 shrink-0" />
                    {program.guests.join(", ")}
                  </p>
                )}

                <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-500">
                  <Link2 size={11} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">/sertifikat/{program.slug}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => openEdit(program)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F4F2FC] px-2.5 text-[11px] font-semibold text-brand-700 transition-colors hover:bg-[#EAE6FE]"
                  >
                    <Pencil size={12} /> Redaktə
                  </button>
                  <button
                    onClick={() => copyLink(program)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                  >
                    <Copy size={12} /> Linki kopyala
                  </button>
                  <a
                    href={`/sertifikat/${program.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                  >
                    <ExternalLink size={12} /> Aç
                  </a>
                  <button
                    onClick={() => remove(program)}
                    disabled={busyId === program.id}
                    className="ml-auto rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                    aria-label="Sil"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {draft && (
        <div className="fixed inset-0 z-[65] flex items-end justify-center bg-[#120E26]/60 backdrop-blur-sm sm:items-center sm:p-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
            className={`flex max-h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${
              logoLibraryOpen ? "pointer-events-none" : ""
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {draft.id ? "Sertifikat proqramını redaktə et" : "Yeni sertifikat proqramı"}
                </h3>
                <p className="text-[11px] text-slate-500">Dizayn redaktoru + tədbir məlumatı + iştirakçı səhifəsi</p>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Bağla"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto px-5 py-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Tədbirin adı
                  </label>
                  <input
                    value={draft.title}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    placeholder="Məs: Elm Kafe — ilk açıq müzakirə"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition-colors focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      Tarix
                    </label>
                    <input
                      type="date"
                      value={draft.date}
                      onChange={(event) => setDraft({ ...draft, date: event.target.value })}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none transition-colors focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      Tema
                    </label>
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                      {[
                        { value: "classic" as const, label: "Klassik" },
                        { value: "ribbon" as const, label: "Müasir" },
                        { value: "distinction" as const, label: "Fərqlənmə" },
                        { value: "custom" as const, label: "Öz şəkilim" },
                      ].map((theme) => (
                        <button
                          key={theme.value}
                          type="button"
                          onClick={() => selectTheme(theme.value)}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${
                            draft.theme === theme.value ? "bg-white text-brand-700 shadow-sm" : "text-slate-500"
                          }`}
                        >
                          {theme.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: "frameColor" as const, label: "Haşiyə rəngi" },
                    { key: "accentColor" as const, label: "Vurgu rəngi" },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                        {field.label}
                      </label>
                      <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2">
                        <input
                          type="color"
                          value={draft[field.key]}
                          onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                          className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
                          aria-label={field.label}
                        />
                        <span className="text-[11px] font-semibold uppercase text-slate-500">{draft[field.key]}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      Loqolar
                    </label>
                    <span className="text-[10px] font-bold tabular-nums text-slate-400">
                      {draft.logoUrls.length}/{MAX_LOGOS}
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        value={logoUrlInput}
                        onChange={(event) => setLogoUrlInput(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter") return;
                          event.preventDefault();
                          if (!logoUrlInput.trim()) return;
                          applyLogos([logoUrlInput]);
                          setLogoUrlInput("");
                        }}
                        placeholder="https://i.ibb.co/... şəkil linki"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] text-slate-700 outline-none focus:border-brand-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!logoUrlInput.trim()) return;
                          applyLogos([logoUrlInput]);
                          setLogoUrlInput("");
                        }}
                        className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-[11px] font-semibold text-brand-700 ring-1 ring-slate-200"
                      >
                        <Plus size={12} /> Əlavə et
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setLogoLibraryOpen(true)}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 text-[11px] font-semibold text-white hover:bg-brand-700"
                      >
                        <Images size={12} /> Yüklənmiş şəkillərdən seç
                      </button>
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        disabled={uploading}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-[11px] font-semibold text-brand-700 ring-1 ring-slate-200 disabled:opacity-60"
                      >
                        {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                        {uploading ? "Yüklənir..." : "Yeni şəkil(lər) yüklə"}
                      </button>
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <input
                      ref={replaceLogoFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleReplaceLogoUpload}
                      className="hidden"
                    />

                    {draft.logoUrls.length > 0 ? (
                      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {draft.logoUrls.map((url, index) => (
                          <li key={url} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                            <div className="relative flex h-16 items-center justify-center bg-white p-1.5">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={url} alt={`Loqo ${index + 1}`} className="max-h-full max-w-full object-contain" />
                              {index === 0 && (
                                <span className="absolute left-1 top-1 rounded bg-brand-600 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.08em] text-white">
                                  Əsas
                                </span>
                              )}
                            </div>
                            <div className="flex items-center justify-between border-t border-slate-100 px-1.5 py-1">
                              <span className="text-[9.5px] font-bold tabular-nums text-slate-400">#{index + 1}</span>
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => moveLogo(index, -1)}
                                  disabled={index === 0}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                                  aria-label="Sola sürüşdür"
                                >
                                  <ChevronUp size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveLogo(index, 1)}
                                  disabled={index === draft.logoUrls.length - 1}
                                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                                  aria-label="Sağa sürüşdür"
                                >
                                  <ChevronDown size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    replaceLogoIndexRef.current = index;
                                    replaceLogoFileRef.current?.click();
                                  }}
                                  className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-brand-700"
                                  aria-label="Loqonu dəyişdir"
                                  title="Bu loqonu başqa şəkillə dəyişdir"
                                >
                                  <Upload size={11} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeLogo(url)}
                                  className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  aria-label="Loqonu sil"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                        <ImagePlus size={11} /> Loqo yoxdur — şəkil yükləyin və ya kitabxanadan seçin.
                      </p>
                    )}

                    <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
                      Loqoları bir-bir və ya birlikdə yükləyə bilərsiniz (maks. {MAX_LOGOS}); hər birini ayrıca
                      dəyişdirmək, sırasını dəyişmək və silmək olar. Sertifikatda sıra ilə yan-yana düzülür — #1 “Əsas”
                      loqo sayılır. Şəffaf PNG ən yaxşı nəticə verir.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      Fon şəkli
                    </label>
                    {draft.theme !== "custom" && (
                      <button
                        type="button"
                        onClick={() => selectTheme("custom")}
                        className="text-[10px] font-bold text-brand-600 hover:text-brand-700"
                      >
                        Öz şəkilim stilini seç
                      </button>
                    )}
                  </div>

                  <div
                    className={`rounded-xl border p-3 ${
                      draft.theme === "custom" ? "border-brand-200 bg-brand-50/40" : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    {draft.theme !== "custom" ? (
                      <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-slate-500">
                        <ImagePlus size={11} className="mt-0.5 shrink-0" />
                        Öz şəklinizi fon kimi istifadə etmək üçün “Öz şəkilim” temasını seçin — yazılar və loqolar
                        şəklin üzərinə çəkilir, yekun JPEG/PDF birləşmiş formada yaranır.
                      </p>
                    ) : (
                      <>
                        {draft.backgroundUrl ? (
                          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={draft.backgroundUrl} alt="Sertifikat fonu" className="h-28 w-full object-cover" />
                            <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-2 py-1.5">
                              <span className="truncate text-[10px] text-slate-500">Fon şəkli seçildi</span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => backgroundFileRef.current?.click()}
                                  disabled={uploadingBackground}
                                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
                                >
                                  {uploadingBackground ? <Loader2 size={10} className="animate-spin" /> : <Upload size={10} />}
                                  Dəyiş
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDraft({ ...draft, backgroundUrl: "" })}
                                  className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  aria-label="Fon şəklini sil"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => backgroundFileRef.current?.click()}
                            disabled={uploadingBackground}
                            className="flex h-24 w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-brand-200 bg-white text-[11px] font-semibold text-brand-700 transition-colors hover:border-brand-400 disabled:opacity-60"
                          >
                            {uploadingBackground ? (
                              <Loader2 size={18} className="animate-spin" />
                            ) : (
                              <ImagePlus size={18} />
                            )}
                            {uploadingBackground ? "Yüklənir..." : "Fon şəklini yüklə (PNG / JPG)"}
                          </button>
                        )}

                        <div className="mt-2 flex gap-2">
                          <input
                            value={backgroundUrlInput}
                            onChange={(event) => setBackgroundUrlInput(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter") return;
                              event.preventDefault();
                              applyBackgroundUrl();
                            }}
                            placeholder="və ya şəkil linki: https://..."
                            className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] text-slate-700 outline-none focus:border-brand-400"
                          />
                          <button
                            type="button"
                            onClick={applyBackgroundUrl}
                            className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-white px-3 text-[11px] font-semibold text-brand-700 ring-1 ring-slate-200"
                          >
                            Tətbiq et
                          </button>
                        </div>

                        <input
                          ref={backgroundFileRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleBackgroundUpload}
                          className="hidden"
                        />

                        <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
                          Tövsiyə: 2000×1414 (A4 üfüqi) ölçüdə şəkil. Şəkil nisbəti fərqlidirsə, mərkəzdən kəsilir.
                          Mətn və loqolar bu şəklin üzərinə çəkilir.
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      Qonaqlar
                    </label>
                    <span className="text-[10px] font-bold tabular-nums text-slate-400">{draft.guests.length}/30</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      value={guestInput}
                      onChange={(event) => setGuestInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return;
                        // Modal özü form içindədir — Enter xarici formu göndərməsin.
                        event.preventDefault();
                        addGuest();
                      }}
                      placeholder="Qonağın adını yazın"
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                    />
                    <button
                      type="button"
                      onClick={addGuest}
                      disabled={!guestInput.trim() || draft.guests.length >= 30}
                      className="inline-flex h-[38px] shrink-0 items-center gap-1 rounded-xl bg-brand-600 px-3 text-[11px] font-bold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus size={13} /> Əlavə et
                    </button>
                  </div>

                  {draft.guests.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {draft.guests.map((guest, index) => (
                        <li
                          key={`guest-${index}`}
                          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                        >
                          <span className="text-[9.5px] font-bold tabular-nums text-slate-400">#{index + 1}</span>
                          <input
                            value={guest}
                            onChange={(event) => updateGuest(index, event.target.value)}
                            aria-label={`Qonaq ${index + 1}`}
                            className="min-w-0 flex-1 bg-transparent text-[11.5px] text-slate-800 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => removeGuest(index)}
                            aria-label="Qonağı sil"
                            className="rounded p-0.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <X size={12} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                      <Users size={11} /> Hələ qonaq əlavə edilməyib — adı yazıb “Əlavə et” düyməsini basın.
                    </p>
                  )}

                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500">
                    İstənilən sayda qonaq əlavə edə bilərsiniz (maks. 30). Hər qonaq sertifikatda ayrı element kimi
                    çıxır — <code className="rounded bg-slate-100 px-1">{"{guest1}"}</code>,{" "}
                    <code className="rounded bg-slate-100 px-1">{"{guest2}"}</code>, … Redaktorda hər birini ayrıca
                    sürüşdürə, ölçüsünü və rəngini dəyişə bilərsiniz.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, active: !draft.active })}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    draft.active ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"
                  }`}
                >
                  <span>
                    <span className="block text-[11.5px] font-bold text-slate-800">
                      {draft.active ? "Səhifə aktivdir" : "Səhifə deaktivdir"}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-slate-500">
                      {draft.active
                        ? "İştirakçılar linkə girib sertifikat yükləyə bilər."
                        : "Link açıq olsa da, sertifikat yükləmə bağlıdır."}
                    </span>
                  </span>
                  <span
                    className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                      draft.active ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                        draft.active ? "left-[18px]" : "left-0.5"
                      }`}
                    />
                  </span>
                </button>
              </div>

              <div className="space-y-3">
                <CertificateEditor
                  draft={draft}
                  selected={selected}
                  onSelect={setSelected}
                  onChangeElement={updateElement}
                  onDraftChange={setDraft}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="h-10 rounded-full border border-slate-200 px-4 text-xs font-semibold text-slate-600"
              >
                İmtina
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Yadda saxla
              </button>
            </div>
          </form>

          {logoLibraryOpen && (
            <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#120E26]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
              <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Loqo seç</h3>
                    <p className="text-[11px] text-slate-500">
                      Bir neçə şəkil seçə bilərsiniz · {draft.logoUrls.length}/{MAX_LOGOS}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLogoLibraryOpen(false)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
                    aria-label="Bağla"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {mediaLibrary.map((image) => {
                      const active = draft.logoUrls.includes(image.url);
                      const position = draft.logoUrls.indexOf(image.url) + 1;
                      return (
                        <button
                          key={image.url}
                          type="button"
                          onClick={() => toggleLibraryLogo(image.url)}
                          className={`group relative overflow-hidden rounded-xl border-2 bg-slate-50 text-left transition-all ${
                            active ? "border-brand-600 ring-2 ring-brand-100" : "border-transparent hover:border-brand-200"
                          }`}
                        >
                          <div className="flex h-20 items-center justify-center p-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={image.url} alt={image.label} className="max-h-full max-w-full object-contain" />
                          </div>
                          <span className="block truncate border-t border-slate-100 bg-white px-2 py-1 text-[9.5px] font-semibold text-slate-600">
                            {image.label}
                          </span>
                          {active && (
                            <span className="absolute right-1.5 top-1.5 inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-full bg-brand-600 px-1 text-[9px] font-bold text-white">
                              <Check size={10} /> {position}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5">
                  <p className="text-[10.5px] text-slate-500">Seçilmiş loqolar dərhal önizləmədə görünür.</p>
                  <button
                    type="button"
                    onClick={() => setLogoLibraryOpen(false)}
                    className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    Hazırdır
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CertificateThumb({ program }: { program: AdminProgram }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderCertificate(
      canvas,
      program,
      { name: SAMPLE_NAME, code: SAMPLE_CODE },
      { scale: 0.45 }
    ).catch(() => {
      /* önizləmə alınmasa kart boş qalır */
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    program.id,
    program.theme,
    program.frameColor,
    program.accentColor,
    program.logoUrl,
    (program.logoUrls || []).join("|"),
    program.backgroundUrl,
    program.elements,
    program.guests?.join("|"),
  ]);

  return <canvas ref={canvasRef} className="h-full w-full object-cover object-top" aria-hidden="true" />;
}

function CertificateEditor({
  draft,
  selected,
  onSelect,
  onChangeElement,
  onDraftChange,
}: {
  draft: Draft;
  selected: ElementKey;
  onSelect: (key: ElementKey) => void;
  onChangeElement: (key: ElementKey, patch: Partial<CertificateElement>) => void;
  onDraftChange: (draft: Draft) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const boxesRef = useRef<CertificateBoxes>({});
  const logosRef = useRef<HTMLImageElement[]>([]);
  const backgroundRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ key: ElementKey; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const logoUrlsKeyRef = useRef("");
  const [logoStatus, setLogoStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");

  const element = draft.elements.find((item) => item.key === selected) || defaultElement(selected);
  const auto = isAutoElement(selected);

  const program = programFromDraft(draft);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    boxesRef.current = paintCertificate(
      canvas,
      program,
      { name: SAMPLE_NAME, code: SAMPLE_CODE },
      logosRef.current,
      { highlight: selected, background: backgroundRef.current }
    );
  }, [program, selected]);

  useEffect(() => {
    paint();
  }, [paint]);

  // “Öz şəkilim” temasında fon şəklini yükləyib önizləmədə göstəririk.
  useEffect(() => {
    const url = draft.theme === "custom" ? draft.backgroundUrl : "";
    backgroundRef.current = null;
    if (!url) {
      paint();
      return;
    }
    let cancelled = false;
    loadCertificateImage(certificateImageProxy(url))
      .then((image) => {
        if (cancelled) return;
        backgroundRef.current = image;
        paint();
      })
      .catch(() => {
        if (!cancelled) paint();
      });
    return () => {
      cancelled = true;
    };
  }, [draft.backgroundUrl, draft.theme, paint]);

  useEffect(() => {
    const urls =
      Array.isArray(draft.logoUrls) && draft.logoUrls.length
        ? draft.logoUrls
        : draft.logoUrl
          ? [draft.logoUrl]
          : [];
    const key = urls.join("|");
    if (key === logoUrlsKeyRef.current) return;
    logoUrlsKeyRef.current = key;
    logosRef.current = [];
    if (!urls.length) {
      setLogoStatus("idle");
      paint();
      return;
    }
    let cancelled = false;
    setLogoStatus("loading");
    Promise.all(
      urls.map((url) =>
        loadCertificateImage(certificateImageProxy(url)).catch(() => null)
      )
    ).then((images) => {
      if (cancelled) return;
      logosRef.current = images.filter((img): img is HTMLImageElement => Boolean(img));
      setLogoStatus(logosRef.current.length ? "ready" : "error");
      paint();
    });
    return () => {
      cancelled = true;
    };
  }, [draft.logoUrls, draft.logoUrl, paint]);

  const toDesignPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * DESIGN_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * DESIGN_HEIGHT,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const point = toDesignPoint(event);
    const order = draft.elements.map((item) => item.key);
    const hits = order
      .map((key) => ({ key, box: boxesRef.current[key] }))
      .filter((item): item is { key: ElementKey; box: CertificateBox } => Boolean(item.box))
      .filter(({ box }) => point.x >= box.x - 12 && point.x <= box.x + box.w + 12 && point.y >= box.y - 12 && point.y <= box.y + box.h + 12)
      .reverse();

    if (!hits.length) {
      onSelect("name");
      return;
    }

    const key = hits[0].key;
    onSelect(key);
    const current = draft.elements.find((item) => item.key === key);
    if (!current) return;
    dragRef.current = { key, startX: point.x, startY: point.y, origX: current.x, origY: current.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    shellRef.current?.focus();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const point = toDesignPoint(event);
    const dx = ((point.x - drag.startX) / DESIGN_WIDTH) * 100;
    const dy = ((point.y - drag.startY) / DESIGN_HEIGHT) * 100;
    onChangeElement(drag.key, {
      x: clamp(drag.origX + dx, 0, 100),
      y: clamp(drag.origY + dy, 0, 100),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const nudge = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 2 : 0.4;
    const map: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = map[event.key];
    if (!delta) return;
    event.preventDefault();
    onChangeElement(selected, {
      x: clamp(element.x + delta[0], 0, 100),
      y: clamp(element.y + delta[1], 0, 100),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
          <Move size={12} /> Canlı redaktor
        </p>
        <p className="text-[10.5px] text-slate-400">Elementi sürüşdürün · ox düymələri ilə dəqiq yerdəyişmə</p>
      </div>

      <div
        ref={shellRef}
        tabIndex={0}
        onKeyDown={nudge}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 outline-none focus:ring-2 focus:ring-brand-200"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="h-auto w-full cursor-grab touch-none rounded-lg active:cursor-grabbing"
          aria-label="Sertifikat dizaynı — elementləri sürüşdürmək olar"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {draft.elements.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
              selected === item.key
                ? "border-brand-300 bg-brand-50 text-brand-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-brand-200"
            } ${item.visible ? "" : "opacity-50"}`}
          >
            {elementLabel(item.key)}
            <span
              role="button"
              tabIndex={-1}
              onClick={(event) => {
                event.stopPropagation();
                onChangeElement(item.key, { visible: !item.visible });
              }}
              className="text-slate-400 hover:text-slate-700"
            >
              {item.visible ? <Eye size={10} /> : <EyeOff size={10} />}
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11.5px] font-bold text-slate-800">{elementLabel(selected)}</p>
          <button
            type="button"
            onClick={() => onChangeElement(selected, { ...defaultElement(selected) })}
            className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold text-slate-500 hover:bg-white hover:text-slate-700"
            title="Standart vəziyyətə qaytar"
          >
            <RotateCcw size={11} /> Sıfırla
          </button>
        </div>

        <div className="mt-2 space-y-2.5">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Mətn
            </label>
            {auto ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-white px-2.5 py-2 text-[10.5px] text-slate-500">
                {isGuestKey(selected)
                  ? `{guest${guestIndexFromKey(selected) + 1}} — qonaq adı avtomatik yazılır.`
                  : `${selected === "name" ? "{name}" : "{code}"} — iştirakçı üçün avtomatik yazılır.`}
              </p>
            ) : (
              <textarea
                value={element.text}
                onChange={(event) => onChangeElement(selected, { text: event.target.value })}
                rows={selected === "body" || selected === "sigLeft" || selected === "sigRight" ? 3 : 2}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] leading-relaxed text-slate-700 outline-none focus:border-brand-400"
              />
            )}
            {!auto && (
              <p className="mt-1 text-[9.5px] text-slate-400">
                Yer tutucular: {"{event}"} · {"{date}"} · {"{guest1}"} · {"{guest2}"} · … · {"{name}"} · {"{code}"}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NumberSlider
              label="X (sola–sağa)"
              value={element.x}
              min={0}
              max={100}
              step={0.5}
              suffix="%"
              onChange={(value) => onChangeElement(selected, { x: value })}
            />
            <NumberSlider
              label="Y (yuxarı–aşağı)"
              value={element.y}
              min={0}
              max={100}
              step={0.5}
              suffix="%"
              onChange={(value) => onChangeElement(selected, { y: value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <NumberSlider
              label={selected === "logo" ? "Loqo hündürlüyü" : "Şrift ölçüsü"}
              value={element.size}
              min={selected === "logo" ? 24 : 8}
              max={selected === "logo" ? 400 : 180}
              step={1}
              onChange={(value) => onChangeElement(selected, { size: value })}
            />
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-slate-500">Rəng</label>
              <div className="flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-1.5">
                <input
                  type="color"
                  value={element.color}
                  onChange={(event) => onChangeElement(selected, { color: event.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
                  aria-label="Element rəngi"
                />
                <span className="text-[10px] font-semibold uppercase text-slate-500">{element.color}</span>
              </div>
            </div>
          </div>

          {selected !== "logo" && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-500">Şrift qalınlığı</label>
                <select
                  value={element.weight}
                  onChange={(event) => onChangeElement(selected, { weight: Number(event.target.value) })}
                  className="h-8 w-full rounded-lg border border-slate-200 bg-white px-1.5 text-[11px] text-slate-700 outline-none focus:border-brand-400"
                >
                  {[300, 400, 500, 600, 700, 800].map((weight) => (
                    <option key={weight} value={weight}>
                      {weight}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-500">Düzləndirmə</label>
                <div className="grid h-8 grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
                  {[
                    { value: "left" as const, icon: AlignLeft },
                    { value: "center" as const, icon: AlignCenter },
                    { value: "right" as const, icon: AlignRight },
                  ].map((option) => {
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => onChangeElement(selected, { align: option.value })}
                        className={`flex items-center justify-center rounded ${
                          element.align === option.value ? "bg-brand-50 text-brand-700" : "text-slate-400"
                        }`}
                        aria-label={option.value}
                      >
                        <Icon size={12} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {selected !== "logo" && (
            <div className="grid grid-cols-2 gap-2">
              <NumberSlider
                label="Hərf aralığı"
                value={element.letterSpacing}
                min={-2}
                max={30}
                step={0.5}
                onChange={(value) => onChangeElement(selected, { letterSpacing: value })}
              />
              <NumberSlider
                label="Sətir aralığı"
                value={element.lineHeight}
                min={0.9}
                max={2.6}
                step={0.05}
                onChange={(value) => onChangeElement(selected, { lineHeight: value })}
              />
            </div>
          )}

          {selected === "logo" && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onDraftChange({ ...draft, logoUrls: [], logoUrl: "" });
                }}
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-[10.5px] font-semibold text-slate-600 hover:border-rose-200 hover:text-rose-600"
              >
                <Trash2 size={11} /> Bütün loqoları sil
              </button>
              <span className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white text-[10px] font-semibold text-slate-500">
                {logoStatus === "loading" ? (
                  <>
                    <Loader2 size={11} className="animate-spin" /> yüklənir
                  </>
                ) : logoStatus === "error" ? (
                  "şəkillər açılmadı"
                ) : draft.logoUrls.length ? (
                  <>
                    <Palette size={11} /> {draft.logoUrls.length} loqo hazır
                  </>
                ) : (
                  "loqo yoxdur"
                )}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NumberSlider({
  label,
  value,
  min,
  max,
  step,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label className="text-[10px] font-semibold text-slate-500">{label}</label>
        <span className="text-[10px] font-bold tabular-nums text-slate-600">
          {Math.round(value * 10) / 10}
          {suffix}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-1.5 w-full accent-brand-600"
          aria-label={label}
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={Math.round(value * 100) / 100}
          onChange={(event) => onChange(clamp(Number(event.target.value), min, max))}
          className="h-7 w-14 shrink-0 rounded-md border border-slate-200 bg-white px-1 text-[10.5px] tabular-nums text-slate-700 outline-none focus:border-brand-400"
        />
      </div>
    </div>
  );
}

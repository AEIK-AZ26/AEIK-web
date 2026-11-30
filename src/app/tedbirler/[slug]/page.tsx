import { permanentRedirect } from "next/navigation";

/**
 * Hər layihənin tək səhifəsi var: /layiheler/<slug>.
 * Köhnə /tedbirler/<slug> ünvanları oraya yönləndirilir.
 */
export default function EventDetailRedirect({ params }: { params: { slug: string } }) {
  permanentRedirect(`/layiheler/${encodeURIComponent(params.slug)}`);
}

import { useSearchParams } from "react-router-dom";
import { Check as CheckIcon, Star, Trash2 } from "lucide-react";
import { api } from "@/services/api";
import { useToast } from "@/context/ToastContext";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/Button";
import { cn, formatDate } from "@/lib/utils";
import { PageHead, errText, useLoad } from "./ui";

interface ReviewRow {
  id: number;
  product: string;
  rating: number;
  title: string;
  body: string;
  author: string;
  verified_purchase: boolean;
  created_at: string;
}
interface Message {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

const TABS = [
  { k: "reviews", label: "Reviews to moderate" },
  { k: "approved", label: "Published reviews" },
  { k: "messages", label: "Contact messages" },
];

export default function Inbox() {
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some((t) => t.k === sp.get("tab")) ? sp.get("tab")! : "reviews";
  return (
    <div>
      <PageHead title="Reviews & messages" sub="Reviews appear in the store only after you approve them." />
      <div role="tablist" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.k}
            role="tab"
            aria-selected={tab === t.k}
            onClick={() => setSp({ tab: t.k })}
            className={cn("-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm", tab === t.k ? "border-primary text-fg" : "border-transparent text-muted hover:text-fg")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "messages" ? <Messages /> : <Reviews pending={tab === "reviews"} />}
    </div>
  );
}

function Reviews({ pending }: { pending: boolean }) {
  const toast = useToast();
  const { data, error, reload } = useLoad(() => api.get<ReviewRow[]>(`/admin/reviews?pending=${pending}`), [pending]);

  async function moderate(r: ReviewRow, approve: boolean) {
    if (!approve && !confirm("Delete this review permanently?")) return;
    try {
      await api.patch(`/admin/reviews/${r.id}?approve=${approve}`);
      toast(approve ? "Review published" : "Review deleted", approve ? "success" : "info");
      void reload();
    } catch (e) {
      toast(errText(e), "error");
    }
  }

  if (error) return <p className="text-danger">{error}</p>;
  if (data?.length === 0) return <p className="text-sm text-muted">{pending ? "No reviews waiting. New reviews will appear here." : "No published reviews yet."}</p>;
  return (
    <ul className="space-y-3">
      {data?.map((r) => (
        <li key={r.id} className="card p-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="flex items-center gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className={cn("size-3.5", i < r.rating ? "fill-warn text-warn" : "text-line")} aria-hidden />
              ))}
            </span>
            <span className="font-medium">{r.title}</span>
            {r.verified_purchase && <Badge tone="success">Verified purchase</Badge>}
          </div>
          <p className="mt-2 text-sm text-muted">{r.body}</p>
          <p className="mt-2 text-xs text-muted">
            {r.author} on {r.product}, {formatDate(r.created_at)}
          </p>
          <div className="mt-4 flex gap-2">
            {pending && (
              <Button size="sm" onClick={() => moderate(r, true)}>
                <CheckIcon className="size-4" aria-hidden /> Publish
              </Button>
            )}
            <Button size="sm" variant="danger" onClick={() => moderate(r, false)}>
              <Trash2 className="size-4" aria-hidden /> Delete
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Messages() {
  const { data, error, setData } = useLoad(() => api.get<Message[]>("/admin/messages"), []);
  if (error) return <p className="text-danger">{error}</p>;
  if (data?.length === 0) return <p className="text-sm text-muted">No messages yet. Messages from the contact form appear here.</p>;

  async function markRead(m: Message) {
    await api.patch(`/admin/messages/${m.id}/read`).catch(() => undefined);
    setData((d) => d?.map((x) => (x.id === m.id ? { ...x, is_read: true } : x)) ?? null);
  }

  return (
    <ul className="space-y-3">
      {data?.map((m) => (
        <li key={m.id} className={cn("card p-5", !m.is_read && "border-primary/40")}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium">{m.subject}</span>
            {!m.is_read && <Badge tone="primary">New</Badge>}
            <span className="ml-auto text-xs text-muted">{formatDate(m.created_at)}</span>
          </div>
          <p className="mt-2 whitespace-pre-line text-sm text-muted">{m.message}</p>
          <p className="mt-3 text-sm">
            {m.name},{" "}
            <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="text-primary hover:text-accent">
              {m.email}
            </a>
            {m.phone && `, ${m.phone}`}
          </p>
          {!m.is_read && (
            <Button size="sm" variant="subtle" className="mt-3" onClick={() => markRead(m)}>
              Mark as read
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

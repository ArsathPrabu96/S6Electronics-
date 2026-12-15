import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/services/api";
import type { Address, User } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge, EmptyState, Skeleton } from "@/components/ui/misc";
import { Field } from "@/pages/content/ContactPage";
import { AddressFields, AddressText, emptyAddress, validateAddress } from "@/components/account/AddressForm";
import { PasswordInput } from "@/pages/auth/AuthShell";
import { passwordProblem } from "@/pages/auth/RegisterPage";
import { MOBILE_RE, formatDate } from "@/lib/utils";
import { AccountShell } from "./AccountShell";

export default function AccountPage() {
  const [sp] = useSearchParams();
  const tab = sp.get("tab") === "addresses" || sp.get("tab") === "security" ? sp.get("tab")! : "profile";
  const title = tab === "addresses" ? "Addresses" : tab === "security" ? "Password & security" : "Profile";
  return (
    <AccountShell title={title} active={tab}>
      {tab === "addresses" ? <Addresses /> : tab === "security" ? <Security /> : <Profile />}
    </AccountShell>
  );
}

function errorsFrom(e: unknown, fallback: string): Record<string, string> {
  if (e instanceof ApiError) return e.fields && Object.keys(e.fields).length ? e.fields : { form: e.message };
  return { form: fallback };
}

function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: "", phone: "", marketing_opt_in: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) setF({ name: user.name, phone: user.phone ?? "", marketing_opt_in: user.marketing_opt_in ?? false });
  }, [user]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = "Enter your name.";
    if (!MOBILE_RE.test(f.phone)) er.phone = "Enter a 10-digit Indian mobile number.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      setUser(await api.put<User>("/account/profile", f));
      toast("Profile saved");
    } catch (err) {
      setErrors(errorsFrom(err, "Couldn't save your profile. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} noValidate className="card max-w-2xl space-y-5 p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="p-name" label="Full name" error={errors.name}>
          <input id="p-name" className="field" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} aria-invalid={!!errors.name} />
        </Field>
        <Field id="p-phone" label="Mobile number" error={errors.phone}>
          <input id="p-phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} className="field" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "") })} aria-invalid={!!errors.phone} />
        </Field>
      </div>
      <Field id="p-email" label="Email" hint="Contact support to change the email on your account.">
        <input id="p-email" className="field opacity-70" value={user?.email ?? ""} disabled />
      </Field>
      <label className="flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={f.marketing_opt_in} onChange={(e) => setF({ ...f, marketing_opt_in: e.target.checked })} className="accent-[#D4AF37]" />
        Email me about new arrivals and offers
      </label>
      {errors.form && <p className="text-sm text-danger" role="alert">{errors.form}</p>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button loading={busy}>Save profile</Button>
        {user && <span className="text-xs text-muted">Member since {formatDate(user.created_at)}</span>}
      </div>
    </form>
  );
}

function Addresses() {
  const toast = useToast();
  const [list, setList] = useState<Address[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Address | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .get<Address[]>("/account/addresses")
      .then((l) => {
        setList(l);
        setLoadError(null);
      })
      .catch((e: Error) => setLoadError(e.message));
  useEffect(() => {
    void load();
  }, []);

  function edit(a: Address) {
    setErrors({});
    setEditing(a);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const er = validateAddress(editing);
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const { id, ...body } = editing;
      if (id) await api.put(`/account/addresses/${id}`, body);
      else await api.post("/account/addresses", body);
      toast("Address saved");
      setEditing(null);
      await load();
    } catch (err) {
      setErrors(errorsFrom(err, "Couldn't save the address. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(a: Address) {
    if (!confirm(`Remove the address "${a.label}"?`)) return;
    try {
      await api.del(`/account/addresses/${a.id}`);
      toast("Address removed", "info");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't remove the address.", "error");
    }
  }

  if (editing) {
    return (
      <form onSubmit={save} noValidate className="card max-w-2xl p-6">
        <h2 className="mb-5 font-display text-lg font-semibold">{editing.id ? "Edit address" : "Add an address"}</h2>
        <AddressFields value={editing} onChange={setEditing} errors={errors} idPrefix="ad" />
        <label className="mt-4 flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={!!editing.is_default} onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })} className="accent-[#D4AF37]" />
          Use as my default address
        </label>
        {errors.form && <p className="mt-3 text-sm text-danger" role="alert">{errors.form}</p>}
        <div className="mt-6 flex gap-3">
          <Button loading={busy}>Save address</Button>
          <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
            Cancel
          </Button>
        </div>
      </form>
    );
  }

  if (loadError) return <p className="text-danger">{loadError}</p>;
  if (!list) return <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>;

  if (list.length === 0) {
    return (
      <EmptyState
        icon={<MapPin className="size-6" />}
        title="No saved addresses"
        body="Save an address to check out faster next time."
        action={<Button onClick={() => edit({ ...emptyAddress })}>Add an address</Button>}
      />
    );
  }

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className="card flex flex-col p-5">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-sm font-medium">{a.label}</span>
              {a.is_default && <Badge tone="accent">Default</Badge>}
            </div>
            <AddressText a={a} />
            <div className="mt-auto flex gap-4 pt-4 text-sm">
              <button onClick={() => edit(a)} className="flex items-center gap-1 text-muted hover:text-fg">
                <Pencil className="size-3.5" aria-hidden /> Edit
              </button>
              <button onClick={() => remove(a)} className="flex items-center gap-1 text-muted hover:text-danger">
                <Trash2 className="size-3.5" aria-hidden /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      <Button variant="subtle" className="mt-5" onClick={() => edit({ ...emptyAddress })}>
        <Plus className="size-4" aria-hidden /> Add an address
      </Button>
    </div>
  );
}

function Security() {
  const toast = useToast();
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = passwordProblem(pw);
    if (!cur) return setErr("Enter your current password.");
    if (p) return setErr(p);
    if (pw !== pw2) return setErr("The new passwords don't match.");
    setBusy(true);
    setErr(null);
    try {
      await api.post("/auth/change-password", { current_password: cur, new_password: pw });
      toast("Password changed. Other devices have been signed out.");
      setCur("");
      setPw("");
      setPw2("");
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.message : "Couldn't change the password. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card max-w-md space-y-5 p-6">
      <Field id="s-cur" label="Current password">
        <PasswordInput id="s-cur" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
      </Field>
      <Field id="s-new" label="New password" hint="At least 8 characters with letters and numbers.">
        <PasswordInput id="s-new" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
      </Field>
      <Field id="s-new2" label="Confirm new password">
        <PasswordInput id="s-new2" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
      </Field>
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}
      <Button loading={busy}>Change password</Button>
      <p className="text-xs text-muted">Changing your password signs you out on every other device.</p>
    </form>
  );
}

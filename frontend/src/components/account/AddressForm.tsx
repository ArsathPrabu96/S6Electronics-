import type { Address } from "@/types";
import { Field } from "@/pages/content/ContactPage";
import { INDIAN_STATES, MOBILE_RE, PINCODE_RE } from "@/lib/utils";

export const emptyAddress: Address = {
  label: "Home",
  full_name: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false,
};

export function validateAddress(a: Address) {
  const e: Record<string, string> = {};
  if (a.full_name.trim().length < 2) e.full_name = "Enter the recipient's name.";
  if (!MOBILE_RE.test(a.phone)) e.phone = "Enter a 10-digit Indian mobile number.";
  if (a.line1.trim().length < 3) e.line1 = "Enter house number and street.";
  if (a.city.trim().length < 2) e.city = "Enter the city.";
  if (!a.state) e.state = "Choose a state.";
  if (!PINCODE_RE.test(a.pincode)) e.pincode = "Enter a valid 6-digit PIN code.";
  return e;
}

export function AddressFields({
  value,
  onChange,
  errors,
  idPrefix = "a",
  showLabel = true,
}: {
  value: Address;
  onChange: (a: Address) => void;
  errors: Record<string, string>;
  idPrefix?: string;
  showLabel?: boolean;
}) {
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onChange({ ...value, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value });
  const id = (k: string) => `${idPrefix}-${k}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field id={id("name")} label="Full name" error={errors.full_name}>
        <input id={id("name")} className="field" value={value.full_name} onChange={set("full_name")} autoComplete="name" aria-invalid={!!errors.full_name} />
      </Field>
      <Field id={id("phone")} label="Mobile number" error={errors.phone}>
        <input id={id("phone")} inputMode="numeric" maxLength={10} className="field" value={value.phone} onChange={set("phone")} autoComplete="tel-national" aria-invalid={!!errors.phone} />
      </Field>
      <div className="sm:col-span-2">
        <Field id={id("line1")} label="House / flat, street" error={errors.line1}>
          <input id={id("line1")} className="field" value={value.line1} onChange={set("line1")} autoComplete="address-line1" aria-invalid={!!errors.line1} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field id={id("line2")} label="Area, landmark (optional)">
          <input id={id("line2")} className="field" value={value.line2} onChange={set("line2")} autoComplete="address-line2" />
        </Field>
      </div>
      <Field id={id("city")} label="City" error={errors.city}>
        <input id={id("city")} className="field" value={value.city} onChange={set("city")} autoComplete="address-level2" aria-invalid={!!errors.city} />
      </Field>
      <Field id={id("pin")} label="PIN code" error={errors.pincode}>
        <input id={id("pin")} inputMode="numeric" maxLength={6} className="field" value={value.pincode} onChange={set("pincode")} autoComplete="postal-code" aria-invalid={!!errors.pincode} />
      </Field>
      <Field id={id("state")} label="State" error={errors.state}>
        <select id={id("state")} className="field" value={value.state} onChange={set("state")} autoComplete="address-level1" aria-invalid={!!errors.state}>
          <option value="">Choose state</option>
          {INDIAN_STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Field>
      {showLabel && (
        <Field id={id("label")} label="Save as">
          <select id={id("label")} className="field" value={value.label} onChange={set("label")}>
            {["Home", "Work", "College", "Other"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      )}
    </div>
  );
}

export function AddressText({ a }: { a: Partial<Address> }) {
  return (
    <address className="not-italic text-sm leading-relaxed text-muted">
      <span className="text-fg">{a.full_name}</span>
      <br />
      {a.line1}
      {a.line2 ? `, ${a.line2}` : ""}
      <br />
      {a.city}, {a.state} {a.pincode}
      <br />
      Mobile {a.phone}
    </address>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import "./bag.css";
import { BAG_OPEN_EVENT, bag, useBag } from "./bag";
import { findById, formatCatalogPrice, MAX_QTY } from "@/lib/catalog";
import { STATIC_EXPORT, withBasePath } from "@/lib/site-mode";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: string, cb: (r: { error?: { description?: string } }) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let razorpayScript: Promise<void> | undefined;
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  razorpayScript ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      razorpayScript = undefined;
      reject(new Error("Could not load Razorpay. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return razorpayScript;
}

const empty = { name: "", email: "", phone: "", line1: "", line2: "", city: "", state: "", postalCode: "" };
type Form = typeof empty;
type Step = "bag" | "details" | "done";

function validate(f: Form): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  const phone = f.phone.replace(/[\s()-]/g, "").replace(/^(\+?91|0)/, "");
  if (f.name.trim().length < 2) e.name = "Enter your name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = "Enter a valid email";
  if (!/^[6-9]\d{9}$/.test(phone)) e.phone = "Enter a 10-digit mobile number";
  if (f.line1.trim().length < 5) e.line1 = "Enter your address";
  if (f.city.trim().length < 2) e.city = "Enter your city";
  if (f.state.trim().length < 2) e.state = "Enter your state";
  if (!/^\d{6}$/.test(f.postalCode.trim())) e.postalCode = "Enter a 6-digit PIN code";
  return e;
}

export default function BagCheckout() {
  const lines = useBag();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("bag");
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState<{ orderNumber: string; paymentId: string }>();
  const panelRef = useRef<HTMLElement>(null);

  const items = lines.flatMap((l) => {
    const product = findById(l.id);
    return product ? [{ ...l, product }] : [];
  });
  const count = items.reduce((n, i) => n + i.quantity, 0);
  const subtotal = items.reduce((n, i) => n + i.quantity * i.product.priceInr, 0);

  useEffect(() => {
    const show = () => {
      setStep((s) => (s === "done" ? "bag" : s));
      setOpen(true);
    };
    window.addEventListener(BAG_OPEN_EVENT, show);
    return () => window.removeEventListener(BAG_OPEN_EVENT, show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && setOpen(false);
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    document.body.classList.add("mc-modal-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("mc-modal-open");
    };
  }, [open, busy]);

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function pay() {
    setMessage("");
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (STATIC_EXPORT) {
      setMessage("Online payment is unavailable on this static-hosted site. Deploy the storefront to a Node.js host to enable secure Razorpay checkout.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
          customer: { name: form.name, email: form.email, phone: form.phone },
          shipping: { line1: form.line1, line2: form.line2, city: form.city, state: form.state, postalCode: form.postalCode },
        }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error || "We could not start the payment.");
      await loadRazorpay();
      const rzp = new window.Razorpay!({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "Melt Culture",
        description: `${count} hand-poured ${count === 1 ? "piece" : "pieces"}`,
        prefill: { name: form.name, email: form.email, contact: form.phone },
        theme: { color: "#a34b42" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (r: RazorpayResponse) => {
          try {
            const verify = await fetch("/api/razorpay/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(r),
            });
            const out = await verify.json();
            if (!verify.ok || !out.ok) throw new Error(out.error || "verify");
            bag.clear();
            setReceipt({ orderNumber: out.orderNumber, paymentId: r.razorpay_payment_id });
            setStep("done");
          } catch {
            setMessage(`We could not confirm your payment automatically. If money was deducted, message us on WhatsApp with payment ID ${r.razorpay_payment_id}.`);
          } finally {
            setBusy(false);
          }
        },
      });
      rzp.on("payment.failed", (r) => {
        setMessage(r.error?.description || "The payment did not go through. You have not been charged; please try again.");
        setBusy(false);
      });
      rzp.open();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const field = (key: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={`mc-bag-field${errors[key] ? " has-error" : ""}`}>
      <span>{label}</span>
      <input value={form[key]} onChange={set(key)} disabled={busy} aria-invalid={Boolean(errors[key])} {...props} />
      {errors[key] && <em role="alert">{errors[key]}</em>}
    </label>
  );

  return (
    <>
      <button className="mc-bag-fab" type="button" onClick={() => { setStep("bag"); setOpen(true); }} aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8Zm3 0V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {count > 0 && <span className="mc-bag-count">{count}</span>}
      </button>

      {open && (
        <div className="mc-bag-backdrop" role="presentation" onMouseDown={() => !busy && setOpen(false)}>
          <aside ref={panelRef} tabIndex={-1} className="mc-bag-panel" role="dialog" aria-modal="true" aria-labelledby="mc-bag-title" onMouseDown={(e) => e.stopPropagation()}>
            <header>
              <div>
                <p className="mc-dialog-kicker">{step === "details" ? "SHIPPING DETAILS" : step === "done" ? "THANK YOU" : "YOUR BAG"}</p>
                <h2 id="mc-bag-title">{step === "done" ? "Order confirmed." : step === "details" ? "Almost there." : "Your bag."}</h2>
              </div>
              <button className="mc-dialog-close mc-bag-close" type="button" onClick={() => setOpen(false)} disabled={busy} aria-label="Close bag">×</button>
            </header>

            {step === "done" && receipt ? (
              <div className="mc-bag-body mc-bag-done">
                <p>Your payment was received and your order is with the workshop. A little something wonderfully odd is on its way.</p>
                <dl>
                  <dt>Order ID</dt><dd>{receipt.orderNumber}</dd>
                  <dt>Payment ID</dt><dd>{receipt.paymentId}</dd>
                </dl>
                <button className="mc-dialog-action" type="button" onClick={() => setOpen(false)}>Keep browsing</button>
              </div>
            ) : step === "details" ? (
              <div className="mc-bag-body">
                <div className="mc-bag-form">
                  {field("name", "Full name", { autoComplete: "name" })}
                  {field("email", "Email", { type: "email", autoComplete: "email" })}
                  {field("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", placeholder: "10-digit number" })}
                  {field("line1", "Address", { autoComplete: "address-line1" })}
                  {field("line2", "Apartment, landmark (optional)", { autoComplete: "address-line2" })}
                  <div className="mc-bag-row">
                    {field("city", "City", { autoComplete: "address-level2" })}
                    {field("state", "State", { autoComplete: "address-level1" })}
                  </div>
                  {field("postalCode", "PIN code", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" })}
                </div>
                {message && <p className="mc-bag-error" role="alert">{message}</p>}
              </div>
            ) : (
              <div className="mc-bag-body">
                {items.length === 0 ? (
                  <p className="mc-bag-empty">Your bag is empty.<br />Take your time.</p>
                ) : (
                  <ul className="mc-bag-items">
                    {items.map(({ id, quantity, product }) => (
                      <li key={id}>
                        {product.image ? <img src={withBasePath(product.image)} alt="" /> : <span className="mc-bag-thumb" />}
                        <div>
                          <h3>{product.name}</h3>
                          <p>{formatCatalogPrice(product.priceInr)}</p>
                          <div className="mc-bag-qty">
                            <button type="button" onClick={() => bag.setQuantity(id, quantity - 1)} aria-label={`Fewer ${product.name}`}>−</button>
                            <span aria-live="polite">{quantity}</span>
                            <button type="button" onClick={() => bag.setQuantity(id, quantity + 1)} disabled={quantity >= MAX_QTY} aria-label={`More ${product.name}`}>+</button>
                          </div>
                        </div>
                        <button className="mc-bag-remove" type="button" onClick={() => bag.remove(id)}>Remove</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {step !== "done" && (
              <footer>
                <div className="mc-bag-total"><span>Subtotal</span><strong>{formatCatalogPrice(subtotal)}</strong></div>
                <p>{STATIC_EXPORT ? "Razorpay needs a server-hosted deployment; GitHub Pages cannot process payments." : "Shipping across India is confirmed with you after your order."}</p>
                {step === "bag" ? (
                  <>
                    <button className="mc-dialog-action" type="button" disabled={!items.length || STATIC_EXPORT} onClick={() => setStep("details")}>
                      {STATIC_EXPORT ? "Online checkout requires server hosting" : "Checkout"}
                    </button>
                  </>
                ) : (
                  <>
                    <button className="mc-dialog-action" type="button" disabled={busy || !items.length} onClick={pay}>
                      {busy ? "Opening Razorpay…" : `Pay ${formatCatalogPrice(subtotal)} with Razorpay`}
                    </button>
                    <button className="mc-bag-wa" type="button" disabled={busy} onClick={() => { setStep("bag"); setMessage(""); }}>← Back to bag</button>
                  </>
                )}
              </footer>
            )}
          </aside>
        </div>
      )}
    </>
  );
}

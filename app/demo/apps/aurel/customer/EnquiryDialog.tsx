"use client";

import { useState } from "react";
import { submitEnquiry } from "../crm";
import { store } from "../store";
import type { Agent, ContactErrors, Listing } from "../types";
import { Dialog } from "../ui/Dialog";
import { DemoNote, Spinner, TextField, delay } from "../ui/Form";
import ui from "../ui/ui.module.css";
import css from "./dialogs.module.css";

interface Props {
  listing: Listing | null;
  agent: Agent;
  /** Lead source recorded in the CRM, e.g. "Website enquiry" or "Ask the agent". */
  source: string;
  title: string;
  initialMessage?: string;
  onClose: () => void;
  onFeature: (id: string) => void;
  onComplete: () => void;
}

export function EnquiryDialog({ listing, agent, source, title, initialMessage = "", onClose, onFeature, onComplete }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(initialMessage);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBanner("");
    setBusy(true);
    await delay(400 + (message.length % 4) * 120);
    const result = submitEnquiry(store.get(), { listingId: listing?.id ?? null, agentId: agent.id, contact: { name, email, phone }, message, source }, Date.now());
    setBusy(false);
    if (!result.ok) {
      setErrors(result.errors ?? {});
      setBanner(result.error === "invalid" ? "Please fix the highlighted details." : "This property is no longer available.");
      return;
    }
    store.set(() => result.state);
    onFeature("enquiry");
    onComplete();
    setSent(true);
  }

  if (sent) {
    return (
      <Dialog title="Message sent" onClose={onClose} testId="enquiry-sent">
        <div className={css.success} role="status">
          <p>
            Thank you, {name.split(" ")[0]}. {agent.name} will reply to {email}, usually within one business day.
          </p>
          <p className={ui.hint}>Demo only: nothing was sent. The message now sits in the agent&apos;s CRM inbox.</p>
        </div>
        <div className={css.actions}>
          <button type="button" className={ui.btn} onClick={onClose} data-testid="enquiry-done">
            Done
          </button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title={title} onClose={onClose} testId="enquiry-dialog">
      <p className={css.lead}>
        To {agent.name}, {agent.role}
        {listing ? ` about ${listing.address}, ${listing.suburb}` : ""}
      </p>
      <form onSubmit={submit} noValidate className={css.form} data-testid="enquiry-form">
        <TextField label="Full name" value={name} onChange={setName} error={errors.name} autoComplete="name" testId="enquiry-name" />
        <div className={ui.row}>
          <TextField label="Email" type="email" value={email} onChange={setEmail} error={errors.email} autoComplete="email" testId="enquiry-email" />
          <TextField label="Phone" type="tel" value={phone} onChange={setPhone} error={errors.phone} autoComplete="tel" placeholder="02 5550 0123" testId="enquiry-phone" />
        </div>
        <TextField label="Message" multiline value={message} onChange={setMessage} error={errors.message} testId="enquiry-message" />
        {banner ? <p className={`${ui.banner} ${ui.bannerError}`} role="alert">{banner}</p> : null}
        <DemoNote />
        <button type="submit" className={ui.btn} disabled={busy} data-testid="enquiry-submit">
          {busy ? <><Spinner /> Sending...</> : "Send message"}
        </button>
      </form>
    </Dialog>
  );
}

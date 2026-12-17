"use client";

import { useState } from "react";
import type { Agent } from "../types";
import { SelectField, TextField } from "../ui/Form";
import css from "./customer.module.css";

interface Props {
  agents: Agent[];
  onRequest: (agentId: string, message: string) => void;
}

export function Sell({ agents, onRequest }: Props) {
  const [address, setAddress] = useState("");
  const [suburb, setSuburb] = useState("");
  const [timing, setTiming] = useState("3-months");
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "");
  const [error, setError] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (address.trim().length < 5 || suburb.trim().length < 3) {
      setError("Enter the property address and suburb to request an appraisal.");
      return;
    }
    setError("");
    onRequest(agentId, `I would like a free appraisal of ${address.trim()}, ${suburb.trim()}. Preferred timing: ${timing.replace("-", " ")}.`);
  }

  return (
    <section className={css.section} aria-labelledby="sell-title">
      <header className={css.pageHead}>
        <p className={css.eyebrowDark}>Selling with AUREL</p>
        <h1 id="sell-title" className={css.pageTitle}>
          Sell with <em>conviction</em>
        </h1>
      </header>
      <div className={css.sellGrid}>
        <div className={css.sellCopy}>
          <p>Every AUREL listing is photographed at dusk, written by hand and introduced personally to a private list of buyers before it reaches the portals.</p>
          <ol className={css.steps}>
            <li>A private, no-obligation appraisal with your agent.</li>
            <li>A campaign plan with a clear price strategy and timeline.</li>
            <li>Styling, photography and a quiet pre-market introduction.</li>
            <li>Inspections, offers or auction, managed to settlement.</li>
          </ol>
        </div>
        <form className={css.sellForm} onSubmit={submit} noValidate data-testid="sell-form">
          <h2>Request an appraisal</h2>
          <TextField label="Property address" value={address} onChange={setAddress} autoComplete="street-address" testId="sell-address" />
          <TextField label="Suburb" value={suburb} onChange={setSuburb} testId="sell-suburb" />
          <SelectField label="When are you thinking of selling?" value={timing} onChange={setTiming} testId="sell-timing" options={[{ value: "this-month", label: "This month" }, { value: "3-months", label: "In the next 3 months" }, { value: "6-months", label: "In 6 months or more" }]} />
          <SelectField label="Preferred agent" value={agentId} onChange={setAgentId} testId="sell-agent" options={agents.map((a) => ({ value: a.id, label: a.name }))} />
          {error ? <p role="alert" className={css.formError}>{error}</p> : null}
          <button type="submit" className={css.primary} data-testid="sell-continue">
            Continue
          </button>
        </form>
      </div>
    </section>
  );
}

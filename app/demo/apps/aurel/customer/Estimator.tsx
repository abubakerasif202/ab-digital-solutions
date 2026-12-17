"use client";

import { useState } from "react";
import { aud, audWhole } from "../../../_shared/format";
import { PERIODS, repayment, type Frequency } from "../search";
import { SelectField, TextField } from "../ui/Form";
import css from "./property.module.css";

interface Props {
  price: number;
  onUse: () => void;
}

const num = (v: string, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function Estimator({ price, onUse }: Props) {
  const [priceIn, setPriceIn] = useState(String(price));
  const [deposit, setDeposit] = useState("20");
  const [rate, setRate] = useState("6.2");
  const [years, setYears] = useState("30");
  const [freq, setFreq] = useState<Frequency>("monthly");
  const input = { price: num(priceIn, price), depositPct: num(deposit, 20), ratePct: num(rate, 6), years: num(years, 30), frequency: freq };
  const r = repayment(input);
  const errors = {
    price: input.price < 100_000 ? "Enter a price of at least $100,000." : undefined,
    deposit: input.depositPct < 0 || input.depositPct > 100 ? "Deposit must be between 0% and 100%." : undefined,
    rate: input.ratePct < 0 || input.ratePct > 20 ? "Enter a rate between 0% and 20%." : undefined,
    years: input.years < 1 || input.years > 40 ? "Term must be between 1 and 40 years." : undefined,
  };
  const invalid = Object.values(errors).some(Boolean);
  const periodWord = freq === "monthly" ? "month" : freq === "fortnightly" ? "fortnight" : "week";

  const w = 560;
  const h = 220;
  const pad = 28;
  const maxY = Math.max(r.loan, r.totalInterest, 1);
  const steps = r.balances.length - 1 || 1;
  const x = (i: number) => pad + (i / steps) * (w - pad * 2);
  const y = (v: number) => h - pad - (v / maxY) * (h - pad * 2);
  const balancePath = r.balances.map((b, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(b).toFixed(1)}`).join(" ");
  const interestPath = r.interest.map((b, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(b).toFixed(1)}`).join(" ");

  return (
    <section className={css.estimator} aria-labelledby="est-title" data-testid="estimator">
      <h2 id="est-title" className={css.h2}>
        Repayment <em>estimator</em>
      </h2>
      <p className={css.estNote}>An estimate only, not financial advice. It excludes stamp duty, fees, offset accounts and changes to your rate.</p>
      <div className={css.estGrid}>
        <form className={css.estForm} onSubmit={(e) => e.preventDefault()} onChange={onUse}>
          <TextField label="Purchase price ($)" type="number" inputMode="numeric" value={priceIn} onChange={setPriceIn} error={errors.price} testId="est-price" min={0} step={10000} />
          <div className={css.twoCol}>
            <TextField label="Deposit (%)" type="number" inputMode="decimal" value={deposit} onChange={setDeposit} error={errors.deposit} testId="est-deposit" min={0} max={100} step={1} />
            <TextField label="Interest rate (% p.a.)" type="number" inputMode="decimal" value={rate} onChange={setRate} error={errors.rate} testId="est-rate" min={0} max={20} step={0.05} />
          </div>
          <div className={css.twoCol}>
            <TextField label="Loan term (years)" type="number" inputMode="numeric" value={years} onChange={setYears} error={errors.years} testId="est-years" min={1} max={40} step={1} />
            <SelectField label="Repayment frequency" value={freq} onChange={(v) => setFreq(v as Frequency)} testId="est-frequency" options={(Object.keys(PERIODS) as Frequency[]).map((f) => ({ value: f, label: f[0].toUpperCase() + f.slice(1) }))} />
          </div>
        </form>
        <div className={css.estResult} aria-live="polite">
          {invalid ? (
            <p className={css.estInvalid}>Fix the highlighted values to see an estimate.</p>
          ) : (
            <>
              <p className={css.estLabel}>Estimated repayment</p>
              <p className={css.estBig} data-testid="est-payment">
                {aud(r.payment)}
                <span> / {periodWord}</span>
              </p>
              <dl className={css.estFacts}>
                <div>
                  <dt>Loan amount</dt>
                  <dd data-testid="est-loan">{audWhole(r.loan)}</dd>
                </div>
                <div>
                  <dt>Deposit</dt>
                  <dd>{audWhole(r.deposit)}</dd>
                </div>
                <div>
                  <dt>Total interest</dt>
                  <dd data-testid="est-interest">{audWhole(r.totalInterest)}</dd>
                </div>
                <div>
                  <dt>Total repaid</dt>
                  <dd>{audWhole(r.totalPaid)}</dd>
                </div>
              </dl>
            </>
          )}
        </div>
      </div>
      {!invalid ? (
        <figure className={css.estChart}>
          <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Loan balance falls from ${audWhole(r.loan)} to zero over ${input.years} years while cumulative interest rises to ${audWhole(r.totalInterest)}.`}>
            {[0, 0.5, 1].map((t) => (
              <line key={t} x1={pad} x2={w - pad} y1={y(maxY * t)} y2={y(maxY * t)} stroke="currentColor" strokeOpacity="0.14" />
            ))}
            <path d={`${balancePath} L${x(steps)} ${y(0)} L${x(0)} ${y(0)}Z`} fill="var(--brass)" opacity="0.22" />
            <path d={balancePath} fill="none" stroke="var(--brass-deep)" strokeWidth="2.5" />
            <path d={interestPath} fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 4" />
            <text x={pad} y={h - 6} fontSize="12" fill="currentColor">
              Year 0
            </text>
            <text x={w - pad} y={h - 6} fontSize="12" textAnchor="end" fill="currentColor">
              Year {input.years}
            </text>
          </svg>
          <figcaption>
            <span className={css.keySwatch} data-kind="balance" /> Loan balance <span className={css.keySwatch} data-kind="interest" /> Interest paid to date
          </figcaption>
        </figure>
      ) : null}
    </section>
  );
}

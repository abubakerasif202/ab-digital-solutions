"use client";

import { useState } from "react";
import { relative } from "../dates";
import { convertThreadToLead, replyToThread, setThreadUnread } from "../crm";
import { store } from "../store";
import type { AurelState } from "../types";
import { Spinner, delay } from "../ui/Form";
import css from "./admin.module.css";

interface Props {
  state: AurelState;
  now: number;
  initial: string | null;
  onFeature: (id: string) => void;
}

export function Inbox({ state, now, initial, onFeature }: Props) {
  const [selected, setSelected] = useState<string | null>(initial);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const threads = [...state.threads].sort((a, b) => b.updatedAt - a.updatedAt);
  const thread = threads.find((t) => t.id === selected);
  const unread = threads.filter((t) => t.unread).length;

  function select(id: string) {
    setSelected(id);
    setNotice("");
    store.set((s) => setThreadUnread(s, id, false));
    onFeature("inbox-read");
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!thread || !reply.trim()) return;
    setBusy(true);
    await delay(500);
    store.set((s) => replyToThread(s, thread.id, reply, Date.now()));
    setBusy(false);
    setReply("");
    setNotice("Reply sent (demo only: nothing leaves this browser).");
    onFeature("inbox-reply");
  }

  return (
    <section className={css.pane} aria-labelledby="inbox-title">
      <div className={css.toolbar}>
        <h2 id="inbox-title" className={css.paneTitle}>
          Inbox
        </h2>
        <p className={css.stats} role="status" aria-live="polite" data-testid="inbox-unread">
          {unread} unread
        </p>
      </div>
      <div className={`${css.split} ${thread ? css.splitOpen : ""}`}>
        <ul className={css.threadList} aria-label="Conversations">
          {threads.map((t) => (
            <li key={t.id}>
              <button type="button" className={`${css.threadRow} ${t.id === selected ? css.rowOn : ""}`} aria-current={t.id === selected ? "true" : undefined} onClick={() => select(t.id)} data-testid={`thread-${t.id}`}>
                {t.unread ? <span className={css.unreadDot} aria-label="Unread" /> : null}
                <strong>{t.name}</strong>
                <span className={css.muted}>{relative(t.updatedAt, now)}</span>
                <span className={css.threadSubject}>{t.subject}</span>
              </button>
            </li>
          ))}
          {threads.length === 0 ? <li className={css.colEmpty}>Inbox zero.</li> : null}
        </ul>
        <div className={css.threadView} aria-live="polite">
          {thread ? (
            <>
              <button type="button" className={css.backLink} onClick={() => setSelected(null)}>
                &larr; All conversations
              </button>
              <h3 className={css.subTitle}>{thread.subject}</h3>
              <p className={css.muted}>
                {thread.name} &middot; {thread.email}
              </p>
              <div className={css.drawerActions}>
                <button type="button" className={css.btnSmall} onClick={() => store.set((s) => setThreadUnread(s, thread.id, !thread.unread))} data-testid="thread-toggle-unread">
                  Mark as {thread.unread ? "read" : "unread"}
                </button>
                {thread.leadId ? (
                  <span className={css.muted}>Linked to a lead</span>
                ) : (
                  <button type="button" className={css.btnSmall} onClick={() => { store.set((s) => convertThreadToLead(s, thread.id, Date.now())); onFeature("inbox-convert"); setNotice("Converted to a lead and added to the pipeline."); }} data-testid="thread-convert">
                    Convert to lead
                  </button>
                )}
              </div>
              <ol className={css.messages}>
                {thread.messages.map((m) => (
                  <li key={m.id} className={m.from === "agent" ? css.msgAgent : css.msgBuyer}>
                    <span className={css.muted}>{m.from === "agent" ? "You" : thread.name} &middot; {relative(m.at, now)}</span>
                    <p>{m.text}</p>
                  </li>
                ))}
              </ol>
              {notice ? <p className={css.toast} role="status">{notice}</p> : null}
              <form className={css.stack} onSubmit={send}>
                <label className={css.inline}>
                  <span>Reply</span>
                  <textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} data-testid="reply-input" />
                </label>
                <button type="submit" className={css.btn} disabled={busy || !reply.trim()} data-testid="reply-send">
                  {busy ? <><Spinner /> Sending...</> : "Send reply"}
                </button>
              </form>
            </>
          ) : (
            <p className={css.colEmpty}>Select a conversation.</p>
          )}
        </div>
      </div>
    </section>
  );
}

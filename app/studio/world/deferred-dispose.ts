type Disposable = { dispose: () => void };
type PageVisibility = Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;

/**
 * Quality rebuilds replace geometry and materials that keep the same shader parameters. Disposing the old
 * materials straight away drops their shared programs to zero users, so three deletes them and the
 * replacement links them again mid-session (a visible hitch). Free the previous level two frames later,
 * after the replacement has drawn and taken its own reference to those programs.
 *
 * Animation frames only stop on a hidden page, so a hidden page frees immediately instead. There is no
 * timer: a long main-thread stall must not release before the replacement draws. On unmount R3F forces
 * context loss, which frees GPU memory even if a release is still pending; three's delete calls are no-ops
 * on a lost context.
 */
export function disposeAfterNextFrames(
  items: Iterable<Disposable>,
  requestFrame: (callback: () => void) => unknown = requestAnimationFrame,
  page: PageVisibility | undefined = typeof document === "undefined" ? undefined : document,
) {
  const pending = [...items];
  let released = false;
  const onVisibility = () => { if (page?.visibilityState === "hidden") release(); };
  function release() {
    if (released) return;
    released = true;
    page?.removeEventListener("visibilitychange", onVisibility);
    for (const item of pending) item.dispose();
  }
  if (page?.visibilityState === "hidden") { release(); return; }
  page?.addEventListener("visibilitychange", onVisibility);
  requestFrame(() => requestFrame(release));
}

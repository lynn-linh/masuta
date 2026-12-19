// Tiny DOM helper: h("button.lr-btn.lr-btn--primary", { onclick }, "Make a drink").
type Child = Node | string | null | undefined | false;
type Props = Partial<Record<string, unknown>> & { onclick?: (e: MouseEvent) => void };

export function h<K extends keyof HTMLElementTagNameMap>(sel: `${K}${string}`, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = sel.split(".") as [K, ...string[]];
  const el = document.createElement(tag);
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k === "onclick") el.addEventListener("click", v as EventListener);
    else if (k in el && k !== "list") (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, String(v));
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}

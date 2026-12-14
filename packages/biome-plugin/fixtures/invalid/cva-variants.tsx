const A = (
  <header
    className={`flex items-center gap-3 ${active ? STUCK_HEADER : ""} ${pinned ? STUCK_EDGE : ""}`}
  />
);
const B = (
  <div
    className={["flex flex-wrap gap-2", open ? "border-b px-5" : "px-4"].join(
      " ",
    )}
  />
);
const C = <p className={over ? "bg-muted" : "bg-muted/30"} />;
const D = <p className={quiet ? "sr-only" : undefined} />;
const E = <p className={bold ? "font-semibold" : ""} />;
const F = <p className={`px-2 ${toneOf(selected)}`} />;
const G = (
  <p className={`flex ${SECTION_SIZE[depth]} ${SECTION_SPACE[depth]}`} />
);
const H = <p className={["flex", on && "gap-2"].filter(Boolean).join(" ")} />;
const I = <p class={on && "font-bold"} />;

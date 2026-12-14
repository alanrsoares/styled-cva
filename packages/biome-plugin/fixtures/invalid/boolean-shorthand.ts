const A = tw.span("text-xs", {
  variants: { $alert: { true: "text-destructive" } },
});
const B = tw(Box, "p-2", { variants: { $on: { true: "bg-muted" } } });
const C = tw.div.cva("p-2", { variants: { $on: { true: "bg-muted" } } });

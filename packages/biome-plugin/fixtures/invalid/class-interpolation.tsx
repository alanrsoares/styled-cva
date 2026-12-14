import tw from "@styled-cva/react";

const STUCK_HEADER = `sticky z-10 -mx-3 -mt-3 bg-card px-3 pt-3 pb-2 ${belowCompactBar}`;
const rowCls = "px-3 py-2 " + tone;
const A = <TableHead className={`${MENU_COLUMN} text-end`} />;
const B = <p className={`${note} text-destructive`} />;
const C = <span class={`py-2 ${BOOK_CELL}`} />;
const D = (
  <div className={`flex flex-wrap items-center gap-2 text-sm ${className}`} />
);
const E = <div className={"px-3 " + tone} />;
const F = tw.div(`flex ${extra}`, {
  variants: { $stuck: `sticky ${belowCompactBar}` },
});
const G = tw(Card, ["flex", `p-${n}`], {});

import tw from "some-other-tagged-template-lib";

const A = tw.div`  flex   items-center `;
const B = tw(Button)`w-6 h-6`;
const C = tw.div("p-2", { variants: { $on: { true: "bg-muted" } } });

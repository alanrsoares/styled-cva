import tw from "@styled-cva/react";

const API_URL = `${base}/api/v1`;
const label = `Hello ${name}`;
const message = "Hello " + name;
const HELP_TEXT = `Read the Grid guide at ${url}`;
const tagged = css`p-${n}`;
const plain = { variants: { $on: { true: `p-${n}` } } };
const A = <p className="flex gap-2" />;
const B = <p className={cn("flex", on && "gap-2")} />;
const C = <p className={styles.root} />;
const D = <p className={styles["root"]} />;
const E = <p className={on ? ACTIVE : IDLE} />;
const F = <p className={classes.join(" ")} />;
const G = <p title={`Hello ${name}`} />;
const H = tw.div("flex", { variants: { $stuck: ["sticky z-10", shared] } });

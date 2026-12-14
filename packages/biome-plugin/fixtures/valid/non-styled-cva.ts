const s = "a b";
export const a = s.replace(" ", "T");
export const b = s.split("x  y", 2);
export const c = s.concat(
  "aaaaaaaaaa bbbbbbbbbbbb cccccccccccc dddddddddddd eeeeeeeeeeee ffffffffffff gggg",
  {
    variants: {
      $x: {
        true: "aaaaaaaaaa bbbbbbbbbbbb cccccccccccc dddddddddddd eeeeeeeeeeee ffffffffffff",
      },
    },
  },
);
export const d = String.raw`w-4 h-4  gap-2`;
export const e = String.raw`aaaaaaaaaa bbbbbbbbbbbb cccccccccccc dddddddddddd eeeeeeeeeeee ffffffffffff gggggggg`;

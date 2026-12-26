<script setup lang="ts">
import tw, { cn } from "@styled-cva/vue";
import { ref } from "vue";

const selectedVariant = ref<"primary" | "secondary" | "ghost">("primary");

// --- Basic styled components (tagged template) ---
const Section = tw.section`flex flex-col gap-4 p-6 rounded-xl bg-[#1a1a1a] border border-[#333]`;
const SectionTitle = tw.h2`text-lg font-semibold m-0 text-white`;
const SectionDesc = tw.p`text-sm text-[#888] m-0`;
const Row = tw.div`flex flex-wrap items-center gap-3`;
const Code = tw.code`text-xs bg-[#0d0d0d] text-[#a5d6ff] px-2 py-1 rounded font-mono`;
const WithStyleBadge = tw.span`text-[10px] uppercase text-[#888]`.withStyle({
  letterSpacing: "0.12em",
});

// --- CVA: Button with $variant and $size (intrinsic shorthand uses same config) ---
const buttonBase =
  "font-medium rounded-lg border border-transparent cursor-pointer transition-colors focus:outline-2 focus:outline-[#646cff] focus:outline-offset-2";

const buttonCvaConfig = {
  variants: {
    $variant: {
      primary: "bg-[#646cff] text-white hover:bg-[#535bf2] border-[#646cff]",
      secondary: "bg-[#333] text-white hover:bg-[#444] border-[#444]",
      ghost: "bg-transparent text-[#888] hover:bg-[#222] hover:text-white border-transparent",
    },
    $size: {
      sm: "text-sm px-3 py-1.5",
      md: "text-base px-4 py-2",
      lg: "text-lg px-5 py-2.5",
    },
  },
  defaultVariants: {
    $variant: "primary",
    $size: "md",
  } as const,
  compoundVariants: [
    {
      $variant: "primary",
      $size: "lg",
      class: "ring-2 ring-[#646cff]/60 ring-offset-2 ring-offset-[#1a1a1a]",
    } as const,
  ],
};

const Button = tw.button.cva(buttonBase, buttonCvaConfig);
const ShorthandButton = tw.button(buttonBase, buttonCvaConfig);
const CustomButton = tw(Button)`text-red-400`;

// --- withProps: pre-configured buttons (default variant + type) ---
const PrimaryButton = Button.withProps({
  type: "button",
  $variant: "primary",
  $size: "md",
});
const SecondaryButton = Button.withProps({
  type: "button",
  $variant: "secondary",
  $size: "md",
});

// --- Polymorphic: same Button, render as <a> via $as ---
const Link = tw.a`font-medium text-[#646cff] no-underline hover:text-[#535bf2] hover:underline`;
</script>

<template>
  <main class="flex flex-col gap-8 w-full">
    <!-- 1. Basic: tagged template -->
    <Section>
      <SectionTitle>1. Basic styled components</SectionTitle>
      <SectionDesc>
        Use <Code>tw.element`classes`</Code> for simple styled elements. Same API as styled-components.
      </SectionDesc>
      <Row>
        <SectionTitle class="text-base!">This section is built with</SectionTitle>
        <Code>tw.section`...`</Code>
        <Code>tw.h2`...`</Code>
        <Code>tw.p`...`</Code>
      </Row>
      <Row>
        <label class="text-sm text-[#888]">withStyle:</label>
        <WithStyleBadge>template span + .withStyle()</WithStyleBadge>
      </Row>
    </Section>

    <!-- 2. CVA: variants + size -->
    <Section>
      <SectionTitle>2. CVA variants</SectionTitle>
      <SectionDesc>
        <Code>tw.button.cva(base, { variants: { $variant, $size } })</Code> or shorthand{' '}
        <Code>tw.button(base, { variants: { … } })</Code>. Use <Code>$</Code> prefix so props aren’t forwarded to the
        DOM.
      </SectionDesc>
      <Row>
        <label class="text-sm text-[#888]">Variant:</label>
        <Button type="button" $variant="primary" $size="md" @click="selectedVariant = 'primary'">
          Primary
        </Button>
        <Button type="button" $variant="secondary" $size="md" @click="selectedVariant = 'secondary'">
          Secondary
        </Button>
        <Button type="button" $variant="ghost" $size="md" @click="selectedVariant = 'ghost'">
          Ghost
        </Button>
      </Row>
      <Row>
        <label class="text-sm text-[#888]">Size:</label>
        <Button type="button" v-bind="{ $variant: selectedVariant, $size: 'sm' }">Small</Button>
        <Button type="button" v-bind="{ $variant: selectedVariant, $size: 'md' }">Medium</Button>
        <Button type="button" v-bind="{ $variant: selectedVariant, $size: 'lg' }">Large</Button>
      </Row>
      <Row>
        <label class="text-sm text-[#888]">compoundVariants:</label>
        <Button type="button" v-bind="{ $variant: 'primary', $size: 'lg' }">primary + lg → ring</Button>
      </Row>
      <Row>
        <label class="text-sm text-[#888]">Intrinsic shorthand:</label>
        <ShorthandButton type="button" v-bind="{ $variant: 'ghost', $size: 'sm' }">tw.button(base, config)</ShorthandButton>
      </Row>
    </Section>

    <!-- 3. withProps -->
    <Section>
      <SectionTitle>3. withProps</SectionTitle>
      <SectionDesc>
        <Code>.withProps({ type: 'button', $variant: 'primary' })</Code> — lock in default props so callers don’t
        repeat them.
      </SectionDesc>
      <Row>
        <PrimaryButton>Primary (defaults)</PrimaryButton>
        <SecondaryButton>Secondary (defaults)</SecondaryButton>
      </Row>
    </Section>

    <!-- 4. Polymorphic $as -->
    <Section>
      <SectionTitle>4. Polymorphic $as</SectionTitle>
      <SectionDesc>
        Same Button component, render as <Code>&lt;a&gt;</Code> with <Code>$as="a"</Code> and <Code>href</Code>.
      </SectionDesc>
      <Row>
        <Button v-bind="{ $as: 'a', href: 'https://github.com/alanrsoares/styled-cva', target: '_blank', $variant: 'primary', $size: 'md' }">
          Button as link →
        </Button>
      </Row>
    </Section>

    <!-- 5. Extend CVA -->
    <Section>
      <SectionTitle>5. Extend CVA — tw(Button)</SectionTitle>
      <SectionDesc>
        <Code>tw(Button)`text-red-400`</Code> — wrap an existing CVA component (same as React/Solid).
      </SectionDesc>
      <Row>
        <CustomButton v-bind="{ $variant: 'primary', $size: 'md' }">Extended (red label)</CustomButton>
        <CustomButton v-bind="{ $variant: 'secondary', $size: 'sm' }">Small secondary</CustomButton>
      </Row>
    </Section>

    <!-- 6. Utilities -->
    <Section>
      <SectionTitle>6. Utilities — cn()</SectionTitle>
      <SectionDesc>
        Re-exports from <Code>@styled-cva/vue</Code> include <Code>cn</Code>, <Code>cva</Code>,
        <Code>isTaggedTemplateArg</Code>.
      </SectionDesc>
      <Row>
        <label class="text-sm text-[#888]">cn():</label>
        <span :class="cn('rounded px-2 py-1 text-xs', 'bg-[#333] text-[#a5d6ff]')">cn (Tailwind v4)</span>
      </Row>
    </Section>

    <!-- Footer -->
    <Section>
      <SectionTitle>Learn more</SectionTitle>
      <SectionDesc>
        <Link href="https://github.com/alanrsoares/styled-cva" target="_blank">GitHub</Link>
        ·
        <Link href="https://www.npmjs.com/package/@styled-cva/vue" target="_blank">npm @styled-cva/vue</Link>
      </SectionDesc>
    </Section>
  </main>
</template>

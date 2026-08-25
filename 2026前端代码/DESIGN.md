---
name: Yongjin Financial Identity
colors:
  surface: '#f8f9ff'
  surface-dim: '#d0dbed'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dee9fc'
  surface-container-highest: '#d9e3f6'
  on-surface: '#121c2a'
  on-surface-variant: '#434654'
  inverse-surface: '#27313f'
  inverse-on-surface: '#eaf1ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0353da'
  primary: '#003da6'
  on-primary: '#ffffff'
  primary-container: '#0052d9'
  on-primary-container: '#cbd6ff'
  inverse-primary: '#b4c5ff'
  secondary: '#006d34'
  on-secondary: '#ffffff'
  secondary-container: '#74fa9b'
  on-secondary-container: '#007237'
  tertiary: '#5a4200'
  on-tertiary: '#ffffff'
  tertiary-container: '#785800'
  on-tertiary-container: '#ffd06d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#77fc9d'
  secondary-fixed-dim: '#59df84'
  on-secondary-fixed: '#00210b'
  on-secondary-fixed-variant: '#005226'
  tertiary-fixed: '#ffdfa0'
  tertiary-fixed-dim: '#fbbc00'
  on-tertiary-fixed: '#261a00'
  on-tertiary-fixed-variant: '#5c4300'
  background: '#f8f9ff'
  on-background: '#121c2a'
  surface-variant: '#d9e3f6'
typography:
  headline-xl:
    fontFamily: Manrope
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Manrope
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Hanken Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Hanken Grotesk
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-max: 1280px
  gutter: 24px
  margin-desktop: 64px
  margin-mobile: 20px
  unit-xs: 4px
  unit-sm: 8px
  unit-md: 16px
  unit-lg: 32px
  unit-xl: 64px
---

## Brand & Style

This design system is built on a foundation of **Corporate Modernism**, specifically tailored for the high-end financial sector and the Fujian business community in Shanghai. It balances traditional reliability with modern efficiency.

The aesthetic prioritizes clarity and precision. It utilizes generous whitespace to convey a sense of premium "breathing room," suggesting transparency and organized capital management. The visual language is structured yet welcoming, using subtle gradients and soft shadows to avoid the coldness often found in legacy banking apps. The goal is to evoke feelings of security, prosperity, and communal support.

## Colors

The palette is derived from the core values of trust and growth:
- **Primary (Institutional Blue):** A deep, vibrant blue (#0052D9) represents professional stability and global financial standards. It is used for primary navigation, main headings, and core UI actions.
- **Secondary (Prosperity Green):** A balanced green (#00A854) reflects the brand's name and the concept of "flowing capital" and growth. It is used for success states, financial indicators, and secondary brand marks.
- **Accent (Gold/Yellow):** A warm, high-contrast yellow (#FFBF00) is reserved exclusively for high-priority Call-to-Actions (CTAs) and critical loan highlights, echoing the traditional significance of gold in business.
- **Neutral (Slate):** A range of cool grays provides the structural framework, ensuring text remains highly legible and the interface feels grounded.

## Typography

The system uses a triple-sans approach to ensure maximum readability and a technical, high-end feel.

- **Headlines (Manrope):** Chosen for its modern, geometric construction that feels both friendly and engineered. It provides a confident voice for loan amounts and value propositions.
- **Body (Inter):** The workhorse of the system. Its tall x-height and neutral character make complex financial terms easy to digest across all screen sizes.
- **Labels & Data (Hanken Grotesk):** Used for micro-copy and technical labels where a sharper, more contemporary edge is required to differentiate metadata from body content.

## Layout & Spacing

The layout follows a **Fluid Grid** philosophy within a fixed-width container for desktop, ensuring the experience feels centered and premium.

- **Grid:** A 12-column grid is used for desktop (breakdated at 1024px+), shifting to a 4-column grid for mobile.
- **Rhythm:** An 8px linear scale governs all padding and margins. Vertical rhythm is strictly enforced to maintain the "clean" aesthetic, with large `unit-xl` gaps between major sections to emphasize the white space.
- **Alignment:** Content is generally center-aligned for marketing sections and left-aligned for data-dense transactional areas.

## Elevation & Depth

To maintain a "High-End" feel, the system avoids heavy, dark shadows in favor of **Tonal Layers** and **Ambient Depth**.

- **Surface Levels:** The background is `White (#FFFFFF)`. Cards and containers use `Off-white (#F9FAFB)` or very subtle `Light Blue (#F0F7FF)` tints to create separation.
- **Shadows:** When used, shadows are extremely diffused (e.g., `Y: 4px, Blur: 20px, Opacity: 4%`) using a tint of the primary blue rather than pure black. This creates a "levitating" effect for cards rather than a heavy drop.
- **Interactivity:** On hover, elements slightly lift (reduced blur, increased Y-offset) and gain a thin, 1px primary-colored border to indicate focus.

## Shapes

The shape language is defined as **Rounded (Level 2)**. 

- **Standard Elements:** Buttons and input fields use a `0.5rem (8px)` radius, striking a balance between the sternness of finance and the approachability of a community-focused brand.
- **Feature Containers:** Large cards and promotional banners use `1rem (16px)` for a softer, more modern presentation.
- **Iconography:** Icons should be enclosed in circular or softly rounded background shapes to reinforce the "friendly" aspect of the brand.

## Components

- **Buttons:** 
    - *Primary:* Solid Primary Blue with white text.
    - *CTA:* Solid Accent Yellow with Dark Neutral text for maximum visibility.
    - *Ghost:* Primary Blue outline with transparent background for secondary actions.
- **Cards:** White background with a 1px border (#E5E7EB). They should include generous internal padding (32px) and icons placed in the top-left or bottom-right to guide the eye.
- **Input Fields:** Minimalist design with a 1px slate border that thickens and turns Primary Blue on focus. Labels sit clearly above the field in `label-sm`.
- **Chips/Badges:** Small, high-contrast pills used for "Verified," "New," or "Fast Approval" statuses.
- **Iconography:** Use "Linear" style icons with a 2px stroke weight. Avoid filled icons unless used as a background indicator.
- **Trust Bar:** A dedicated component for banking partner logos, displayed in grayscale with a 50% opacity hover state to return them to full color.
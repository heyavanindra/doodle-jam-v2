/**
 * DoodleJam signature neo-brutalist & pop color palette.
 * Carefully curated to match the brand identity and hand-drawn whiteboard aesthetic.
 */

export const STROKE_PALETTE = [
  '#000000', // Pitch Black (Default ink)
  '#05E17A', // DoodleJam Neon Green (Brand Primary)
  '#FF7A05', // Retro Orange (Brand Accent)
  '#0099FF', // Electric Blue
  '#FFBF00', // Sunflower Yellow
  '#7A83FF', // Retro Violet
  '#E03131', // Crimson Red
  '#FFFFFF', // Crisp White
] as const;

export const FILL_PALETTE = [
  'transparent', // None / Hollow
  '#DCFCE7',     // Mint Green (Theme background tint)
  '#FEF08A',     // Pastel Lemon
  '#E0F2FE',     // Sky Blue
  '#FFEDD5',     // Soft Peach
  '#F3E8FF',     // Lavender Purple
  '#FEE2E2',     // Soft Rose
  '#F3F4F6',     // Light Chalk Gray
] as const;

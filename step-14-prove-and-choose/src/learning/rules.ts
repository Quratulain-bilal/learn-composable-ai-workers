/**
 * Constants mirrored from `docs/learning-rules.md` (written 2026-12-10,
 * before the first dream). If the file and this module disagree, the file
 * is wrong, not the code.
 */

/** Minimum independent finished assignments before a lesson may be proposed. */
export const MIN_INDEPENDENT_ASSIGNMENTS = 3;

/** Maximum length of a lesson's text. */
export const MAX_LESSON_CHARS = 500;

/**
 * The pass bar, fixed in advance: average judge score across held-out cases
 * must be at least `judgeMin`, and no single case may score below `caseMin`.
 */
export const PASS_BAR = {
  judgeMin: 0.8,
  caseMin: 0.6,
} as const;

export const NAME_MIN = 2
export const NAME_MAX = 24

/** Characters that are invisible or reorder text. Mirrors the display_name_visible constraint. */
// eslint-disable-next-line no-control-regex
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/gu

export type NameResult = { ok: true; name: string } | { ok: false; message: string }

/** Cleans a typed name and checks the same rules the database enforces. */
export function parseDisplayName(input: string): NameResult {
  const name = input.normalize('NFC').replace(/\s+/gu, ' ').replace(INVISIBLE, '').trim()
  // Count code points, as Postgres char_length does, so an emoji is one character.
  const length = [...name].length
  if (length === 0) return { ok: false, message: 'Enter a name so we know what to call you.' }
  if (length < NAME_MIN) return { ok: false, message: `Use at least ${NAME_MIN} characters.` }
  if (length > NAME_MAX) return { ok: false, message: `Keep it to ${NAME_MAX} characters or fewer.` }
  return { ok: true, name }
}

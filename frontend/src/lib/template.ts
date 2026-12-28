/** A piece of a sentence: plain words, or the name of a slot to fill with a control. */
export type TemplatePart = string | { slot: string };

/** "A {from} car" -> ["A ", {slot: "from"}, " car"]. Lets a translated sentence hold controls. */
export function splitTemplate(text: string): TemplatePart[] {
  return text
    .split(/(\{\w+\})/)
    .filter((part) => part !== '')
    .map((part) => (/^\{\w+\}$/.test(part) ? { slot: part.slice(1, -1) } : part));
}

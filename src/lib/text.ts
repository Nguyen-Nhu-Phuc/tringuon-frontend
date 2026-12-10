const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function takeCharacters(text: string, count: number): string {
  let length = 0;
  for (const { index } of graphemes.segment(text)) {
    if (length === count) return text.slice(0, index);
    length += 1;
  }
  return text;
}

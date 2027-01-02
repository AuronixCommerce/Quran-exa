// The bundled Arabic follows the King Fahd Complex font encoding, where three
// unrelated code points stand for the "open" tanween of the printed Mushaf.
// Ordinary fonts draw those code points as different marks. Unicode has proper
// ones, so show those. Display only: stored, copied and searched text is the
// untouched source.
const open: Record<string, string> = {
  "\u0657": "\u08F0", // open fathatan
  "\u065E": "\u08F1", // open dammatan
  "\u0656": "\u08F2", // open kasratan
};
export function mushaf(text: string) {
  return text.replace(/[\u0656\u0657\u065E]/g, (mark) => open[mark]);
}
/** End-of-ayah ornament with the verse number inside it. */
export const ayahMark = (ayah: number) =>
  "\u06DD" +
  String(ayah).replace(/\d/g, (n) => String.fromCharCode(0x0660 + Number(n)));

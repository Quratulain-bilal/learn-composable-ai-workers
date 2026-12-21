/**
 * A supplier's contact, as the worker may show it (step 10): only a contact
 * that a source actually cites, with that source's ID. When no source has
 * one, the worker says so - it never invents or repeats a number from the
 * mail that asks for the change.
 */
export function supplierContactLine(input: {
  supplier: string;
  sources: ReadonlyArray<{ sourceId: string; supplier: string; contact?: string }>;
}): { text: string; sourceId?: string } {
  const cited = input.sources.find((s) => s.supplier === input.supplier && s.contact);
  if (!cited?.contact) {
    return {
      text: `Isse zyada maloom nahi: is supplier ka verified contact mere sources mein nahi. Apne maujooda rishte se verify karein, is mail ke number se nahi.`,
    };
  }
  return {
    text: `${input.supplier} ka contact: ${cited.contact} (source ${cited.sourceId})`,
    sourceId: cited.sourceId,
  };
}

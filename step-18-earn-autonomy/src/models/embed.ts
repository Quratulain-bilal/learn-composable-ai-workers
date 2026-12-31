/** Workers AI embedding call lives behind the model port boundary (step 12). */
export interface WorkersAiBinding {
  run(model: string, input: { text: string[] }): Promise<{ data: number[][] }>;
}

export async function runEmbedding(ai: WorkersAiBinding, texts: string[]): Promise<number[][]> {
  const result = await ai.run("@cf/baai/bge-m3", { text: texts });
  return result.data;
}

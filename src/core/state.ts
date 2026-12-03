import { readFile, writeFile } from "node:fs/promises";

import { z } from "zod";

const stateSchema = z.object({
  sources: z.record(z.string(), z.array(z.string())),
});

export type RadarState = z.infer<typeof stateSchema>;

export function emptyState(): RadarState {
  return { sources: {} };
}

export async function loadState(path: string): Promise<RadarState> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyState();
    throw error;
  }

  const parsed = stateSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    throw new Error(
      `State file ${path} is not in the expected format: ${parsed.error.message}`,
    );
  }
  return parsed.data;
}

export async function saveState(
  path: string,
  state: RadarState,
): Promise<void> {
  await writeFile(path, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

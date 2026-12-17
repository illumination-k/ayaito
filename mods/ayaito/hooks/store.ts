import type { EngineInterface } from "claude-code";

/** Where runs were kept before the default moved out of the working tree. */
const LEGACY_STORE = ".runs";

/** The pane asks at every tick, so git is asked once per load; see forgetStore. */
let outside: Promise<string> | undefined;

/** Has the next defaultStore ask again: at a load, when the working directory can have changed. */
export function forgetStore(): void {
  outside = undefined;
}

/**
 * The store `ayaito run` uses when given no --store, worked out as `defaultStore` in src/cli.ts
 * does, so that the pane and the tools find the runs the CLI made: ayaito-runs in the git common
 * dir, or outside git the XDG state dir. A run that is already in ./.runs is found there.
 */
export async function defaultStore($: EngineInterface, runId?: string): Promise<string> {
  if (runId !== undefined && (await $.fs.exists(`${LEGACY_STORE}/${runId}`))) return LEGACY_STORE;
  outside ??= outsideTree($);
  return outside;
}

async function outsideTree($: EngineInterface): Promise<string> {
  const git = await $.process
    .run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"])
    .catch(() => undefined);
  const common = git?.exitCode === 0 ? git.stdout.trim() : "";
  if (common !== "") return `${common}/ayaito-runs`;
  // The spec says to ignore a relative XDG_STATE_HOME.
  const state = await $.env.get("XDG_STATE_HOME");
  const base = state?.startsWith("/") ? state : `${(await $.env.get("HOME")) ?? ""}/.local/state`;
  return `${base}/ayaito/runs`;
}

import { pickFiles, pickFolders } from "@/lib/dialog";
import { messageFromReason } from "@/lib/errors";
import { openPath } from "@/lib/reveal";

import { useJobStore } from "./jobStore";

/** Runs an action and routes any failure to the store's `error`. Never rejects. */
export async function runOrReportError(
  action: () => Promise<void>,
): Promise<void> {
  try {
    await action();
  } catch (reason) {
    useJobStore.setState({ error: messageFromReason(reason) });
  }
}

function addViaDialog(pick: () => Promise<string[]>): Promise<void> {
  return runOrReportError(async () => {
    const paths = await pick();
    if (paths.length > 0) {
      await useJobStore.getState().addItems(paths);
    }
  });
}

/** Opens the native file picker and queues the chosen files. No-op when nothing is chosen. */
export function addFilesViaDialog(): Promise<void> {
  return addViaDialog(pickFiles);
}

/** Opens the native folder picker and queues the chosen folders. No-op when nothing is chosen. */
export function addFoldersViaDialog(): Promise<void> {
  return addViaDialog(pickFolders);
}

/** Reveals a directory in the OS file explorer. No-op when `dir` is null. */
export function openDirectory(dir: string | null): Promise<void> {
  if (dir === null) return Promise.resolve();
  return runOrReportError(() => openPath(dir));
}

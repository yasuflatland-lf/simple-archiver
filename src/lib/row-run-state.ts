/** Finished means all bytes were processed. Only the job summary reports success. */
export type RowRunState = "pending" | "active" | "finished";

export function rowRunState(
  bytesDone: number,
  bytesTotal: number,
): RowRunState {
  if (bytesDone <= 0) return "pending";
  if (bytesTotal > 0 && bytesDone >= bytesTotal) return "finished";
  return "active";
}

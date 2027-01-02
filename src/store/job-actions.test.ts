import { beforeEach, describe, expect, it, vi } from "vitest";

import { pickFiles, pickFolders } from "@/lib/dialog";
import { openPath } from "@/lib/reveal";

import {
  addFilesViaDialog,
  addFoldersViaDialog,
  openDirectory,
  runOrReportError,
} from "./job-actions";
import { resetJobStore, useJobStore } from "./jobStore";

vi.mock("@/lib/dialog", () => ({ pickFiles: vi.fn(), pickFolders: vi.fn() }));
vi.mock("@/lib/reveal", () => ({ openPath: vi.fn() }));

const addItems = vi.fn<(paths: string[]) => Promise<void>>();

beforeEach(() => {
  vi.resetAllMocks();
  resetJobStore();
  useJobStore.setState({ addItems });
});

describe.each([
  {
    name: "files",
    pick: pickFiles,
    add: addFilesViaDialog,
    paths: ["/a.rar", "/b.zip"],
  },
  {
    name: "folders",
    pick: pickFolders,
    add: addFoldersViaDialog,
    paths: ["/a", "/b"],
  },
])("Adding $name via dialog", ({ pick, add, paths }) => {
  it("leaves the queue alone on cancellation", async () => {
    vi.mocked(pick).mockResolvedValue([]);
    await add();
    expect(addItems).not.toHaveBeenCalled();
    expect(useJobStore.getState().error).toBeNull();
  });

  it("queues both paths in one call", async () => {
    vi.mocked(pick).mockResolvedValue(paths);
    await add();
    expect(addItems).toHaveBeenCalledExactlyOnceWith(paths);
  });

  it("reports a picker failure without rejecting", async () => {
    vi.mocked(pick).mockRejectedValue(new Error("Dialog failed"));
    await expect(add()).resolves.toBeUndefined();
    expect(useJobStore.getState().error).toBe("Dialog failed");
    expect(addItems).not.toHaveBeenCalled();
  });

  it("reports a failure while queuing the selection", async () => {
    vi.mocked(pick).mockResolvedValue(paths);
    addItems.mockRejectedValue("Queue failed");
    await add();
    expect(useJobStore.getState().error).toBe("Queue failed");
  });
});

describe("openDirectory", () => {
  it("ignores a null directory", async () => {
    await openDirectory(null);
    expect(openPath).not.toHaveBeenCalled();
  });

  it("reports failures opening the requested directory", async () => {
    vi.mocked(openPath).mockRejectedValue("Open failed");
    await openDirectory("/out");
    expect(openPath).toHaveBeenCalledExactlyOnceWith("/out");
    expect(useJobStore.getState().error).toBe("Open failed");
  });
});

it("runOrReportError also handles synchronous throws", async () => {
  await runOrReportError(() => {
    throw new Error("Action failed");
  });
  expect(useJobStore.getState().error).toBe("Action failed");
});

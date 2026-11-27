import type { PaseoApi } from "@getpaseo/client";
import { describe, expect, it, vi } from "vitest";
import { createPluginReferenceApi } from "./reference-api.js";
import { createEntityRefs } from "./refs.js";

function fakeHost() {
  const projects = {
    list: vi.fn(),
    subscribe: vi.fn(),
    rename: vi.fn(async (_projectId: string, name: string | null) => ({ customName: name })),
    remove: vi.fn(async () => ({ removedWorkspaceIds: ["workspace_a"] })),
  };
  const ref = vi.fn();
  const api = {
    projects,
    workspaces: { ref },
    agents: { ref },
    terminals: { ref },
  } as unknown as PaseoApi;
  return { api, projects };
}

describe("plugin project handles", () => {
  it("rename and remove the project on the host that owns the ref", async () => {
    const selected = fakeHost();
    const other = fakeHost();
    const paseo = createPluginReferenceApi({
      paseo: selected.api,
      resolveHost: (hostId) => (hostId === "other" ? other.api : selected.api),
      readProject: () => null,
      navigation: {
        openWorkspace: vi.fn(),
        openAgent: vi.fn(),
        openTerminal: vi.fn(),
        openProject: vi.fn(),
      },
    });
    const project = paseo.projects.ref(createEntityRefs().project("other", "project_sdk"));

    await expect(project.rename("Billing")).resolves.toEqual({ customName: "Billing" });
    await expect(project.rename(null)).resolves.toEqual({ customName: null });
    await expect(project.remove()).resolves.toEqual({ removedWorkspaceIds: ["workspace_a"] });

    expect(other.projects.rename.mock.calls).toEqual([
      ["project_sdk", "Billing"],
      ["project_sdk", null],
    ]);
    expect(other.projects.remove).toHaveBeenCalledWith("project_sdk");
    expect(selected.projects.rename).not.toHaveBeenCalled();
    expect(selected.projects.remove).not.toHaveBeenCalled();
  });
});

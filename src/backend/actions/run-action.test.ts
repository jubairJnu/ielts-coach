import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { runAction } from "./run-action";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const schema = z.object({ tasks: z.array(z.object({ title: z.string().min(1, "Required") })) });
const revalidate = ["/planner"];

beforeEach(() => vi.clearAllMocks());

describe("runAction", () => {
  it("returns the service data and revalidates", async () => {
    const input = { tasks: [{ title: "Read" }] };
    const result = await runAction({ schema, input, service: async (d) => d.tasks.length, revalidate });

    expect(result).toEqual({ ok: true, data: 1 });
    expect(revalidatePath).toHaveBeenCalledWith("/planner");
  });

  it("keys validation errors by field path and skips the service", async () => {
    const service = vi.fn();
    const result = await runAction({ schema, input: { tasks: [{ title: "" }] }, service, revalidate });

    expect(result).toEqual({ ok: false, errors: { "tasks.0.title": ["Required"] } });
    expect(service).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("hides service errors behind a general message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const service = async () => {
      throw new Error("connection string leaked here");
    };
    const result = await runAction({ schema, input: { tasks: [] }, service, revalidate });

    expect(result).toEqual({
      ok: false,
      errors: { root: ["Something went wrong. Please try again."] },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

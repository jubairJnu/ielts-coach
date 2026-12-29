import "server-only";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import type { ActionErrors, ActionResult } from "@/shared/types/action.types";

type RunActionOptions<S extends z.ZodType, T> = {
  schema: S;
  input: unknown;
  service: (data: z.output<S>) => Promise<T>;
  revalidate: string[];
};

/** The steps every action follows: validate, call the service, revalidate. */
export async function runAction<S extends z.ZodType, T>({
  schema,
  input,
  service,
  revalidate,
}: RunActionOptions<S, T>): Promise<ActionResult<T>> {
  try {
    const parsed = await schema.safeParseAsync(input);
    if (!parsed.success) return { ok: false, errors: toErrors(parsed.error) };

    const data = await service(parsed.data);
    for (const path of revalidate) revalidatePath(path);
    return { ok: true, data };
  } catch (error) {
    unstable_rethrow(error); // redirect() and notFound() must pass through
    console.error(error);
    return { ok: false, errors: { root: ["Something went wrong. Please try again."] } };
  }
}

function toErrors(error: z.ZodError): ActionErrors {
  const errors: ActionErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "root";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

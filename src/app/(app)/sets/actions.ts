"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { sets } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { ownedSet } from "@/lib/sets";

export type SetFormState = { error?: string; saved?: boolean };

function readFields(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!title) return { error: "Title is required." } as const;
  if (title.length > 200) return { error: "Title must be 200 characters or fewer." } as const;
  return { title, description } as const;
}

export async function createSet(_prev: SetFormState, formData: FormData): Promise<SetFormState> {
  const user = await requireUser();
  const fields = readFields(formData);
  if ("error" in fields) return { error: fields.error };

  const [created] = await db
    .insert(sets)
    .values({ ...fields, userId: user.id, createdBy: user.id, updatedBy: user.id })
    .returning({ uuid: sets.uuid });

  revalidatePath("/sets");
  redirect(`/sets/${created.uuid}`);
}

export async function updateSet(
  uuid: string,
  _prev: SetFormState,
  formData: FormData,
): Promise<SetFormState> {
  const user = await requireUser();
  const fields = readFields(formData);
  if ("error" in fields) return { error: fields.error };

  const updated = await db
    .update(sets)
    .set({ ...fields, updatedAt: new Date(), updatedBy: user.id })
    .where(ownedSet(user, uuid))
    .returning({ id: sets.id });
  if (updated.length === 0) return { error: "This set no longer exists." };

  revalidatePath("/sets");
  revalidatePath(`/sets/${uuid}`);
  return { saved: true };
}

export async function deleteSet(uuid: string) {
  const user = await requireUser();
  await db.delete(sets).where(ownedSet(user, uuid));
  revalidatePath("/sets");
  redirect("/sets");
}

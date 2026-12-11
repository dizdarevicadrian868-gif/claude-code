"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser, supabaseAdmin } from "@/lib/supabase/server";
import { validateUsername } from "@/lib/game/username";

export type FormState = { error?: string; ok?: boolean };

export async function createProfile(_: FormState, form: FormData): Promise<FormState> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { error: "Please sign in again." };
  const username = String(form.get("username") ?? "").trim();
  const problem = validateUsername(username);
  if (problem) return { error: problem };

  const { error } = await db.from("profiles").insert({ id: user.id, username });
  if (error?.code === "23505") return { error: "That username is taken." };
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/profile");
  return { ok: true };
}

export async function updateSettings(_: FormState, form: FormData): Promise<FormState> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { error: "Please sign in again." };
  const username = String(form.get("username") ?? "").trim();
  const problem = validateUsername(username);
  if (problem) return { error: problem };

  const { error } = await db
    .from("profiles")
    .update({ username, is_public: form.get("is_public") === "on" })
    .eq("id", user.id);
  if (error?.code === "23505") return { error: "That username is taken." };
  if (error) return { error: "Could not save. Try again." };
  revalidatePath("/profile");
  return { ok: true };
}

export async function signOut() {
  const { db } = await getSessionUser();
  await db?.auth.signOut();
  redirect("/profile");
}

/** Permanently deletes the auth user; profile and all game data cascade. */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("confirm") !== "DELETE") return { error: 'Type DELETE to confirm.' };
  const { db, user } = await getSessionUser();
  if (!db || !user) return { error: "Please sign in again." };
  const { error } = await supabaseAdmin().auth.admin.deleteUser(user.id);
  if (error) return { error: "Could not delete the account. Try again later." };
  await db.auth.signOut();
  redirect("/?deleted=1");
}

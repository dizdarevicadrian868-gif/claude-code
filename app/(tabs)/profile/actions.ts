"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSessionUser, supabaseAdmin } from "@/lib/supabase/server";
import { validateUsername } from "@/lib/game/username";
import { SHOWCASE_SLOTS } from "@/config/game";
import { getSubscription } from "@/lib/premium/status";
import { stripe, stripeConfigured } from "@/lib/premium/stripe";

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
  // Stop billing first: an active Stripe subscription is cancelled immediately.
  const { sub } = await getSubscription(db, user.id);
  if (sub?.stripe_customer_id && stripeConfigured()) {
    try {
      const subs = await stripe().subscriptions.list({ customer: sub.stripe_customer_id, status: "all", limit: 10 });
      for (const s of subs.data) if (!["canceled", "incomplete_expired"].includes(s.status)) await stripe().subscriptions.cancel(s.id);
      await stripe().customers.del(sub.stripe_customer_id);
    } catch {
      return { error: "Could not cancel your Premium subscription. Try again, or cancel it from the Premium page first." };
    }
  }
  const { error } = await supabaseAdmin().auth.admin.deleteUser(user.id);
  if (error) return { error: "Could not delete the account. Try again later." };
  await db.auth.signOut();
  redirect("/?deleted=1");
}

/** Pins or unpins a perfume in the showcase. The database checks ownership and the slot limit. */
export async function toggleShowcase(perfumeId: number): Promise<FormState> {
  const { db, user } = await getSessionUser();
  if (!db || !user) return { error: "Please sign in again." };
  if (!Number.isSafeInteger(perfumeId)) return { error: "Invalid perfume." };
  const { data } = await db.from("profiles").select("showcase").eq("id", user.id).single<{ showcase: number[] }>();
  const current = (data?.showcase ?? []).map(Number);
  const next = current.includes(perfumeId) ? current.filter((x) => x !== perfumeId) : [...current, perfumeId];
  const { premium } = await getSubscription(db, user.id);
  const slots = premium ? SHOWCASE_SLOTS.premium : SHOWCASE_SLOTS.free;
  if (next.length > slots) return { error: `Your showcase holds ${slots} perfumes. Unpin one first.` };
  const { error } = await db.from("profiles").update({ showcase: next }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/profile");
  return { ok: true };
}

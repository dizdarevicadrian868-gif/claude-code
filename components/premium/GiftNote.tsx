"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

/**
 * A quiet "Premium gift" line on a perfume's page when the viewer got this perfume as their
 * Premium welcome gift. The page itself is cached for everyone, so this reads the viewer's
 * own collection row in the browser (row-level security allows only their own).
 */
export function GiftNote({ perfumeId }: { perfumeId: number | string }) {
  const [gift, setGift] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const db = supabaseBrowser();
        const { data: auth } = await db.auth.getSession();
        const uid = auth.session?.user.id;
        if (!uid) return;
        const { data } = await db
          .from("collection")
          .select("source")
          .eq("user_id", uid)
          .eq("perfume_id", perfumeId)
          .maybeSingle<{ source: string }>();
        if (live && data?.source === "premium_gift") setGift(true);
      } catch {
        // No note is fine.
      }
    })();
    return () => {
      live = false;
    };
  }, [perfumeId]);
  if (!gift) return null;
  return <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-smoke">Premium gift</p>;
}


import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!,
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!
);

Deno.serve(async () => {
  try {
    const now = new Date().toISOString();

    const { data: notes, error } = await supabase
      .from("notes")
      .select("*")
      .eq("store_id", "bc78401e-0e94-44e9-b5d0-a8dd1642834e")
      .eq("is_completed", false)
      .lte("reminder_at", now)
      .is("reminder_sent_at", null);

    if (error) throw error;

    const { data: subscriptions, error: subError } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("store_id", "bc78401e-0e94-44e9-b5d0-a8dd1642834e");

    if (subError) throw subError;

    let sent = 0;

    for (const note of notes || []) {
      let delivered = false;

      for (const item of subscriptions || []) {
        try {
          await webpush.sendNotification(
            item.subscription,
            JSON.stringify({
              title: "هۆشەنگ مارکێت 🔔",
              body: note.content,
              url: "/notes",
            })
          );
          delivered = true;
        } catch (err) {
          console.error("Push error:", err);
        }
      }

      if (delivered) {
        const { error: updateError } = await supabase
          .from("notes")
          .update({
            reminder_sent_at: new Date().toISOString(),
          })
          .eq("id", note.id);

        if (!updateError) sent++;
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: String(error) }),
      { status: 500 }
    );
  }
});

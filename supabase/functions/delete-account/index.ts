import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user }, error: userError } =
      await userClient.auth.getUser();
    if (userError || !user) return json({ error: "unauthorized" }, 401);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const uid = user.id;
    const steps: [string, string][] = [
      ["boss_records", "user_id"],
      ["score_records", "user_id"],
      ["player_data", "user_id"],
      ["profiles", "id"],
    ];
    const deleted: string[] = [];
    for (const [table, column] of steps) {
      const { error } = await admin.from(table)
        .delete().eq(column, uid);
      if (error) {
        return json({
          error: `${table}: ${error.message}`,
          deleted,
        }, 500);
      }
      deleted.push(table);
    }
    const { error: deleteError } =
      await admin.auth.admin.deleteUser(uid);
    if (deleteError) {
      return json({ error: `auth: ${deleteError.message}`, deleted }, 500);
    }
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

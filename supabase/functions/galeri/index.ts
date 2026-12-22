import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey, authorization" };
const send = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const messages: Record<number, string> = { 400: "Permintaan tidak valid.", 401: "Kode atau PIN salah.", 409: "Pilihan terkunci atau melebihi batas.", 429: "Terlalu banyak percobaan. Coba lagi 15 menit." };
const fail = (s: number) => send({ error: messages[s] ?? "Terjadi kesalahan." }, s);
const must = <T>({ data, error }: { data: T; error: unknown }) => { if (error) throw error; return data as any; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { action, code, pin, photoIds } = await req.json();
    if (!["buka", "simpan", "kunci"].includes(action) || !code || !pin) return fail(400);
    const auth = must(await db.rpc("cek_pin", { kode: code, pin }));
    if (auth.status !== 200) return fail(auth.status);
    if (action !== "buka") {
      const status = must(await db.rpc("simpan_pilihan", { gid: auth.id, ids: photoIds ?? [], kunci: action === "kunci" }));
      if (status !== 200) return fail(status);
    }
    const g = must(await db.from("galleries").select("locked_at, clients(name, photo_limit)").eq("id", auth.id).single());
    const photos = must(await db.from("photos").select("*").eq("gallery_id", auth.id));
    const picks = must(await db.from("selections").select("photo_id").eq("gallery_id", auth.id));
    const paths = photos.flatMap((p: any) => [p.path, p.thumb_path]);
    const signed = paths.length ? must(await db.storage.from("foto").createSignedUrls(paths, 3600)) : [];
    return send({
      name: g.clients.name, limit: g.clients.photo_limit, locked: !!g.locked_at, selected: picks.map((p: any) => p.photo_id),
      photos: photos.map((p: any, i: number) => ({ id: p.id, name: p.original_name, url: signed[i * 2].signedUrl, thumb: signed[i * 2 + 1].signedUrl })),
    });
  } catch (e) { console.error(e); return fail(500); }
});

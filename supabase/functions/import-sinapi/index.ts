import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Map SINAPI unit to our enum
function mapUnit(unit: string): string {
  const unitLower = (unit || "").toLowerCase().trim();
  if (unitLower === "m²" || unitLower === "m2") return "m2";
  if (unitLower === "m" || unitLower === "ml") return "m";
  if (unitLower === "un" || unitLower === "unid" || unitLower === "unidade") return "un";
  if (unitLower === "kg") return "kg";
  if (unitLower === "l" || unitLower === "litro") return "l";
  if (unitLower === "h" || unitLower === "hora") return "h";
  if (unitLower === "dia" || unitLower === "d") return "dia";
  return "outro";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Backend not configured" }, 500);
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Accept JSON array of cost items
    const body = await req.json();
    const items = body.items;

    if (!Array.isArray(items) || items.length === 0) {
      return jsonResponse({ error: "items array is required" }, 400);
    }

    const insertedItems: any[] = [];

    for (const row of items) {
      const code = String(row.code || "").trim();
      const description = String(row.description || "").trim().substring(0, 500);
      const unit = mapUnit(String(row.unit || ""));
      const price = parseFloat(row.price) || 0;

      if (!code || !description || price <= 0) {
        continue;
      }

      insertedItems.push({
        code: code.toUpperCase(),
        description,
        unit,
        unit_price_brl: price,
        source: "SINAPI",
        state_uf: "BR",
      });
    }

    if (insertedItems.length === 0) {
      return jsonResponse({ error: "No valid cost items in payload" }, 400);
    }

    // Clear existing SINAPI items
    await supabase.from("cost_items").delete().eq("source", "SINAPI");

    // Insert in batches
    const batchSize = 500;
    let insertedCount = 0;

    for (let i = 0; i < insertedItems.length; i += batchSize) {
      const batch = insertedItems.slice(i, i + batchSize);
      const { error } = await supabase.from("cost_items").upsert(batch, {
        onConflict: "code",
        ignoreDuplicates: true,
      });

      if (!error) {
        insertedCount += batch.length;
      } else {
        console.error("Insert error:", error);
      }
    }

    console.log(`Imported ${insertedCount} cost items from SINAPI`);

    return jsonResponse({
      ok: true,
      imported: insertedCount,
      totalReceived: items.length,
    });
  } catch (error) {
    console.error("import-sinapi error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: msg }, 500);
  }
});

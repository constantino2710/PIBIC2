import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type RiskLevel = "baixo" | "medio" | "alto";
type SeverityLevel = "leve" | "moderada" | "grave";
type PathologyCategory = "corrosao" | "fissura" | "umidade" | "vegetacao" | "bolor";

type ToolResult = {
  severity_overall: SeverityLevel;
  risk_overall: RiskLevel;
  summary: string;
  findings: Array<{
    category: PathologyCategory;
    subtype?: string | null;
    severity: SeverityLevel;
    risk: RiskLevel;
    confidence?: number | null;
    evidences?: string[] | null;
    probable_causes?: string[] | null;
    field_validations?: string[] | null;
    bbox?: { x: number; y: number; w: number; h: number } | null;
  }>;
  repair_plans: Array<{
    category_related: PathologyCategory;
    objective: string;
    steps?: string[] | null;
    materials?: string[] | null;
    equipment?: string[] | null;
    execution_risks?: string[] | null;
    when_to_call_pro?: string | null;
  }>;
  budget?: {
    currency?: string;
    assumptions?: string[] | null;
    items: Array<{
      description: string;
      unit: string;
      quantity_estimated: number;
      quantity_confidence?: number | null;
      unit_price_brl?: number | null;
      subtotal_brl?: number | null;
      cost_item_code?: string | null;
      notes?: string | null;
    }>;
  };
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function clampEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(val as T) ? (val as T) : fallback;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
      return jsonResponse({ error: "Backend not configured" }, 500);
    }
    if (!LOVABLE_API_KEY) {
      console.error("Missing LOVABLE_API_KEY");
      return jsonResponse({ error: "AI not configured" }, 500);
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    const { photoId } = await req.json().catch(() => ({}));
    if (!photoId || typeof photoId !== "string") {
      return jsonResponse({ error: "photoId is required" }, 400);
    }

    // Fetch photo record
    const { data: photo, error: photoError } = await supabase
      .from("photos")
      .select("id, storage_path, original_filename, width_px, height_px")
      .eq("id", photoId)
      .maybeSingle();

    if (photoError) throw photoError;
    if (!photo) return jsonResponse({ error: "Photo not found" }, 404);

    const imageUrl = `${SUPABASE_URL}/storage/v1/object/public/photos/${photo.storage_path}`;

    // Gemini via Lovable AI Gateway
    const systemPrompt = `Você é um perito em inspeção predial e patologias (Brasil). Analise UMA foto e retorne achados objetivos.

Regras:
- Use apenas os enums fornecidos.
- Se não houver evidência suficiente, retorne findings=[] e um summary explicando.
- bbox (se houver) deve estar em coordenadas relativas (0..1): x,y,w,h.`;

    const tools = [
      {
        type: "function",
        function: {
          name: "return_analysis",
          description: "Retorna análise estruturada da foto.",
          parameters: {
            type: "object",
            additionalProperties: false,
            required: ["severity_overall", "risk_overall", "summary", "findings", "repair_plans"],
            properties: {
              severity_overall: { type: "string", enum: ["leve", "moderada", "grave"] },
              risk_overall: { type: "string", enum: ["baixo", "medio", "alto"] },
              summary: { type: "string" },
              findings: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["category", "severity", "risk"],
                  properties: {
                    category: { type: "string", enum: ["corrosao", "fissura", "umidade", "vegetacao", "bolor"] },
                    subtype: { type: ["string", "null"] },
                    severity: { type: "string", enum: ["leve", "moderada", "grave"] },
                    risk: { type: "string", enum: ["baixo", "medio", "alto"] },
                    confidence: { type: ["number", "null"] },
                    evidences: { type: ["array", "null"], items: { type: "string" } },
                    probable_causes: { type: ["array", "null"], items: { type: "string" } },
                    field_validations: { type: ["array", "null"], items: { type: "string" } },
                    bbox: {
                      type: ["object", "null"],
                      additionalProperties: false,
                      required: ["x", "y", "w", "h"],
                      properties: {
                        x: { type: "number" },
                        y: { type: "number" },
                        w: { type: "number" },
                        h: { type: "number" },
                      },
                    },
                  },
                },
              },
              repair_plans: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["category_related", "objective"],
                  properties: {
                    category_related: { type: "string", enum: ["corrosao", "fissura", "umidade", "vegetacao", "bolor"] },
                    objective: { type: "string" },
                    steps: { type: ["array", "null"], items: { type: "string" } },
                    materials: { type: ["array", "null"], items: { type: "string" } },
                    equipment: { type: ["array", "null"], items: { type: "string" } },
                    execution_risks: { type: ["array", "null"], items: { type: "string" } },
                    when_to_call_pro: { type: ["string", "null"] },
                  },
                },
              },
              budget: {
                type: ["object", "null"],
                additionalProperties: false,
                required: ["items"],
                properties: {
                  currency: { type: "string", default: "BRL" },
                  assumptions: { type: ["array", "null"], items: { type: "string" } },
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      additionalProperties: false,
                      required: ["description", "unit", "quantity_estimated"],
                      properties: {
                        description: { type: "string" },
                        unit: { type: "string" },
                        quantity_estimated: { type: "number" },
                        quantity_confidence: { type: ["number", "null"] },
                        unit_price_brl: { type: ["number", "null"] },
                        subtotal_brl: { type: ["number", "null"] },
                        cost_item_code: { type: ["string", "null"] },
                        notes: { type: ["string", "null"] },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ];

    const gatewayBody = {
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analise esta foto (arquivo: ${photo.original_filename}). Forneça severidade/risco, achados, plano de reparo e orçamento estimado (se possível).`,
            },
            { type: "image_url", image_url: { url: imageUrl } },
          ],
        },
      ],
      tools,
      tool_choice: { type: "function", function: { name: "return_analysis" } },
    };

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(gatewayBody),
    });

    if (!aiResp.ok) {
      const t = await aiResp.text().catch(() => "");
      console.error("AI gateway error:", aiResp.status, t);
      if (aiResp.status === 429) return jsonResponse({ error: "Limite de requisições excedido. Tente novamente em instantes." }, 429);
      if (aiResp.status === 402) return jsonResponse({ error: "Créditos de IA esgotados. Adicione créditos no workspace." }, 402);
      return jsonResponse({ error: "AI gateway error" }, 500);
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson?.choices?.[0]?.message?.tool_calls?.[0];
    const argsStr = toolCall?.function?.arguments;

    if (!argsStr || typeof argsStr !== "string") {
      console.error("Missing tool arguments:", aiJson);
      return jsonResponse({ error: "AI returned no structured output" }, 500);
    }

    let parsed: ToolResult;
    try {
      parsed = JSON.parse(argsStr);
    } catch (e) {
      console.error("Failed to parse tool args:", argsStr);
      throw e;
    }

    // Defensive enum clamp (extra safety)
    parsed.severity_overall = clampEnum(parsed.severity_overall, ["leve", "moderada", "grave"] as const, "leve");
    parsed.risk_overall = clampEnum(parsed.risk_overall, ["baixo", "medio", "alto"] as const, "baixo");

    // Delete previous analysis for this photo (idempotent)
    const { data: existing } = await supabase
      .from("analyses")
      .select("id")
      .eq("photo_id", photoId)
      .maybeSingle();

    if (existing?.id) {
      const analysisId = existing.id;
      await supabase.from("budget_items").delete().in(
        "budget_id",
        (await supabase.from("budgets").select("id").eq("analysis_id", analysisId)).data?.map((b: any) => b.id) ?? [],
      );
      await supabase.from("budgets").delete().eq("analysis_id", analysisId);
      await supabase.from("repair_plans").delete().eq("analysis_id", analysisId);
      await supabase.from("findings").delete().eq("analysis_id", analysisId);
      await supabase.from("analyses").delete().eq("id", analysisId);
    }

    // Insert analysis
    const { data: analysisIns, error: analysisInsErr } = await supabase
      .from("analyses")
      .insert({
        photo_id: photoId,
        model: "google/gemini-2.5-flash",
        prompt_version: "v1",
        summary: parsed.summary,
        risk_overall: parsed.risk_overall,
        severity_overall: parsed.severity_overall,
        raw_json: parsed as unknown as Record<string, unknown>,
      })
      .select("*")
      .single();

    if (analysisInsErr) throw analysisInsErr;

    // Insert findings
    const findingsRows = (parsed.findings || []).map((f) => ({
      analysis_id: analysisIns.id,
      category: f.category,
      subtype: f.subtype ?? null,
      severity: f.severity,
      risk: f.risk,
      confidence: f.confidence ?? null,
      evidences: f.evidences ?? null,
      probable_causes: f.probable_causes ?? null,
      field_validations: f.field_validations ?? null,
      bbox: f.bbox ?? null,
    }));

    if (findingsRows.length) {
      const { error } = await supabase.from("findings").insert(findingsRows);
      if (error) throw error;
    }

    // Insert repair plans
    const plansRows = (parsed.repair_plans || []).map((p) => ({
      analysis_id: analysisIns.id,
      category_related: p.category_related,
      objective: p.objective,
      steps: p.steps ?? null,
      materials: p.materials ?? null,
      equipment: p.equipment ?? null,
      execution_risks: p.execution_risks ?? null,
      when_to_call_pro: p.when_to_call_pro ?? null,
    }));

    if (plansRows.length) {
      const { error } = await supabase.from("repair_plans").insert(plansRows);
      if (error) throw error;
    }

    // Budget + items (optional)
    if (parsed.budget && parsed.budget.items?.length) {
      const currency = parsed.budget.currency || "BRL";
      const { data: budgetIns, error: budgetErr } = await supabase
        .from("budgets")
        .insert({
          analysis_id: analysisIns.id,
          currency,
          assumptions: parsed.budget.assumptions ?? null,
        })
        .select("*")
        .single();
      if (budgetErr) throw budgetErr;

      const itemsRows = parsed.budget.items.map((it) => ({
        budget_id: budgetIns.id,
        description: it.description,
        unit: it.unit,
        quantity_estimated: it.quantity_estimated,
        quantity_confidence: it.quantity_confidence ?? null,
        unit_price_brl: it.unit_price_brl ?? null,
        subtotal_brl: it.subtotal_brl ?? null,
        cost_item_code: it.cost_item_code ?? null,
        notes: it.notes ?? null,
      }));

      const { error: itemsErr } = await supabase.from("budget_items").insert(itemsRows);
      if (itemsErr) throw itemsErr;

      // Update total
      const total = itemsRows.reduce((sum, it) => sum + (it.subtotal_brl ?? (it.unit_price_brl ?? 0) * (it.quantity_estimated ?? 0)), 0);
      await supabase.from("budgets").update({ total }).eq("id", budgetIns.id);
    }

    console.log("Analysis completed", { photoId, analysisId: analysisIns.id });
    return jsonResponse({ ok: true, analysisId: analysisIns.id });
  } catch (error) {
    console.error("analyze-photo error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: msg }, 500);
  }
});

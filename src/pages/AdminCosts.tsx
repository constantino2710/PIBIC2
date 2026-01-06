import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, Loader2, ArrowLeft, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface CostItem {
  code: string;
  description: string;
  unit: string;
  price: number;
}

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

export default function AdminCosts() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsedItems, setParsedItems] = useState<CostItem[]>([]);
  const [importResult, setImportResult] = useState<{ success: boolean; count: number } | null>(null);

  if (!isAdmin) {
    navigate("/dashboard");
    return null;
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setImportResult(null);

    try {
      setLoading(true);
      const arrayBuffer = await selectedFile.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });

      const items: CostItem[] = [];

      for (const sheetName of workbook.SheetNames) {
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { defval: "" }) as Record<string, any>[];

        for (const row of data) {
          // Try multiple column name variations for SINAPI format
          const code = row.CODIGO || row.Codigo || row.codigo || row.COD || row.Cod ||
            row["CÓDIGO"] || row["Código"] || row.CODIGO_COMPOSICAO ||
            row.codigo_composicao || row["COMP."] || row["Item"] || 
            row["Código da Composição"] || row["CODIGO DA COMPOSICAO"] || "";

          const description = row.DESCRICAO || row.Descricao || row.descricao ||
            row["DESCRIÇÃO"] || row["Descrição"] || row.DESC ||
            row.DESCRICAO_COMPOSICAO || row.descricao_composicao ||
            row["Descrição do Serviço"] || row["DESCRIÇÃO DO SERVIÇO"] ||
            row["Descrição da Composição"] || row["DESCRICAO DA COMPOSICAO"] || "";

          const unit = row.UNIDADE || row.Unidade || row.unidade || row.UN || row.Un ||
            row["UN."] || row.UND || row["Unidade de Medida"] || "";

          // Try multiple price column names
          let price = row.PRECO || row.Preco || row.preco || row.VALOR || row.Valor ||
            row["PREÇO"] || row["Preço"] || row["CUSTO TOTAL"] || row["Custo Total"] ||
            row["PRECO TOTAL"] || row["Preço Total"] || row["PRECO UNITARIO"] ||
            row["Preço Unitário"] || row["CUSTO UNITARIO"] || row["Custo Unitário"] ||
            row["Preço (R$)"] || row["PREÇO (R$)"] || row["Custo"] || row["CUSTO"] ||
            row["Valor Total"] || row["VALOR TOTAL"] || 0;

          // Clean price value
          if (typeof price === "string") {
            price = parseFloat(price.replace(/[^\d,.-]/g, "").replace(",", ".")) || 0;
          }

          const cleanCode = String(code).trim();
          const cleanDesc = String(description).trim();

          if (!cleanCode || !cleanDesc || cleanCode === "" || cleanDesc === "" || !price || price <= 0) {
            continue;
          }

          items.push({
            code: cleanCode.toUpperCase(),
            description: cleanDesc.substring(0, 500),
            unit: mapUnit(String(unit)),
            price: Number(price),
          });
        }
      }

      setParsedItems(items);
      toast.success(`Planilha carregada: ${items.length} itens encontrados`);
    } catch (error) {
      console.error("Error parsing XLSX:", error);
      toast.error("Erro ao processar planilha. Verifique o formato.");
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (parsedItems.length === 0) {
      toast.error("Nenhum item para importar");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("import-sinapi", {
        body: { items: parsedItems },
      });

      if (error) throw error;

      setImportResult({ success: true, count: data.imported });
      toast.success(`${data.imported} itens importados com sucesso!`);
    } catch (error) {
      console.error("Import error:", error);
      toast.error("Erro ao importar dados");
      setImportResult({ success: false, count: 0 });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Gerenciar Custos SINAPI</h1>
            <p className="text-muted-foreground">
              Importe dados de custos da tabela SINAPI para cálculo de orçamentos
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5" />
              Importar Planilha SINAPI
            </CardTitle>
            <CardDescription>
              Selecione um arquivo Excel (.xlsx) com os dados de custos SINAPI.
              O arquivo deve conter colunas: CODIGO, DESCRICAO, UNIDADE, PRECO (ou variações).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="file">Arquivo Excel</Label>
              <Input
                id="file"
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                disabled={loading}
              />
            </div>

            {file && (
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <p className="text-sm">
                  <span className="font-medium">Arquivo:</span> {file.name}
                </p>
                <p className="text-sm">
                  <span className="font-medium">Itens encontrados:</span> {parsedItems.length}
                </p>
                {parsedItems.length > 0 && (
                  <div className="text-xs text-muted-foreground mt-2">
                    <p className="font-medium mb-1">Amostra (primeiros 5 itens):</p>
                    <ul className="space-y-1">
                      {parsedItems.slice(0, 5).map((item, i) => (
                        <li key={i} className="truncate">
                          {item.code}: {item.description.substring(0, 50)}... ({item.unit}) - R$ {item.price.toFixed(2)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {importResult?.success && (
              <div className="p-4 bg-success/10 border border-success/30 rounded-lg flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-success" />
                <p className="text-sm text-success">
                  {importResult.count} itens importados com sucesso!
                </p>
              </div>
            )}

            <Button
              onClick={handleImport}
              disabled={loading || parsedItems.length === 0}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processando...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Importar {parsedItems.length} Itens
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

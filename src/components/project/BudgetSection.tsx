import { 
  DollarSign, 
  AlertTriangle,
  Loader2,
  Info,
  Calculator
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Budget } from "@/domain/entities/Budget";

interface BudgetSectionProps {
  budget: Budget | null;
  isLoading: boolean;
}

export function BudgetSection({ budget, isLoading }: BudgetSectionProps) {
  const formatCurrency = (value: number | null) => {
    if (value === null) return "A definir";
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!budget || budget.items.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <DollarSign className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Nenhum orçamento gerado</h3>
          <p className="text-muted-foreground">
            Não há estimativa de custos para esta análise
          </p>
        </CardContent>
      </Card>
    );
  }

  const definedTotal = budget.items.reduce((acc, item) => {
    return acc + (item.subtotalBrl || 0);
  }, 0);

  const hasUndefinedPrices = budget.items.some(item => item.unitPriceBrl === null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Orçamento Estimado</h3>
        </div>
        {budget.total !== null && (
          <Badge variant="outline" className="text-lg px-4 py-1">
            Total: {formatCurrency(budget.total)}
          </Badge>
        )}
      </div>

      {/* Assumptions */}
      {budget.assumptions && budget.assumptions.length > 0 && (
        <Card className="bg-muted/50">
          <CardContent className="pt-4 pb-3">
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Info className="h-4 w-4 text-info" />
              Premissas do Orçamento
            </h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              {budget.assumptions.map((assumption, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span>•</span>
                  {assumption}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Warning for undefined prices */}
      {hasUndefinedPrices && (
        <Card className="bg-warning/10 border-warning/30">
          <CardContent className="pt-4 pb-3">
            <div className="flex gap-2">
              <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
              <p className="text-sm text-muted-foreground">
                Alguns itens não possuem preço unitário cadastrado na tabela de custos. 
                Consulte um profissional para orçamento detalhado.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Items Table */}
      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">Descrição</TableHead>
                <TableHead className="text-center">Unidade</TableHead>
                <TableHead className="text-right">Qtd. Est.</TableHead>
                <TableHead className="text-right">Preço Unit.</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {budget.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{item.description}</p>
                      {item.notes && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {item.notes}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">{item.unit}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div>
                      <span>{item.quantityEstimated.toLocaleString("pt-BR")}</span>
                      {item.quantityConfidence && (
                        <span className="text-xs text-muted-foreground ml-1">
                          ({Math.round(item.quantityConfidence * 100)}%)
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {item.unitPriceBrl !== null ? (
                      formatCurrency(item.unitPriceBrl)
                    ) : (
                      <Badge variant="secondary" className="font-normal">
                        A definir
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {item.subtotalBrl !== null ? (
                      formatCurrency(item.subtotalBrl)
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Totals */}
          <div className="flex justify-end mt-4 pt-4 border-t">
            <div className="text-right">
              {hasUndefinedPrices && (
                <p className="text-sm text-muted-foreground mb-1">
                  Subtotal (itens precificados): {formatCurrency(definedTotal)}
                </p>
              )}
              <p className="text-lg font-semibold">
                Total Estimado: {formatCurrency(budget.total)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Professional Warning */}
      <Card className="bg-warning/10 border-warning/30">
        <CardContent className="pt-4 pb-3">
          <div className="flex gap-2">
            <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">
              <strong className="text-warning">Atenção:</strong> Este orçamento é apenas uma estimativa. 
              Contrate um <strong>profissional habilitado</strong> para fazer um orçamento detalhado 
              e executar os reparos. Não tente realizar sozinho.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card className="bg-muted/50 border-dashed">
        <CardContent className="pt-4 pb-3">
          <p className="text-xs text-muted-foreground">
            * Este orçamento é uma estimativa preliminar baseada em análise por IA. 
            Os valores reais podem variar conforme condições locais, mão de obra, 
            e especificações técnicas detalhadas. Consulte sempre um profissional 
            para orçamento definitivo.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

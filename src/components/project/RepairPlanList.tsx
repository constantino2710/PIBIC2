import { 
  Wrench, 
  AlertTriangle,
  Loader2,
  Package,
  HardHat,
  ListOrdered,
  Phone
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { RepairPlan } from "@/domain/entities/RepairPlan";

interface RepairPlanListProps {
  plans: RepairPlan[];
  isLoading: boolean;
}

const categoryLabels: Record<string, string> = {
  corrosao: "Corrosão",
  fissura: "Fissura/Trinca",
  umidade: "Umidade/Infiltração",
  vegetacao: "Vegetação Parasitária",
  bolor: "Bolor/Mofo",
};

const categoryColors: Record<string, string> = {
  corrosao: "bg-orange-500/10 text-orange-600 border-orange-500/30",
  fissura: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  umidade: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  vegetacao: "bg-green-500/10 text-green-600 border-green-500/30",
  bolor: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30",
};

export function RepairPlanList({ plans, isLoading }: RepairPlanListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <Wrench className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">Nenhum plano de reparo</h3>
          <p className="text-muted-foreground">
            Não há recomendações de reparo para esta análise
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Wrench className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Planos de Reparo ({plans.length})</h3>
      </div>

      <Accordion type="multiple" defaultValue={plans.map(p => p.id)} className="space-y-3">
        {plans.map((plan) => (
          <AccordionItem 
            key={plan.id} 
            value={plan.id}
            className="border rounded-lg px-4"
          >
            <AccordionTrigger className="hover:no-underline py-4">
              <div className="flex items-center gap-3 flex-1">
                <Badge 
                  variant="outline" 
                  className={categoryColors[plan.categoryRelated] || ""}
                >
                  {categoryLabels[plan.categoryRelated] || plan.categoryRelated}
                </Badge>
                <span className="text-sm font-medium text-left">
                  {plan.objective}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="space-y-4 pt-2">
                {/* Professional Warning */}
                <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
                  <div className="flex gap-2">
                    <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-warning">Atenção:</strong> As etapas abaixo são apenas orientativas. 
                      Recomendamos fortemente que você <strong>contrate um profissional habilitado</strong> (engenheiro 
                      ou técnico especializado) para executar os reparos. Não tente realizar sozinho.
                    </p>
                  </div>
                </div>

                {/* Steps */}
                {plan.steps && plan.steps.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <ListOrdered className="h-4 w-4 text-primary" />
                      Etapas de Execução (Orientativo)
                    </h4>
                    <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-2">
                      {plan.steps.map((step, i) => (
                        <li key={i} className="pl-2">{step}</li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  {/* Materials */}
                  {plan.materials && plan.materials.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                        <Package className="h-4 w-4 text-accent" />
                        Materiais
                      </h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {plan.materials.map((material, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-accent">•</span>
                            {material}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Equipment */}
                  {plan.equipment && plan.equipment.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                        <HardHat className="h-4 w-4 text-accent" />
                        Equipamentos
                      </h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {plan.equipment.map((equip, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-accent">•</span>
                            {equip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Execution Risks */}
                {plan.executionRisks && plan.executionRisks.length > 0 && (
                  <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      Riscos de Execução
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {plan.executionRisks.map((risk, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-destructive">•</span>
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* When to call pro */}
                {plan.whenToCallPro && (
                  <div className="bg-info/10 border border-info/30 rounded-lg p-3">
                    <h4 className="text-sm font-medium mb-1 flex items-center gap-2">
                      <Phone className="h-4 w-4 text-info" />
                      Quando Chamar um Profissional
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {plan.whenToCallPro}
                    </p>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

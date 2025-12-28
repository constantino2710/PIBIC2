import { useState, useRef, useEffect } from "react";
import { Badge } from "@/components/ui/badge";

interface Finding {
  id: string;
  category: string;
  subtype: string | null;
  confidence: number | null;
  severity: string;
  risk: string;
  bbox: { x: number; y: number; w: number; h: number } | null;
}

interface AnalyzedImageOverlayProps {
  imageUrl: string;
  findings: Finding[];
  imageWidth?: number;
  imageHeight?: number;
}

const categoryColors: Record<string, { border: string; bg: string; text: string }> = {
  corrosao: { border: "border-orange-500", bg: "bg-orange-500", text: "text-orange-500" },
  fissura: { border: "border-purple-500", bg: "bg-purple-500", text: "text-purple-500" },
  umidade: { border: "border-blue-500", bg: "bg-blue-500", text: "text-blue-500" },
  vegetacao: { border: "border-green-500", bg: "bg-green-500", text: "text-green-500" },
  bolor: { border: "border-yellow-500", bg: "bg-yellow-500", text: "text-yellow-500" },
};

const categoryLabels: Record<string, string> = {
  corrosao: "Corrosão",
  fissura: "Fissura",
  umidade: "Umidade",
  vegetacao: "Vegetação",
  bolor: "Bolor/Mofo",
};

export function AnalyzedImageOverlay({ 
  imageUrl, 
  findings,
  imageWidth,
  imageHeight 
}: AnalyzedImageOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [hoveredFinding, setHoveredFinding] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || !imageWidth || !imageHeight) return;

    const updateSize = () => {
      const containerWidth = containerRef.current?.clientWidth || 0;
      const aspectRatio = imageWidth / imageHeight;
      const displayHeight = containerWidth / aspectRatio;
      setDisplaySize({ width: containerWidth, height: displayHeight });
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [imageWidth, imageHeight]);

  const findingsWithBbox = findings.filter(f => f.bbox);
  const findingsWithoutBbox = findings.filter(f => !f.bbox);

  const scaleBbox = (bbox: { x: number; y: number; w: number; h: number }) => {
    if (!imageWidth || !imageHeight || !displaySize.width) return null;
    
    const scaleX = displaySize.width / imageWidth;
    const scaleY = displaySize.height / imageHeight;
    
    return {
      left: bbox.x * scaleX,
      top: bbox.y * scaleY,
      width: bbox.w * scaleX,
      height: bbox.h * scaleY,
    };
  };

  return (
    <div className="space-y-4">
      <div 
        ref={containerRef}
        className="relative w-full rounded-lg overflow-hidden bg-muted"
        style={{ minHeight: "300px" }}
      >
        <img 
          src={imageUrl} 
          alt="Imagem analisada"
          className="w-full h-auto"
          onLoad={(e) => {
            const img = e.target as HTMLImageElement;
            setDisplaySize({ width: img.clientWidth, height: img.clientHeight });
          }}
        />

        {/* Bounding boxes overlay */}
        {findingsWithBbox.map((finding) => {
          const scaled = scaleBbox(finding.bbox!);
          if (!scaled) return null;

          const colors = categoryColors[finding.category] || categoryColors.corrosao;
          const isHovered = hoveredFinding === finding.id;

          return (
            <div
              key={finding.id}
              className={`absolute border-2 ${colors.border} rounded transition-all cursor-pointer ${isHovered ? "border-4 shadow-lg" : ""}`}
              style={{
                left: scaled.left,
                top: scaled.top,
                width: scaled.width,
                height: scaled.height,
              }}
              onMouseEnter={() => setHoveredFinding(finding.id)}
              onMouseLeave={() => setHoveredFinding(null)}
            >
              {/* Label */}
              <div 
                className={`absolute -top-6 left-0 ${colors.bg} text-white px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap`}
              >
                {categoryLabels[finding.category] || finding.category}
                {finding.confidence && ` (${Math.round(finding.confidence * 100)}%)`}
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(categoryColors).map(([category, colors]) => {
          const count = findings.filter(f => f.category === category).length;
          if (count === 0) return null;
          
          return (
            <Badge 
              key={category} 
              variant="outline" 
              className={`${colors.text} border-current`}
            >
              <span className={`w-2 h-2 rounded-full ${colors.bg} mr-1.5`} />
              {categoryLabels[category]}: {count}
            </Badge>
          );
        })}
      </div>

      {/* Findings without bbox */}
      {findingsWithoutBbox.length > 0 && (
        <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
          <p className="font-medium mb-1">Achados sem localização específica:</p>
          <ul className="list-disc list-inside space-y-1">
            {findingsWithoutBbox.map((finding) => (
              <li key={finding.id}>
                {categoryLabels[finding.category] || finding.category}
                {finding.subtype && ` - ${finding.subtype}`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

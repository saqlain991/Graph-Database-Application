"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { GraphData, GraphNode } from "@/lib/types";
import { NODE_META } from "./graph-style";

// react-force-graph touches window/canvas, so it must load client-side only.
const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

interface Props {
  data: GraphData;
  highlightIds?: Set<string>;
  onNodeClick?: (node: GraphNode) => void;
  selectedId?: string | null;
}

export default function GraphView({ data, highlightIds, onNodeClick, selectedId }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // react-force-graph mutates nodes/links in place; give it a fresh copy per data set.
  const graph = useMemo(
    () => ({
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.links.map((l) => ({ ...l })),
    }),
    [data]
  );

  const dimming = !!highlightIds && highlightIds.size > 0;

  return (
    <div ref={wrapRef} className="h-full w-full">
      <ForceGraph2D
        width={size.w}
        height={size.h}
        graphData={graph}
        backgroundColor="transparent"
        cooldownTicks={120}
        d3VelocityDecay={0.28}
        linkColor={(l: any) => {
          if (!dimming) return "rgba(139,148,163,0.28)";
          const on = highlightIds!.has(idOf(l.source)) && highlightIds!.has(idOf(l.target));
          return on ? "rgba(224,108,94,0.85)" : "rgba(139,148,163,0.06)";
        }}
        linkWidth={(l: any) =>
          dimming && highlightIds!.has(idOf(l.source)) && highlightIds!.has(idOf(l.target)) ? 2 : 1
        }
        onNodeClick={(n: any) => onNodeClick?.(n as GraphNode)}
        nodeCanvasObject={(node: any, ctx, scale) => {
          const meta = NODE_META[node.type as keyof typeof NODE_META];
          const on = !dimming || highlightIds!.has(node.id);
          const isSelected = selectedId === node.id;
          const r = meta.radius;

          ctx.globalAlpha = on ? 1 : 0.12;
          ctx.beginPath();
          ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
          ctx.fillStyle = meta.color;
          ctx.fill();
          if (isSelected) {
            ctx.lineWidth = 2 / scale;
            ctx.strokeStyle = "#E6E9EF";
            ctx.stroke();
          }

          // Label larger entities when zoomed in enough, or always if highlighted.
          if ((on && scale > 1.3 && r >= 5.5) || (on && dimming)) {
            const label = String(node.label ?? "");
            ctx.globalAlpha = on ? 0.9 : 0.1;
            ctx.font = `${11 / scale}px ui-sans-serif, system-ui`;
            ctx.fillStyle = "#C7CDD8";
            ctx.textAlign = "center";
            ctx.fillText(label, node.x, node.y + r + 9 / scale);
          }
          ctx.globalAlpha = 1;
        }}
        nodePointerAreaPaint={(node: any, color, ctx) => {
          const meta = NODE_META[node.type as keyof typeof NODE_META];
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x, node.y, meta.radius + 3, 0, 2 * Math.PI);
          ctx.fill();
        }}
      />
    </div>
  );
}

function idOf(ref: any): string {
  return typeof ref === "object" && ref !== null ? String(ref.id) : String(ref);
}

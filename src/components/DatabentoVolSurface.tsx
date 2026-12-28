import { useEffect, useMemo, useRef, useState } from "react";
import { interpolateSurface } from "@/lib/ticker-peek-pro/volSurfaceInterpolation";

export type VolSurfacePoint = {
  strike: number;
  forward: number;
  expiration: string;
  iv: number;
  right: "C" | "P";
};

type PlotlyApi = {
  newPlot: (element: HTMLDivElement, data: unknown[], layout: unknown, config: unknown) => void;
  purge: (element: HTMLDivElement) => void;
};

function moneyness(point: VolSurfacePoint) {
  if (!(point.forward > 0)) return null;
  return Math.round((((point.strike / point.forward) - 1) * 100) * 2) / 2;
}

function usePlotly() {
  const [ready, setReady] = useState(typeof window !== "undefined" && Boolean((window as Window & { Plotly?: unknown }).Plotly));
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if ((window as Window & { Plotly?: unknown }).Plotly) {
      setReady(true);
      return;
    }
    const existing = document.querySelector("script[data-databento-plotly]");
    if (existing) {
      const onLoad = () => setReady(true);
      const onError = () => setFailed(true);
      existing.addEventListener("load", onLoad);
      existing.addEventListener("error", onError);
      return () => {
        existing.removeEventListener("load", onLoad);
        existing.removeEventListener("error", onError);
      };
    }
    const script = document.createElement("script");
    script.src = "https://cdn.plot.ly/plotly-gl3d-2.35.2.min.js";
    script.async = true;
    script.dataset.databentoPlotly = "true";
    script.onload = () => setReady(true);
    script.onerror = () => setFailed(true);
    document.head.appendChild(script);
  }, []);
  return { ready, failed };
}

function daysTo(expiration: string, valuationDate: string) {
  const end = Date.parse(`${expiration}T00:00:00`);
  const start = Date.parse(`${valuationDate}T00:00:00`);
  if (!Number.isFinite(end) || !Number.isFinite(start)) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
}

const SCENE = {
  xaxis: { title: { text: "Moneyness %" } },
  yaxis: { title: { text: "Days to expiration" } },
  zaxis: { title: { text: "IV (%)" } },
  camera: { eye: { x: 1.7, y: -1.7, z: 1.15 } },
};

export function DatabentoVolSurface({
  points,
  valuationDate,
  title,
}: {
  points: VolSurfacePoint[];
  valuationDate: string;
  title: string;
}) {
  const plotRef = useRef<HTMLDivElement>(null);
  const plotly = usePlotly();

  const model = useMemo(() => {
    const usable = points.flatMap((point) => {
      const x = moneyness(point);
      return point.iv > 0 && x != null ? [{ ...point, x, dte: daysTo(point.expiration, valuationDate) }] : [];
    });
    const strikes = [...new Set(usable.map((point) => point.x))].sort((a, b) => a - b);
    const expirations = [...new Set(usable.map((point) => point.expiration))].sort();
    const dtes = expirations.map((expiration) => daysTo(expiration, valuationDate));

    if (strikes.length >= 2 && expirations.length >= 2) {
      let z: (number | null)[][] = expirations.map((expiration) =>
        strikes.map((strike) => {
          const matches = usable.filter((point) => point.expiration === expiration && point.x === strike);
          if (!matches.length) return null;
          return matches.reduce((sum, point) => sum + point.iv, 0) / matches.length;
        }),
      );
      z = interpolateSurface(z, strikes, dtes);
      return { kind: "surface" as const, strikes, dtes, z, maturities: expirations.length };
    }

    const traces = expirations.flatMap((expiration) => {
      const rows = usable
        .filter((point) => point.expiration === expiration)
        .sort((a, b) => a.x - b.x || a.strike - b.strike);
      if (rows.length < 2) return [];
      return [{
        expiration,
        x: rows.map((row) => row.x),
        y: rows.map((row) => row.dte),
        z: rows.map((row) => row.iv),
      }];
    });
    if (!traces.length) return null;
    return { kind: "curve" as const, traces, maturities: traces.length };
  }, [points, valuationDate]);

  useEffect(() => {
    if (!plotly.ready || !model || !plotRef.current) return;
    const Plotly = (window as Window & { Plotly?: PlotlyApi }).Plotly;
    if (!Plotly) return;
    const data = model.kind === "surface"
      ? [{
          type: "surface",
          x: model.strikes,
          y: model.dtes,
          z: model.z,
          colorscale: [
            [0, "rgb(46, 16, 101)"],
            [0.35, "rgb(109, 40, 217)"],
            [0.7, "rgb(167, 139, 250)"],
            [1, "rgb(237, 233, 254)"],
          ],
          colorbar: { title: { text: "IV (%)" } },
          hovertemplate: "Moneyness: %{x:.1f}%<br>DTE: %{y}<br>IV: %{z:.2f}%<extra></extra>",
        }]
      : model.traces.map((trace, index) => ({
          type: "scatter3d",
          mode: "lines+markers",
          name: trace.expiration,
          x: trace.x,
          y: trace.y,
          z: trace.z,
          line: { width: 5, color: index % 2 === 0 ? "#7c3aed" : "#0f766e" },
          marker: { size: 3, color: index % 2 === 0 ? "#7c3aed" : "#0f766e" },
          hovertemplate: `${trace.expiration}<br>Moneyness: %{x:.1f}%<br>DTE: %{y}<br>IV: %{z:.2f}%<extra></extra>`,
        }));
    Plotly.newPlot(
      plotRef.current,
      data,
      {
        autosize: true,
        margin: { l: 0, r: 0, t: 24, b: 0 },
        title: { text: title, font: { size: 14 } },
        scene: SCENE,
        showlegend: model.kind === "curve" && model.traces.length > 1,
      },
      { displayModeBar: true, displaylogo: false, responsive: true },
    );
    return () => {
      if (plotRef.current) Plotly.purge(plotRef.current);
    };
  }, [plotly.ready, model, title]);

  if (plotly.failed) {
    return <p className="text-sm text-muted-foreground">The 3D chart library could not be loaded.</p>;
  }
  if (!model) {
    return <p className="text-sm text-muted-foreground">The 3D curve needs at least two solved implied volatilities.</p>;
  }

  return (
    <div className="space-y-2">
      {model.kind === "curve" && (
        <p className="text-sm text-muted-foreground">
          {model.maturities === 1
            ? "One option maturity is loaded, so the 3D view draws that smile as a curve. More maturities turn it into a surface."
            : "Each loaded maturity is drawn as a 3D curve."}
        </p>
      )}
      <div ref={plotRef} className="h-[460px] w-full" />
    </div>
  );
}

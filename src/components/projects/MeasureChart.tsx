import type { Project } from "@/types/content";

/** Dot and interval per row, on a scale from chance (0.5) to perfect (1.0). */
export function MeasureChart({ measures }: { measures: NonNullable<Project["measures"]> }) {
  const at = (v: number) => `${((v - 0.5) / 0.5) * 100}%`;
  return (
    <figure className="measures" data-reveal>
      <figcaption>
        <h3>{measures.title}</h3>
        <p>{measures.note}</p>
      </figcaption>
      <table>
        <thead>
          <tr>
            <th scope="col">Condition</th>
            <th scope="col">
              <span className="sr-only">AUROC with interval</span>
              <span className="measures-scale" aria-hidden="true">
                <i style={{ left: "0%" }}>0.5</i>
                <i style={{ left: "50%" }}>0.75</i>
                <i style={{ left: "100%" }}>1.0</i>
              </span>
            </th>
            <th scope="col" className="measures-num">AUROC</th>
          </tr>
        </thead>
        <tbody>
          {measures.rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td className="measures-track">
                <span className="sr-only">
                  interval {r.low.toFixed(2)} to {r.high.toFixed(2)}
                </span>
                <span className="measures-range" style={{ left: at(r.low), right: `calc(100% - ${at(r.high)})` }} />
                <span className="measures-dot" style={{ left: at(r.value) }} />
              </td>
              <td className="measures-num">{r.value.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

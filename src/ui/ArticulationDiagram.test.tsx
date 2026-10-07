import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { articulationFor } from "../data/articulation";
import ArticulationDiagram from "./ArticulationDiagram";

const render = (text: string, role: "initial" | "final" = "initial") => renderToStaticMarkup(<ArticulationDiagram sequence={articulationFor(text, role)!} />);

describe("accessible articulation diagrams", () => {
  it("names and describes the SVG and keeps anatomy labels readable outside the drawing", () => {
    const html = render("n");
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-labelledby="articulation-');
    expect(html).toContain("左邊是嘴巴前方，右邊是喉嚨");
    expect(html).toContain('class="articulation-anatomy"');
    for (const label of ["上齒", "上齒齦", "硬顎", "軟顎", "鼻腔"]) expect(html).toContain(label);
    expect(html).toContain("簡化示意");
    expect(html).toContain("前後音改變");
  });

  it("renders different airflow routes for n versus l", () => {
    const nasal = render("n");
    const lateral = render("l");
    expect(nasal).toContain('data-airflow="nasal"');
    expect(nasal).not.toContain('data-airflow="lateral"');
    expect(lateral).toContain('data-airflow="lateral"');
    expect(lateral).toContain("俯視：氣走兩側");
    expect(lateral).not.toContain('data-airflow="nasal"');
    expect(nasal).toContain('data-contact="alveolar"');
    expect(lateral).toContain('data-contact="alveolar"');
    expect(nasal).toContain('data-velum="lowered"');
    expect(lateral).toContain('data-velum="raised"');
    expect(render("m")).toContain('data-velum="lowered"');
  });

  it("exposes numbered, native buttons for compound steps with exactly one selected", () => {
    const html = render("ian", "final");
    expect((html.match(/<button /g) ?? [])).toHaveLength(3);
    expect((html.match(/aria-pressed="true"/g) ?? [])).toHaveLength(1);
    expect((html.match(/aria-pressed="false"/g) ?? [])).toHaveLength(2);
    expect(html).toContain('aria-label="逐步看口形"');
    expect(html).toContain("前開母音");
  });

  it("keeps marker IDs unique when two diagrams share a page", () => {
    const sequence = articulationFor("n", "initial")!;
    const html = renderToStaticMarkup(<><ArticulationDiagram sequence={sequence} /><ArticulationDiagram sequence={sequence} /></>);
    const markers = [...html.matchAll(/<marker id="([^"]+)"/g)].map((match) => match[1]);
    expect(markers).toHaveLength(2);
    expect(new Set(markers).size).toBe(2);
    for (const marker of markers) expect(html).toContain(`url(#${marker})`);
  });

  it("does not suggest oral airflow while a stop consonant remains closed", () => {
    const html = render("b");
    expect(html).toContain('data-contact="lips"');
    expect(html).not.toContain('data-airflow="burst"');
    expect(html).not.toContain('data-airflow="oral"');
    expect(html).toContain("先擋住氣流");
  });
});

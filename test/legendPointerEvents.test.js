/**
 * @jest-environment jsdom
 *
 * The legend is an HTML overlay on top of the tree / map / measurements panels.
 * Anything it does not paint must not swallow pointer events, otherwise hovering
 * a branch near the legend stops working. (#2126)
 */
import React from "react";
import ReactDOM from "react-dom";
import { Legend } from "../src/components/legend/legend";

const makeProps = (overrides = {}) => ({
  dispatch: jest.fn(),
  colorBy: "clade",
  colorings: { clade: { title: "Clade" } },
  colorScale: {
    colorBy: "clade",
    scale: () => "#3e2dae",
    visibleLegendValues: ["A", "B", "C"],
    legendLabels: new Map(),
    continuous: false,
  },
  legendOpen: true,
  panelLayout: "full",
  geoResolution: "country",
  width: 800,
  height: 500,
  legendPlacement: { vertical: "top", horizontal: "left" },
  ...overrides,
});

let containers;

beforeEach(() => {
  containers = [];
});

afterEach(() => {
  for (const container of containers) {
    ReactDOM.unmountComponentAtNode(container);
    container.remove();
  }
  containers = [];
});

const render = (props) => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);
  ReactDOM.render(<Legend {...props} />, container);
  return container;
};

describe("legend overlay pointer events", () => {
  test("the container ignores pointer events; only painted sections capture them", () => {
    const container = render(makeProps());

    const legendContainer = container.querySelector("#LegendContainer");
    expect(legendContainer.style.pointerEvents).toBe("none");

    const title = container.querySelector("#TitleAndChevron");
    expect(title.style.pointerEvents).toBe("auto");

    const swatches = container.querySelector("#LegendSwatches");
    expect(swatches.style.pointerEvents).toBe("auto");
  });

  test("the swatch hit area is exactly as wide as the painted swatch background", () => {
    const container = render(makeProps());

    const swatches = container.querySelector("#LegendSwatches");
    const svg = swatches.querySelector("svg");
    const background = svg.querySelector("rect");
    /* The swatches div is a block element, so without an explicit width it
     * stretches to the (title-driven) container width and blocks hovering the
     * panel in the transparent band next to the swatches. */
    expect(swatches.style.width).toBe(`${svg.getAttribute("width")}px`);
    expect(swatches.style.width).toBe(`${background.getAttribute("width")}px`);

    /* a 2-column legend (many values, short panel) must widen the hit area too */
    const twoColumn = render(makeProps({
      height: 100,
      colorScale: {
        ...makeProps().colorScale,
        visibleLegendValues: Array.from({ length: 20 }, (_, i) => `value ${i}`),
      },
    }));
    const twoColumnSwatches = twoColumn.querySelector("#LegendSwatches");
    expect(twoColumnSwatches.style.width).toBe("290px");
  });

  test("the map demes legend keeps pointer events on its painted background", () => {
    const container = render(makeProps({
      sections: { swatches: false, demes: true },
      maxDemeCount: 100,
      demeRadiusFn: (count) => Math.sqrt(count),
    }));

    expect(container.querySelector("#LegendContainer").style.pointerEvents).toBe("none");
    expect(container.querySelector("#LegendSwatches")).toBeNull();
    const demesSvg = container.querySelector("#LegendDemesContainer").closest("svg");
    expect(demesSvg.style.pointerEvents).toBe("auto");
  });
});

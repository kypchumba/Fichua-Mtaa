import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { LocationPicker } from "./LocationPicker";

vi.mock("./LeafletMapPicker", () => ({
  default: ({ onCancel, onConfirm }) => (
    <div data-testid="interactive-map">
      <button
        onClick={() =>
          onConfirm({ latitude: -1.286389, longitude: 36.817223 })
        }
        type="button"
      >
        Select a map point
      </button>
      <button onClick={onCancel} type="button">
        Cancel map selection
      </button>
    </div>
  ),
}));

function LocationPickerHarness() {
  const [coordinates, setCoordinates] = useState(null);
  return (
    <LocationPicker
      latitude={coordinates?.latitude ?? null}
      longitude={coordinates?.longitude ?? null}
      onChange={setCoordinates}
    />
  );
}

describe("optional location picker", () => {
  afterEach(cleanup);

  it("does not open a map or request browser location until the user chooses", () => {
    const getCurrentPosition = vi.fn();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: { getCurrentPosition },
    });
    render(<LocationPickerHarness />);

    expect(screen.queryByTestId("interactive-map")).not.toBeInTheDocument();
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it("keeps confirmed coordinates in form state and lets the user remove them", async () => {
    render(<LocationPickerHarness />);

    fireEvent.click(
      screen.getByRole("button", { name: "Select location on map" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Select a map point" }),
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Location selected: -1.28639, 36.81722",
    );
    expect(screen.queryByTestId("interactive-map")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove location" }));
    expect(
      screen.getByRole("button", { name: "Select location on map" }),
    ).toBeInTheDocument();
  });
});
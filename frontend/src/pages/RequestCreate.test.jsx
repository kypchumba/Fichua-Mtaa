import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { api } from "../api/client";
import { RequestCreate } from "./RequestPages";

vi.mock("../api/client", () => ({ api: vi.fn() }));
vi.mock("../api/image", () => ({
  compressImage: vi.fn(async (file) => file),
  MAX_IMAGE_BYTES: 512000,
}));
vi.mock("../components/LeafletMapPicker", () => ({
  default: ({ onConfirm, onCancel }) => (
    <div data-testid="map-picker-test-double">
      <button
        type="button"
        onClick={() => onConfirm({ latitude: -1.286389, longitude: 36.817223 })}
      >
        Confirm test map location
      </button>
      <button type="button" onClick={onCancel}>Cancel map</button>
    </div>
  ),
}));

function renderRequestForm(initialPath = "/requests/new") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/requests/new" element={<RequestCreate />} />
        <Route path="/requests/:id" element={<p>Submitted request detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

let originalUrlMethodDescriptors;

function restoreUrlMethods() {
  if (!originalUrlMethodDescriptors) return;

  for (const [name, descriptor] of Object.entries(originalUrlMethodDescriptors)) {
    if (descriptor) {
      Object.defineProperty(URL, name, descriptor);
    } else {
      delete URL[name];
    }
  }

  originalUrlMethodDescriptors = null;
}

describe("request form category routing", () => {
  afterEach(() => {
    cleanup();
    restoreUrlMethods();
  });
  afterEach(() => vi.clearAllMocks());

  it("submits selected coordinates with the existing request payload", async () => {
    api.mockResolvedValueOnce({ id: 42, referenceNumber: "FM-2026-ABC123" });
    renderRequestForm();

    fireEvent.change(screen.getByRole("textbox", { name: /Request title/ }), {
      target: { value: "Broken streetlight" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /Service category/ }), {
      target: { value: "Street Lighting" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Location or area/ }), {
      target: { value: "Nairobi CBD" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Describe the issue/ }), {
      target: { value: "The streetlight has been out for several days." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Select location on map" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm test map location" }));
    fireEvent.click(screen.getByRole("button", { name: /Submit request/ }));

    expect(await screen.findByText("Submitted request detail")).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith("/requests", {
      method: "POST",
      body: JSON.stringify({
        title: "Broken streetlight",
        category: "Street Lighting",
        location: "Nairobi CBD",
        description: "The streetlight has been out for several days.",
        latitude: -1.286389,
        longitude: 36.817223,
        attachmentUrl: null,
      }),
    });
  });

  it("keeps the uploaded photo URL and map coordinates in one submission", async () => {
    const attachmentUrl =
      "https://res.cloudinary.com/demo/image/upload/fichua-mtaa/combined.webp";
    const photo = new File(["compressed image"], "evidence.webp", {
      type: "image/webp",
    });
    originalUrlMethodDescriptors = {
      createObjectURL: Object.getOwnPropertyDescriptor(URL, "createObjectURL"),
      revokeObjectURL: Object.getOwnPropertyDescriptor(URL, "revokeObjectURL"),
    };
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:combined-evidence"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    api.mockImplementation((path) => {
      if (path === "/uploads/image") {
        return Promise.resolve({ url: attachmentUrl });
      }
      if (path === "/requests") {
        return Promise.resolve({ id: 44, referenceNumber: "FM-2026-BOTH" });
      }
      return Promise.reject(new Error(`Unexpected API path: ${path}`));
    });
    renderRequestForm();

    fireEvent.change(screen.getByRole("textbox", { name: /Request title/ }), {
      target: { value: "Pothole beside the market" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /Service category/ }), {
      target: { value: "Roads and Transport" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Location or area/ }), {
      target: { value: "Nairobi CBD" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Describe the issue/ }), {
      target: {
        value: "A deep pothole is making the road unsafe for nearby residents.",
      },
    });
    fireEvent.change(screen.getByLabelText(/Photo evidence/), {
      target: { files: [photo] },
    });
    expect(await screen.findByAltText("Compressed image preview")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Select location on map" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Confirm test map location" }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Submit request/ }));

    expect(await screen.findByText("Submitted request detail")).toBeInTheDocument();
    expect(api).toHaveBeenCalledWith(
      "/uploads/image",
      expect.objectContaining({ method: "POST", body: expect.any(FormData) }),
    );
    const requestCall = api.mock.calls.find(([path]) => path === "/requests");
    expect(JSON.parse(requestCall[1].body)).toEqual({
      title: "Pothole beside the market",
      category: "Roads and Transport",
      location: "Nairobi CBD",
      description: "A deep pothole is making the road unsafe for nearby residents.",
      latitude: -1.286389,
      longitude: 36.817223,
      attachmentUrl,
    });
  });

  it("submits without map coordinates when the optional picker is unused", async () => {
    api.mockResolvedValueOnce({ id: 43, referenceNumber: "FM-2026-DEF456" });
    renderRequestForm();

    fireEvent.change(screen.getByRole("textbox", { name: /Request title/ }), {
      target: { value: "Blocked drainage" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /Service category/ }), {
      target: { value: "Drainage and Flooding" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Location or area/ }), {
      target: { value: "Nairobi CBD" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Describe the issue/ }), {
      target: { value: "The drainage channel is blocked near the market." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit request/ }));

    expect(await screen.findByText("Submitted request detail")).toBeInTheDocument();
    const requestCall = api.mock.calls.find(([path]) => path === "/requests");
    expect(JSON.parse(requestCall[1].body)).toMatchObject({
      latitude: null,
      longitude: null,
      attachmentUrl: null,
    });
  });
  it("preselects a supported category from the service link URL", () => {
    renderRequestForm("/requests/new?category=Drainage%20and%20Flooding");

    expect(
      screen.getByRole("combobox", { name: /Service category/ }),
    ).toHaveValue("Drainage and Flooding");
    expect(
      screen.getAllByRole("option").filter((option) => option.value),
    ).toHaveLength(8);
  });

  it("ignores unsupported category query values", () => {
    renderRequestForm("/requests/new?category=Unknown");

    expect(
      screen.getByRole("combobox", { name: /Service category/ }),
    ).toHaveValue("");
  });

  it("keeps title suggestions and the focused input stable while typing", () => {
    renderRequestForm();
    const title = screen.getByRole("textbox", { name: /Request title/ });
    title.focus();
    fireEvent.change(title, { target: { value: "garbage" } });

    expect(title).toHaveFocus();
    expect(
      screen.getByRole("button", { name: /Uncollected garbage/ }),
    ).toBeVisible();
  });

  it("fills a selected suggestion without blurring the mobile title input", () => {
    renderRequestForm();
    const title = screen.getByRole("textbox", { name: /Request title/ });
    title.focus();
    fireEvent.change(title, { target: { value: "potholes" } });
    const suggestion = screen.getByRole("button", {
      name: /Potholes and damaged roads/,
    });
    fireEvent.pointerDown(suggestion);
    fireEvent.click(suggestion);

    expect(title).toHaveValue("Potholes and damaged roads");
    expect(title).toHaveFocus();
    expect(
      screen.queryByRole("group", { name: "Suggested request titles" }),
    ).not.toBeInTheDocument();
  });

  it("allows a custom title when no suggestions match", () => {
    renderRequestForm();
    const title = screen.getByRole("textbox", { name: /Request title/ });
    fireEvent.change(title, { target: { value: "A custom local concern" } });

    expect(title).toHaveValue("A custom local concern");
    expect(
      screen.queryByRole("group", { name: "Suggested request titles" }),
    ).not.toBeInTheDocument();
  });

  it("shows server field errors beside their inputs and clears only an edited error", async () => {
    api.mockRejectedValueOnce(
      Object.assign(new Error("Please correct the highlighted fields."), {
        fields: {
          title: "Request title must be between 5 and 120 characters.",
          location: "Affected location must be between 3 and 180 characters.",
        },
      }),
    );
    renderRequestForm();

    fireEvent.change(screen.getByRole("textbox", { name: /Request title/ }), {
      target: { value: "Hi" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: /Service category/ }), {
      target: { value: "Waste Management" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Location or area/ }), {
      target: { value: "Ny" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: /Describe the issue/ }), {
      target: { value: "Garbage collection has stopped in the area." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit request/ }));

    const title = screen.getByRole("textbox", { name: /Request title/ });
    const location = screen.getByRole("textbox", { name: /Location or area/ });
    expect(await screen.findByText(/Request title must be between/)).toBeVisible();
    expect(await screen.findByText(/Affected location must be between/)).toBeVisible();
    expect(title).toHaveAttribute("aria-invalid", "true");
    expect(location).toHaveAttribute("aria-invalid", "true");
    expect(title).toHaveValue("Hi");
    expect(location).toHaveValue("Ny");

    fireEvent.change(title, { target: { value: "Broken streetlight" } });
    expect(title).toHaveAttribute("aria-invalid", "false");
    expect(location).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText(/Request title must be between/)).not.toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Please correct the highlighted fields.",
    );
    await waitFor(() => expect(api).toHaveBeenCalledOnce());
  });
});

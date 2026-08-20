// @vitest-environment jsdom
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AudioToggle } from "./AudioToggle";

describe("AudioToggle", () => {
  it("invokes toggle on a real click gesture", () => {
    const toggle = vi.fn();
    render(<AudioToggle status="waiting" toggle={toggle} />);
    fireEvent.click(screen.getByRole("button", { name: "Avvia musica" }));
    expect(toggle).toHaveBeenCalledTimes(1);
  });

  it("keeps keyboard activation delegated to the native button click", () => {
    const toggle = vi.fn();
    render(<AudioToggle status="playing" toggle={toggle} />);
    const button = screen.getByRole("button", { name: "Disattiva musica" });
    fireEvent.click(button);
    expect(toggle).toHaveBeenCalledTimes(1);
  });
});

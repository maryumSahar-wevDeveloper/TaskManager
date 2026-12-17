import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";

describe("App", () => {
  it("renders the sign-in screen for a signed-out visitor", async () => {
    localStorage.clear();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Sign in to Taskflow" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
  });
});

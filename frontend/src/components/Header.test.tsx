import { render, screen } from "@testing-library/react";
import Header from "./Header";

describe("Header", () => {
  it("shows the title", () => {
    render(<Header title="Notes App" />);
    expect(screen.getByText("Notes App")).toBeTruthy();
  });
});
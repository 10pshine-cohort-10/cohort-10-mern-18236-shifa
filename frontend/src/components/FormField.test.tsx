import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import FormField from "./FormField";

describe("FormField", () => {
  it("connects the label to the input", () => {
    render(<FormField id="email" label="Email" type="email" value="" autoComplete="email" onChange={jest.fn()} />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
  });

  it("shows the error and marks the input invalid", () => {
    render(
      <FormField
        id="email"
        label="Email"
        type="email"
        value=""
        autoComplete="email"
        error="Email is required"
        onChange={jest.fn()}
      />
    );
    const input: HTMLElement = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Email is required");
  });

  it("calls onChange with the typed value", async () => {
    const handleChange: jest.Mock<void, [string]> = jest.fn();
    const user: UserEvent = userEvent.setup();
    render(<FormField id="name" label="Name" type="text" value="" autoComplete="name" onChange={handleChange} />);
    await user.type(screen.getByLabelText("Name"), "A");
    expect(handleChange).toHaveBeenCalledWith("A");
  });
});

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MergeCheck } from "@/features/anvil-guide/merge-check";

afterEach(cleanup);

describe("anvil guide cost check", () => {
  it("moves across the Survival limit by one level and resets both inputs", async () => {
    const user = userEvent.setup();
    render(<MergeCheck source="prior_work" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Within limit · 39 levels");
    expect(status).toHaveTextContent("prior work 6, adding 63 levels");
    await user.click(screen.getByRole("button", { name: "Add one level" }));
    expect(status).toHaveTextContent("Too Expensive · 40 levels");
    expect(status).toHaveTextContent("Reduce the cost by at least 1 level.");
    await user.selectOptions(screen.getByRole("combobox", { name: "Left prior work" }), "0");
    await user.selectOptions(screen.getByRole("combobox", { name: "Right prior work" }), "2");
    expect(status).toHaveTextContent("Within limit · 12 levels");
    expect(status).toHaveTextContent("0 left + 3 right + 9 transfer");
    expect(status).toHaveTextContent("prior work 3, adding 7 levels");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(status).toHaveTextContent("31 left + 0 right + 8 transfer");
  });

  it("reproduces the blocked Mending step even with a fresh book", async () => {
    const user = userEvent.setup();
    render(<MergeCheck source="too_expensive" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Too Expensive · 40 levels");
    await user.click(screen.getByRole("button", { name: "Subtract one level" }));
    expect(status).toHaveTextContent("Within limit · 39 levels");
    await user.selectOptions(screen.getByRole("combobox", { name: "Left prior work" }), "6");
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2" } });
    expect(status).toHaveTextContent("Too Expensive · 65 levels");
    expect(status).toHaveTextContent("The left item alone costs too much, even with a fresh book.");
    expect(status).not.toHaveTextContent("The result has prior work");
  });

  it("distinguishes a costly book from a transfer too large even without its penalty", async () => {
    const user = userEvent.setup();
    render(<MergeCheck source="too_expensive" />);
    const status = screen.getByRole("status");
    await user.selectOptions(screen.getByRole("combobox", { name: "Right prior work" }), "6");
    expect(status).toHaveTextContent("Too Expensive · 103 levels");
    expect(status).toHaveTextContent("Even with a fresh book, reduce the transfer by at least 1 level.");
    await user.click(screen.getByRole("button", { name: "Subtract one level" }));
    expect(status).toHaveTextContent("Too Expensive · 102 levels");
    expect(status).toHaveTextContent("Keep the left item.");
    expect(status).toHaveTextContent("down to 39 levels.");
    await user.selectOptions(screen.getByRole("combobox", { name: "Right prior work" }), "0");
    expect(status).toHaveTextContent("Within limit · 39 levels");
  });

  it.each(["", "0", "-1", "0.5", "4.5", "9007199254740991"])("rejects %j and recovers at one level", async (value) => {
    const user = userEvent.setup();
    render(<MergeCheck source="prior_work" />);
    const field = screen.getByRole("spinbutton", { name: /Transfer cost/ });
    fireEvent.change(field, { target: { value } });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Enter a whole number of levels");
    expect(screen.getByRole("button", { name: "Subtract one level" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Add one level" }));
    expect(field).toHaveValue(1);
    expect(screen.getByRole("status")).toHaveTextContent("Within limit · 32 levels");
    expect(screen.getByRole("button", { name: "Subtract one level" })).toBeDisabled();
  });
});

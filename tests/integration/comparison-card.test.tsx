import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ComparisonCard } from "@/features/planner/comparison-card";

afterEach(cleanup);

describe("plan comparison", () => {
  it("keeps both costs visible when the final enchantments differ", () => {
    render(<ComparisonCard optimized={5} baseline={6} levelsSaved={null} preserveMode={false} />);

    expect(screen.getByText("5 levels")).toBeVisible();
    expect(screen.getByText("6 levels")).toBeVisible();
    expect(screen.getByText(/different enchantments/i)).toBeVisible();
    expect(screen.queryByText(/Too Expensive|You save/i)).toBeNull();
  });

  it("uses singular units for a one-level cost or difference", () => {
    const { rerender } = render(
      <ComparisonCard optimized={1} baseline={2} levelsSaved={1} preserveMode={false} />,
    );
    expect(screen.getByText("1 level")).toBeVisible();
    expect(screen.getByText("You save 1 level.")).toBeVisible();

    rerender(<ComparisonCard optimized={2} baseline={1} levelsSaved={-1} preserveMode />);
    expect(screen.getByText("1 level")).toBeVisible();
    expect(screen.getByText("Uses 1 more level to preserve future work.")).toBeVisible();
  });
});

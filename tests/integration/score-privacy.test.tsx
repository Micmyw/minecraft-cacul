import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { DEFAULT_GAME_VERSION } from "@/data/java/versions";
import { retention } from "@/lib/score-state";

afterEach(cleanup);

describe("challenge disclosures", () => {
  it("explains optional score posting and removal in the original browser", () => {
    const { container } = render(<PrivacyPage />);
    expect(screen.getByText("Post my score")).toBeVisible();
    expect(screen.getByText("__Host-anvil")).toBeVisible();
    expect(container).toHaveTextContent("discards the moves after checking them");
    expect(container).toHaveTextContent(`expires ${retention / 86_400_000} days after posting`);
    expect(container).toHaveTextContent("Remove my score and then Confirm removal");
    expect(container).toHaveTextContent("before clearing cookies");
    expect(container).not.toHaveTextContent("does not maintain an application database");
  });

  it("identifies the active rules, optional leaderboard and internal destinations", () => {
    const { container } = render(<><AboutPage /><TermsPage /></>);
    expect(container).toHaveTextContent(`Java Edition ${DEFAULT_GAME_VERSION}`);
    expect(container).toHaveTextContent("100 entries");
    expect(screen.getByRole("link", { name: "Play a challenge" })).toHaveAttribute("href", "/minecraft-anvil-challenge");
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^\/(?!\/)/);
    }
  });
});

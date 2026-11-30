import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import App from "../src/App.jsx";
import { DuckProvider } from "../src/components/DuckContext.jsx";
import { PROFILE_STORAGE_KEY } from "../src/lib/store.js";

function renderApp() {
  return render(
    <DuckProvider>
      <App />
    </DuckProvider>,
  );
}

describe("mission control", () => {
  test("shows progress HUD, simulations, and persistent Duck guide", () => {
    renderApp();
    expect(screen.getByRole("link", { name: /CloudOps Arcade/i })).toBeInTheDocument();
    expect(screen.getByText("Intern")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /EKS Cluster Control Room/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Container Task Lab/i })).toBeInTheDocument();
    const duck = screen.getByRole("button", { name: /Open the Duck assistant/i });
    expect(duck).toBeInTheDocument();
    expect(duck).toHaveClass("speaking");
    expect(screen.getByText("Quack, operator.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "How it works" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("CloudOps mission board");
  });

  test("opens a mission briefing and starts the mission", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("link", { name: /Security Group Defender/i }));
    expect(await screen.findByRole("heading", { name: "How to play" })).toBeInTheDocument();
    expect(screen.getByText(/Edit the inbound rules/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start mission" }));
    expect(screen.getByRole("heading", { name: "Open the front door" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send traffic" })).toBeInTheDocument();
  });

  test("loads persistent XP and mission stats", () => {
    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        xp: 740,
        streak: 4,
        lastDay: "2025-04-02",
        runs: 5,
        games: { shell: { best: 490, bestPct: 82, plays: 2 } },
        achievements: { "first-run": "2025-04-01" },
      }),
    );
    renderApp();
    expect(screen.getByText("DevOps Engineer")).toBeInTheDocument();
    expect(screen.getByText("740 XP")).toBeInTheDocument();
    expect(screen.getByText("Streak 4")).toBeInTheDocument();
    expect(screen.getByText("Best 490 pts · played 2x")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Trophies 1/ })).toBeInTheDocument();
  });

  test("explains persistence and exposes backup controls", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("link", { name: /Trophies 0/ }));
    expect(await screen.findByRole("heading", { name: "Progress is saved" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download backup" })).toBeInTheDocument();
    expect(screen.getByText(/XP, ranks, stars, scores/)).toBeInTheDocument();
  });

  test("Duck explains the current screen when Workers AI is offline", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("button", { name: "Explain it" }));
    expect(await screen.findByRole("region", { name: "Chat with the Duck" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(/Choose a cloud operations mission, earn XP/).length).toBeGreaterThan(0));
  });
  test("sound toggle switches off and remembers the choice", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("button", { name: "Sound on" }));
    expect(screen.getByRole("button", { name: "Sound off" })).toBeInTheDocument();
    expect(localStorage.getItem("devops-minigames:sound")).toBe("off");
    await user.click(screen.getByRole("button", { name: "Sound off" }));
    expect(screen.getByRole("button", { name: "Sound on" })).toBeInTheDocument();
  });
  test("CloudDuck tells a story page by page", async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole("button", { name: "Tell me a story" }));
    const story = await screen.findByRole("region", { name: "CloudDuck story" });
    expect(within(story).getByRole("heading")).toBeInTheDocument();
    expect(within(story).getByText(/Page 1 of/)).toBeInTheDocument();
    await user.click(within(story).getByRole("button", { name: "Next page" }));
    expect(within(story).getByText(/Page 2 of/)).toBeInTheDocument();
    while (within(story).queryByRole("button", { name: "Next page" })) {
      await user.click(within(story).getByRole("button", { name: "Next page" }));
    }
    expect(within(story).getByRole("button", { name: "Back to chat" })).toBeInTheDocument();
    expect(within(story).getByText(/Moral:/)).toBeInTheDocument();
    await user.click(within(story).getByRole("button", { name: "Back to chat" }));
    expect(screen.queryByRole("region", { name: "CloudDuck story" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Chat with the Duck" })).toBeInTheDocument();
  });
});

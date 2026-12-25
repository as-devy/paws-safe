import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider, useTheme } from "@/components/theme/ThemeProvider";

function Probe() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button onClick={toggleTheme} data-testid="probe">
      {theme}
    </button>
  );
}

beforeEach(() => {
  localStorage.clear();
  document.cookie = "paws-theme=; path=/; max-age=0";
  document.documentElement.className = "";
});

describe("ThemeProvider", () => {
  it("honors the initial theme from the server", () => {
    render(
      <ThemeProvider initialTheme="light">
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("probe")).toHaveTextContent("light");
  });

  it("defaults to dark without recording a preference", () => {
    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId("probe")).toHaveTextContent("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("paws-theme")).toBeNull();
    expect(document.cookie).not.toContain("paws-theme=");
  });

  it("toggles to light, persists the choice through remount, and can switch back", async () => {
    const view = render(<ThemeProvider><Probe /></ThemeProvider>);
    await userEvent.click(screen.getByTestId("probe"));
    expect(screen.getByTestId("probe")).toHaveTextContent("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("paws-theme")).toBe("light");
    expect(document.cookie).toContain("paws-theme=light");
    view.unmount();

    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId("probe")).toHaveTextContent("light");
    await userEvent.click(screen.getByTestId("probe"));
    expect(screen.getByTestId("probe")).toHaveTextContent("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("paws-theme")).toBe("dark");
    expect(document.cookie).toContain("paws-theme=dark");
  });

  it("throws when useTheme is used outside the provider", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(
      "useTheme must be used within ThemeProvider",
    );
  });
});

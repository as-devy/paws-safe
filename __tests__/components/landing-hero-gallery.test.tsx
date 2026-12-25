import { act, fireEvent, render, screen } from "@testing-library/react";
import LandingHeroGallery from "@/components/home/LandingHeroGallery";

function setMotionPreference(matches: boolean) {
  window.matchMedia = jest.fn().mockImplementation((media: string) => ({
    media,
    matches,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
}

function advanceSlide() {
  act(() => { jest.advanceTimersByTime(6000); });
}

beforeEach(() => {
  jest.useFakeTimers();
  setMotionPreference(false);
});

afterEach(() => {
  jest.useRealTimers();
});

test("rotates through all three photos and wraps", () => {
  render(<LandingHeroGallery />);
  expect(screen.getByRole("status")).toHaveTextContent("1 of 3");
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("2 of 3");
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("3 of 3");
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("1 of 3");
});

test("pauses on focus and stops rotating after a manual selection", () => {
  render(<LandingHeroGallery />);
  const next = screen.getByRole("button", { name: "Next photograph" });
  fireEvent.focusIn(next);
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("1 of 3");
  fireEvent.focusOut(next);
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("2 of 3");
  fireEvent.click(next);
  expect(screen.getByRole("status")).toHaveTextContent("3 of 3");
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("3 of 3");
  expect(screen.getByRole("button", { name: "Resume autoplay" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /golden retriever photograph/i }));
  expect(screen.getByRole("status")).toHaveTextContent("1 of 3");
});

test("does not rotate when reduced motion is requested", () => {
  setMotionPreference(true);
  render(<LandingHeroGallery />);
  advanceSlide();
  expect(screen.getByRole("status")).toHaveTextContent("1 of 3");
  expect(screen.queryByRole("button", { name: "Pause autoplay" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next photograph" }));
  expect(screen.getByRole("status")).toHaveTextContent("2 of 3");
});

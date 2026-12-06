import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SiteToast from "@/components/ui/SiteToast";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("SiteToast", () => {
  it("shows the message", () => {
    render(<SiteToast message="Pet saved" onClose={jest.fn()} />);
    expect(screen.getByRole("status")).toHaveTextContent("Pet saved");
  });

  it("calls onClose after the dismiss button is clicked", async () => {
    const onClose = jest.fn();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    render(<SiteToast message="Hi" onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes itself automatically", () => {
    const onClose = jest.fn();
    render(<SiteToast message="Auto" onClose={onClose} />);
    act(() => {
      jest.advanceTimersByTime(4200 + 300);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

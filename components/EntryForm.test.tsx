import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EntryForm } from "./EntryForm";
import { defaultHalls } from "@/lib/halls";

const halls = defaultHalls();

describe("EntryForm", () => {
  it("disables Add until course code and number are provided", () => {
    render(<EntryForm halls={halls} session="morning" onSubmit={vi.fn()} />);
    const add = screen.getByRole("button", { name: "Add" });
    expect(add).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Course code"), {
      target: { value: "BIO 104" },
    });
    expect(add).toBeDisabled(); // still needs a number

    fireEvent.change(screen.getByLabelText("Trailing number"), {
      target: { value: "8" },
    });
    expect(add).toBeEnabled();
  });

  it("submits a normalized entry with the selected session", () => {
    const onSubmit = vi.fn();
    render(<EntryForm halls={halls} session="evening" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Course code"), {
      target: { value: "  BIO 104  " },
    });
    fireEvent.change(screen.getByLabelText("Trailing number"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(onSubmit).toHaveBeenCalledWith({
      courseCode: "BIO 104",
      hallIds: [halls[0].id],
      trailingNumber: 8,
      department: "FPAS",
      session: "evening",
    });
  });

  it("captures a split second venue when chosen", () => {
    const onSubmit = vi.fn();
    render(<EntryForm halls={halls} session="morning" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Course code"), {
      target: { value: "GST 212" },
    });
    fireEvent.change(screen.getByLabelText("Trailing number"), {
      target: { value: "98" },
    });
    fireEvent.change(screen.getByLabelText("Second venue (optional)"), {
      target: { value: halls[1].id },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ hallIds: [halls[0].id, halls[1].id] }),
    );
  });
});

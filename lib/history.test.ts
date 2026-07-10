import { describe, it, expect, beforeEach } from "vitest";
import { useHistory } from "./history";
import { seedTimetable, emptyTimetable } from "./seed";

describe("history store", () => {
  beforeEach(() => {
    useHistory.getState().clear();
  });

  it("pushes snapshots newest-first with a summary", () => {
    useHistory.getState().push(seedTimetable(), "Opened");
    const [snap] = useHistory.getState().snapshots;
    expect(snap.label).toBe("Opened");
    expect(snap.days).toBe(10);
    expect(snap.entries).toBeGreaterThan(100);
  });

  it("dedupes an identical consecutive snapshot", () => {
    const tt = seedTimetable();
    useHistory.getState().push(tt, "a");
    useHistory.getState().push(tt, "b");
    expect(useHistory.getState().snapshots).toHaveLength(1);
  });

  it("records distinct states", () => {
    useHistory.getState().push(seedTimetable(), "seed");
    useHistory.getState().push(emptyTimetable(), "blank");
    expect(useHistory.getState().snapshots).toHaveLength(2);
    expect(useHistory.getState().snapshots[0].label).toBe("blank");
  });

  it("caps the number of snapshots", () => {
    for (let i = 0; i < 20; i++) {
      const tt = emptyTimetable();
      tt.meta.session = `2020/${2020 + i}`; // make each distinct
      useHistory.getState().push(tt, `v${i}`);
    }
    expect(useHistory.getState().snapshots.length).toBeLessThanOrEqual(12);
    // Newest retained.
    expect(useHistory.getState().snapshots[0].label).toBe("v19");
  });

  it("removes a snapshot by id", () => {
    useHistory.getState().push(seedTimetable(), "keep");
    const id = useHistory.getState().snapshots[0].id;
    useHistory.getState().remove(id);
    expect(useHistory.getState().snapshots).toHaveLength(0);
  });
});

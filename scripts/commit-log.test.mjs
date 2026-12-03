import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCalendar, stats } from "./commit-log.mjs";

test("parses calendar cells and tooltip counts", () => {
  const html = `
    <td data-date="2026-01-02" id="d1" data-level="2" class="ContributionCalendar-day"></td>
    <td data-date="2026-01-01" id="d0" data-level="0" class="ContributionCalendar-day"></td>
    <tool-tip for="d0" class="sr-only">No contributions on January 1st.</tool-tip>
    <tool-tip for="d1" class="sr-only">7 contributions on January 2nd.</tool-tip>`;
  assert.deepEqual(parseCalendar(html), [
    { date: "2026-01-01", count: 0, level: 0 },
    { date: "2026-01-02", count: 7, level: 2 },
  ]);
});

test("computes totals, longest streak and busiest day", () => {
  const counts = [1, 2, 0, 3, 5, 1, 0];
  const days = counts.map((count, i) => ({ date: `2026-01-0${i + 1}`, count, level: 0 }));
  const s = stats(days);
  assert.equal(s.total, 12);
  assert.equal(s.active, 5);
  assert.equal(s.best, 3);
  assert.equal(s.bestStart, 3);
  assert.equal(s.peak.count, 5);
});

import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";

// jsdom lacks URL.createObjectURL used by download helpers in some flows.
if (typeof URL.createObjectURL === "undefined") {
  URL.createObjectURL = () => "blob:test";
  URL.revokeObjectURL = () => {};
}

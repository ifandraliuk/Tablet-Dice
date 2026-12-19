import { configureStore } from "@reduxjs/toolkit";
import playerReducer, { getFraction, getGeneral } from "./playerSlice";
import playerService from "./playerService";

jest.mock("./playerService", () => ({ getGeneral: jest.fn() }));

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

function createStore() {
  return configureStore({
    reducer: { player: playerReducer, auth: (state = { user: { token: "token" } }) => state },
  });
}

test("loads general data without deriving the independently loaded background", async () => {
  const store = createStore();
  const general = { kind: "Elb", origin: "Land Thamor" };
  playerService.getGeneral.mockResolvedValueOnce(general);

  await store.dispatch(getGeneral());
  expect(store.getState().player.general).toEqual(general);
  expect(localStorage.getItem("fraction")).toBeNull();

  store.dispatch(getFraction.fulfilled("Thamor", "request"));
  playerService.getGeneral.mockResolvedValueOnce({ kind: "Elb" });
  await store.dispatch(getGeneral());
  expect(store.getState().player.general).toEqual({ kind: "Elb" });
  expect(store.getState().player.fractionTheme).toBe("Thamor");
});

test("handles missing origin while the background request is pending", async () => {
  const store = createStore();
  playerService.getGeneral.mockResolvedValueOnce({ kind: "Elb" });

  const result = await store.dispatch(getGeneral());
  expect(result.type).toBe(getGeneral.fulfilled.type);
  expect(store.getState().player.general).toEqual({ kind: "Elb" });
  expect(localStorage.getItem("fraction")).toBeNull();
});

test.each([null, "unexpected response", []])("rejects invalid general data: %p", async (response) => {
  const store = createStore();
  playerService.getGeneral.mockResolvedValueOnce(response);

  const result = await store.dispatch(getGeneral());
  expect(result.type).toBe(getGeneral.rejected.type);
  expect(store.getState().player.isError).toBe(true);
  expect(store.getState().player.message).toBe("Allgemeine Charakterdaten sind ungültig.");
});

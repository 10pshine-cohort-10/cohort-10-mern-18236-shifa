import "@testing-library/jest-dom";

afterEach((): void => {
  // Fresh mocks, spies and storage for every test, so tests never share state.
  jest.resetAllMocks();
  jest.restoreAllMocks();
  window.sessionStorage.clear();
});

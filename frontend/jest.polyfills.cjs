// react-router needs TextEncoder and TextDecoder, which Jest's jsdom environment does not provide.
const { TextDecoder, TextEncoder } = require("node:util");

Object.assign(globalThis, { TextDecoder, TextEncoder });

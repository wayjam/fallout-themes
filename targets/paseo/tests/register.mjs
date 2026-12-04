// Node's ESM loader demands file extensions; the Paseo plugin bundler resolves the same
// imports without them. This hook exists only so the tests can load the client directly.
import { register } from "node:module";

register("./extension-loader.mjs", import.meta.url);

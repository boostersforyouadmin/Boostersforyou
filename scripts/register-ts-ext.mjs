import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("./resolve-ts-ext.mjs", pathToFileURL("./scripts/register-ts-ext.mjs"));

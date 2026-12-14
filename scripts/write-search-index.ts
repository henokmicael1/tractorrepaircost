import { writeFile } from "node:fs/promises";
import { prepared } from "../src/lib/prepared";

await writeFile("public/search.json", JSON.stringify(prepared.search));

// Tạo /tmp/faq_prefix.json cho app_check.py: cp scripts/lomi-audit/b0/faqpre.test.ts src/test/tmp/ && npx vitest run src/test/tmp/faqpre.test.ts
import { it } from "vitest"; import fs from "fs"; import { FAQS } from "@/lib/lomiFaq";
it("x", () => { fs.writeFileSync("/tmp/faq_prefix.json", JSON.stringify(Object.fromEntries(FAQS.map((f) => [f.id, f.a.vi])))); });

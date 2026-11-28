import { describe, expect, test } from "vitest";
import { getShikiRehypeOptions, markdownToHtml } from "../../../../../lib/server/markdown";
import { codeToHtml } from "shiki";
import { JSDOM } from "jsdom";

test("an annotated JSON key has an accessible tooltip and remains valid copyable JSON", async () => {
  const source = '{\n  "reason[tooltip:Why the override exists.]": "security" // [!code hl]\n}';
  const { transformers } = getShikiRehypeOptions();
  const html = await codeToHtml(source, { lang: "json", theme: "github-dark", transformers });
  const document = JSDOM.fragment(html);
  const button = document.querySelector("pre code .line.highlighted button");
  expect(button?.textContent.trim()).toBe('"reason"');
  expect(button?.getAttribute("data-tooltip")).toBe("Why the override exists.");
  expect(button?.getAttribute("aria-label")).toContain("Why the override exists.");
  expect(JSON.parse(document.querySelector("pre code")!.textContent)).toEqual({ reason: "security" });
});

describe("markdownToHtml", () => {
  test("adds heading classes and lazy image attributes", async () => {
    const heading = `Test Heading ${crypto.randomUUID()}`;
    const html = await markdownToHtml(`
# ${heading}

![A chart](/chart.png)
`);

    expect(html).toContain(heading);
    expect(html).toContain("content-header");
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('decoding="async"');
  });

  test("wraps shiki code blocks with title and language UI", async () => {
    const title = `sample-${crypto.randomUUID()}.ts`;
    const html = await markdownToHtml(`
\`\`\`ts
// [title: ${title}]
const value = 1;
\`\`\`
`);

    expect(html).toContain("shiki");
    expect(html).toContain("shiki-title");
    expect(html).toContain(title);
    expect(html).toContain("<code>");
  });
});

import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const createSearchProductsTool = (
  lastSearchResults: unknown[],
  url: string
) => {
    return tool(
        async ({ query }) => {
          // Better: call a shared function instead of HTTP - do that at some point
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query }),
          });
          const data = await res.json();
          
          lastSearchResults.splice(0, lastSearchResults.length, ...(data.results || []));

          return JSON.stringify(data);
        },
        {
          name: "searchProducts",
          description: "Search for clothing items relevant to the user's intent, including direct products or complementary outfit pieces.",
          schema: z.object({ query: z.string().describe(
            "Natural-language shopping query, e.g. 'black hoodies', 'smart casual summer outfits', or 'clothes that go well with beige chinos'."
          ) }),
        }
    );
}
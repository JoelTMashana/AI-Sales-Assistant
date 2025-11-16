import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { searchProductsCore } from "@/lib/searchProductsCore";


export const createSearchProductsTool = (lastSearchResults: unknown[]) => {
  return tool(
    async ({ query }) => {
      const data = await searchProductsCore(query);

      lastSearchResults.splice(
        0,
        lastSearchResults.length,
        ...(data.results || [])
      );

      return JSON.stringify(data);
    },
    {
      name: "searchProducts",
      description:
        "Search for clothing items relevant to the user's intent, including direct products or complementary outfit pieces.",
      schema: z.object({
        query: z
          .string()
          .describe(
            "Natural-language shopping query, e.g. 'black hoodies', 'smart casual summer outfits', or 'clothes that go well with beige chinos'."
          ),
      }),
    }
  );
};



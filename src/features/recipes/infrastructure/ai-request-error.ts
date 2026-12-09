import type { RecipeGenerator } from "@/features/recipes/application/generate-recipes-use-case";
import type { RecipeRequest, RecipeResult } from "@/features/recipes/domain/recipe";

export async function generateFallbackResult(
  fallbackGenerator: RecipeGenerator,
  request: RecipeRequest,
  providerName: string,
  error: unknown,
): Promise<RecipeResult> {
  void error;

  const fallbackResult = await fallbackGenerator.generate(request);

  return {
    ...fallbackResult,
    note: `${providerName} is not available now, so local recipe suggestions are shown.`,
  };
}

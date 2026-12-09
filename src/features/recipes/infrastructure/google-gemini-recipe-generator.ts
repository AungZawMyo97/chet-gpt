import { GoogleGenAI } from "@google/genai";

import type { RecipeGenerator } from "@/features/recipes/application/generate-recipes-use-case";
import type {
  RecipeRequest,
  RecipeResult,
} from "@/features/recipes/domain/recipe";
import type { RecipeDocument } from "@/features/recipes/domain/recipe-knowledge";
import {
  buildRecipePrompt,
  parseRecipeOutput,
} from "@/features/recipes/infrastructure/recipe-ai-output";
import { generateFallbackResult } from "@/features/recipes/infrastructure/ai-request-error";

export class GoogleGeminiRecipeGenerator implements RecipeGenerator {
  private readonly model: string;

  constructor(
    private readonly apiKey: string,
    private readonly fallbackGenerator: RecipeGenerator,
    model?: string,
  ) {
    this.model = model || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  }

  async generate(
    request: RecipeRequest,
    sourceRecipes: RecipeDocument[] = [],
  ): Promise<RecipeResult> {
    if (!this.apiKey) {
      return generateFallbackResult(
        this.fallbackGenerator,
        request,
        "Google Gemini",
        new Error("Gemini API key is not configured."),
      );
    }

    try {
      const ai = new GoogleGenAI({ apiKey: this.apiKey });
      const response = await ai.models.generateContent({
        model: request.model || this.model,
        contents: buildRecipePrompt(request, sourceRecipes),
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              recipes: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    title: { type: "string" },
                    burmeseTitle: { type: "string" },
                    summary: { type: "string" },
                    cookTimeMinutes: { type: "integer" },
                    difficulty: { type: "string", enum: ["Easy", "Medium", "Hard"] },
                    matchingIngredients: { type: "array", items: { type: "string" } },
                    missingIngredients: { type: "array", items: { type: "string" } },
                    steps: { type: "array", items: { type: "string" } },
                    tips: { type: "array", items: { type: "string" } },
                  },
                  required: ["id", "title", "burmeseTitle", "summary", "cookTimeMinutes", "difficulty", "matchingIngredients", "missingIngredients", "steps", "tips"],
                },
              },
            },
            required: ["recipes"],
          },
        },
      });
      const outputText = response.text ?? "";

      return {
        recipes: parseRecipeOutput(outputText),
        source: "ai",
      };
    } catch (error) {
      return generateFallbackResult(
        this.fallbackGenerator,
        request,
        "Google Gemini",
        error,
      );
    }
  }

}

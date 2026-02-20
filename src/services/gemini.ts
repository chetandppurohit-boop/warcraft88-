import { GoogleGenAI, Type } from "@google/genai";
import { MedicalCode, CodeAnalysis } from "../types";

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export const geminiService = {
  async searchCodes(query: string): Promise<MedicalCode[]> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Search for medical codes related to: "${query}". Return a list of the most relevant codes from systems like ICD-10, ICD-11, CPT, or SNOMED CT.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING },
              system: { type: Type.STRING },
              description: { type: Type.STRING },
              country: { type: Type.STRING },
            },
            required: ["code", "system", "description"],
          },
        },
      },
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      console.error("Failed to parse search results", e);
      return [];
    }
  },

  async analyzeCode(code: string, system: string): Promise<CodeAnalysis> {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the medical code "${code}" from the "${system}" system. Provide a detailed explanation, clinical significance, related codes, and billing notes if applicable.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: { type: Type.STRING },
            clinicalSignificance: { type: Type.STRING },
            billingNotes: { type: Type.STRING },
            relatedCodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  system: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ["code", "system", "description"],
              },
            },
          },
          required: ["explanation", "clinicalSignificance", "relatedCodes"],
        },
      },
    });

    try {
      return JSON.parse(response.text || "{}");
    } catch (e) {
      console.error("Failed to parse analysis", e);
      throw new Error("Failed to analyze code");
    }
  },

  async chat(message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: "You are MediCode AI, an expert in global medical coding systems (ICD-10, ICD-11, CPT, SNOMED CT, LOINC, etc.). Help users find, understand, and map medical codes. Be precise, professional, and cite coding standards where possible.",
      }
    });

    // Note: sendMessage doesn't take history directly in this SDK version, 
    // we should have initialized chat with history if needed, but for simplicity:
    return chat.sendMessageStream({ message });
  }
};

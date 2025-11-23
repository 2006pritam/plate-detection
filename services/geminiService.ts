import { GoogleGenAI, Type, Schema } from "@google/genai";
import { DetectionResult } from "../types";

// Initialize Gemini Client
// Note: API KEY is injected via process.env.API_KEY automatically in this environment.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const detectionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    detected: {
      type: Type.BOOLEAN,
      description: "Whether a vehicle license plate is clearly visible and readable in the image.",
    },
    plateNumber: {
      type: Type.STRING,
      description: "The alphanumeric characters on the license plate. Uppercase, no hyphens.",
    },
    region: {
      type: Type.STRING,
      description: "The state, province, or country identified on the plate, if visible.",
    },
    vehicleColor: {
      type: Type.STRING,
      description: "The primary color of the vehicle.",
    },
    vehicleType: {
      type: Type.STRING,
      description: "The type of vehicle (e.g., Sedan, SUV, Truck, Motorcycle, Bus).",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Confidence score between 0.0 and 1.0 regarding the plate text accuracy.",
    },
  },
  required: ["detected", "plateNumber", "vehicleColor", "vehicleType"],
};

export const analyzeFrame = async (base64Image: string): Promise<DetectionResult> => {
  try {
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64,
            },
          },
          {
            text: "Analyze this image for a vehicle license plate. If a plate is found, extract the number and vehicle details. Be precise with the alphanumeric text.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: detectionSchema,
        temperature: 0.1, // Low temperature for factual OCR
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini");
    }

    const result = JSON.parse(text) as DetectionResult;
    return result;

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      detected: false,
      confidence: 0,
    };
  }
};

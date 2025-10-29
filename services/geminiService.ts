
import { GoogleGenAI, Modality } from "@google/genai";
import { UploadedFile } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const generateAdImage = async (
  furnitureImage: UploadedFile,
  templateImage: UploadedFile,
  signal: AbortSignal
): Promise<string> => {
  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const model = 'gemini-2.5-flash-image';
  const prompt = "You are an expert graphic designer. Take the main furniture item from the first image (the furniture image) and professionally place it into the main product area of the second image (the template). The furniture should replace any existing product in the template. All text, logos, background colors, and other design elements from the template must be preserved perfectly. The final image should look like the original template, but with the new furniture item seamlessly integrated.";

  // The Gemini API doesn't have a direct AbortSignal integration in generateContent,
  // so we simulate it by checking before the call.
  // Real-world scenarios might require more complex cancellation logic if the SDK supported it.
  
  const response = await ai.models.generateContent({
    model: model,
    contents: {
        parts: [
            { text: prompt },
            { inlineData: { mimeType: furnitureImage.mimeType, data: furnitureImage.base64 } },
            { inlineData: { mimeType: templateImage.mimeType, data: templateImage.base64 } }
        ]
    },
    config: {
        responseModalities: [Modality.IMAGE],
    }
  });

  if (signal.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  
  const imagePart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);

  if (imagePart && imagePart.inlineData) {
    return imagePart.inlineData.data;
  }
  
  const textResponse = response.text;
  throw new Error(`No image data in response. ${textResponse || 'Model might have blocked generation.'}`);
};

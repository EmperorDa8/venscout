import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface BusinessIdea {
  name: string;
  type: string;
  estimatedStartupCost: number;
  potentialROI: string;
  description: string;
}

export const generateBusinessIdeas = async (capital: number, preferences: string[]): Promise<BusinessIdea[]> => {
  const prompt = `I have $${capital} to invest. My preferred industries/interests are: ${preferences.join(', ')}. 
  Suggest 3 specific local business ideas or partnership opportunities I could pursue with this capital.
  Provide realistic estimates for startup costs and potential ROI.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: "A catchy name for the business idea" },
            type: { type: Type.STRING, description: "The industry or category" },
            estimatedStartupCost: { type: Type.NUMBER, description: "Estimated cost in dollars" },
            potentialROI: { type: Type.STRING, description: "Expected ROI percentage or timeframe" },
            description: { type: Type.STRING, description: "Detailed description of the opportunity" }
          },
          required: ["name", "type", "estimatedStartupCost", "potentialROI", "description"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || '[]');
  } catch (e) {
    console.error("Failed to parse business ideas", e);
    return [];
  }
};

export const searchLocalBusinesses = async (query: string, lat: number, lng: number) => {
  const prompt = `Find local businesses matching: "${query}". 
  CRITICAL: You MUST search strictly near my current location coordinates (Latitude: ${lat}, Longitude: ${lng}). 
  Do not return businesses from other countries or distant cities. Ensure the businesses are in my local environment.
  I am looking to potentially invest or partner with them. Provide a summary of the top 5 options.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleMaps: {} }],
      toolConfig: {
        retrievalConfig: {
          latLng: {
            latitude: lat,
            longitude: lng
          }
        }
      }
    }
  });

  const text = response.text || '';
  const places = response.candidates?.[0]?.groundingMetadata?.groundingChunks
    ?.filter(chunk => chunk.maps)
    ?.map(chunk => ({
      name: chunk.maps?.title || 'Unknown Business',
      address: chunk.maps?.uri || '',
      rating: null // Rating might not be directly available in the chunk
    })) || [];

  return { text, places };
};

export interface RiskAnalysis {
  score: number;
  level: 'Low' | 'Medium' | 'High';
  reasoning: string;
}

export interface BusinessDetails {
  website: string;
  images: string[];
}

export const fetchBusinessDetails = async (businessName: string, address: string): Promise<BusinessDetails> => {
  const prompt = `Find information for the business "${businessName}" located at "${address}".
  1. Find their official website URL.
  2. Find 2-3 high-quality, publicly accessible image URLs (JPEG, PNG, WebP) of the business (storefront, interior, products) from their website, social media, or articles.
  Return a JSON object with "website" (string) and "images" (array of strings).
  If you cannot find a website, return an empty string. If you cannot find images, return an empty array.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            website: { type: Type.STRING, description: "Official website URL" },
            images: { 
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of image URLs"
            }
          },
          required: ["website", "images"]
        }
      }
    });

    const text = response.text || '{"website":"","images":[]}';
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to fetch or parse business details", e);
    return { website: "", images: [] };
  }
};

export const analyzeBusinessRisk = async (businessName: string, address: string): Promise<RiskAnalysis> => {
  const prompt = `Analyze the business "${businessName}" located at or near "${address}". 
  Search the web for their customer reviews, SEO presence, website quality, and overall online reputation. 
  Calculate an investment Risk Score from 0 to 100 (0 = very low risk/excellent reputation, 100 = very high risk/poor or no reputation).
  Consider factors like: lack of online presence (high risk), bad reviews (high risk), strong SEO and positive reviews (low risk).`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      tools: [{ googleSearch: {} }],
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER, description: "Risk score from 0 to 100" },
          level: { type: Type.STRING, description: "Risk level: 'Low', 'Medium', or 'High'" },
          reasoning: { type: Type.STRING, description: "Explanation of the score based on reviews and SEO presence" }
        },
        required: ["score", "level", "reasoning"]
      }
    }
  });

  try {
    return JSON.parse(response.text || '{}');
  } catch (e) {
    console.error("Failed to parse risk analysis", e);
    return { score: 50, level: 'Medium', reasoning: 'Failed to analyze risk.' };
  }
};

export const draftOutreachEmail = async (businessName: string, capital: number, context: string) => {
  const prompt = `Draft a professional, personalized email to the owner of ${businessName}. 
  I am a local investor with $${capital} available capital, interested in a potential partnership or investment.
  Here is some context about their business from Google Maps: ${context}.
  Please search the web for any recent news, their website, or public information about ${businessName} to make the email highly personalized and relevant.
  Keep it concise, respectful, and focused on mutual growth. Do not sound spammy.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      tools: [{ googleSearch: {} }]
    }
  });

  return response.text || '';
};

export const generateInvestmentContract = async (
  businessName: string, 
  capital: number, 
  lat: number, 
  lng: number, 
  investorName: string
) => {
  const prompt = `Draft an authentic legal investment and divestment contract between Investor (${investorName}) and Business Owner (${businessName}) for an investment of $${capital}. 
  Use the Google Search tool to determine the jurisdiction based on coordinates (Latitude: ${lat}, Longitude: ${lng}) and include standard clauses for that country/state to protect the investor's capital. 
  The contract must include:
  1. Investment amount and terms.
  2. Prerequisites and obligations for the business owner.
  3. Divestment terms and conditions.
  4. Capital protection clauses insured by the local country law on investment.
  Output ONLY the contract text in markdown format. Make it look like a professional legal document.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-pro-preview',
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      tools: [{ googleSearch: {} }]
    }
  });

  return response.text || '';
};

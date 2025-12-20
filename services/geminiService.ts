
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import type { LocationAnalysisResult, CityHealthSnapshot, MedicineAnalysis, MedicalData, SaleRecord, ForecastResult } from "../types";

/**
 * MEDIZEN GEMINI CLINICAL INTELLIGENCE
 */

const getAiClient = (): GoogleGenAI => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const getConversationalResponse = async (query: string, context: string = ""): Promise<string> => {
  try {
    const ai = getAiClient();
    const prompt = `
      You are the MediZen Voice Assistant.
      User Context: ${context}
      User Query: "${query}"

      Instructions:
      1. Provide a concise, professional, and helpful response suitable for being read aloud.
      2. Keep responses short (max 2-3 sentences).
      3. Do not use complex markdown, lists, or tables.
      4. If the query is medical, provide general information and always advise consulting a professional.
      5. If the query is about the app, explain its features (Scanner, Globe, Inventory).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "I'm sorry, I couldn't process that request.";
  } catch (error) {
    console.error("Conversational AI Error:", error);
    return "The clinical intelligence gateway is experiencing high latency.";
  }
};

export const fetchGenericAlternatives = async (medicineName: string, genericName: string): Promise<any[]> => {
  try {
    const ai = getAiClient();
    const prompt = `
      Act as a clinical pharmacologist.
      The user is looking for alternatives to "${medicineName}" (Generic: ${genericName}).
      List 6-8 popular bio-equivalent brand names from major global and local pharmaceutical companies 
      (e.g., GSK, Pfizer, Abbott, Cipla, Sun Pharma, Dr. Reddy's).
      
      Return a STRICT JSON array of objects:
      {
        "brand": string,
        "manufacturer": string,
        "country_origin": string,
        "efficacy_rating": number (1-5),
        "typical_price_range": string
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);
  } catch (error) {
    console.error("Generic Alternatives Error:", error);
    return [];
  }
};

export const chatWithInventory = async (query: string, inventory: any[]): Promise<string> => {
  try {
    const ai = getAiClient();
    
    const inventoryContext = inventory.map(item => ({
      name: item.medicine_name,
      qty: item.quantity,
      batch: item.batch_no,
      price: item.final_price,
      expiry: item.expiry_date,
      category: item.category
    }));

    const prompt = `
      You are the MediZen Clinical Inventory Assistant. 
      Current Real-time Inventory Data:
      ${JSON.stringify(inventoryContext)}

      User Query: "${query}"

      Instructions:
      1. Use the provided inventory data to answer precisely.
      2. If asked about stock, give exact quantities and batch numbers if relevant.
      3. If asked for insights, identify low stock (below 30 units), near-expiry items, or suggest reorders.
      4. Be professional, clinical, and concise.
      5. If the item is not in the data, state clearly that it is not in the current registry.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "I'm sorry, I couldn't process that inventory request.";
  } catch (error) {
    console.error("Inventory Chat Error:", error);
    return "The clinical intelligence gateway is currently experiencing latency. Please try again.";
  }
};

export const generateSyntheticMedicalData = async (): Promise<any[]> => {
  try {
    const ai = getAiClient();
    const prompt = `
      Generate a JSON array of 5 realistic synthetic patient records for a medical dashboard.
      Each object should have:
      - name (Full name)
      - condition (Medical condition, e.g., Hypertension, Type 2 Diabetes, Asthma)
      - status (Stable, Critical, Recovering)
      - lastVisit (Date string within last month)
      - nextAppointment (Date string within next month)
      - heartRate (number 60-100)
      
      Strict JSON format only. No markdown.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to seed DB:", e);
    return [];
  }
};

export const fetchMedicalGraph = async (term: string, context: string): Promise<MedicalData> => {
  try {
    const ai = getAiClient();
    
    const prompt = `
      Act as an advanced medical knowledge engine.
      The user is searching for: "${term}".
      Context: ${context}

      JSON Schema:
      {
        "category": "ANATOMY" | "MEDICINE" | "CONDITION",
        "integrity_score": number,
        "status": "string",
        "description": "string",
        "biometrics": [
           { "label": "string", "value": "string", "unit": "string" }
        ],
        "primary_section_title": "string",
        "primary_list": [
           { "name": "string", "details": "string" }
        ],
        "secondary_section_title": "string",
        "secondary_list": [
          { "name": "string", "type": "string", "purpose": "string" }
        ],
        "faqs": [
          { "question": "string", "answer": "string" }
        ],
        "related_topics": ["string", "string", "string", "string"],
        "youtube_queries": ["string", "string", "string"]
      }
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data received");
    return JSON.parse(text.trim()) as MedicalData;

  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      category: 'ANATOMY',
      integrity_score: 0,
      status: 'ERROR',
      biometrics: [],
      description: "Unable to retrieve data.",
      primary_section_title: "Error",
      primary_list: [],
      secondary_section_title: "Error",
      secondary_list: [],
      faqs: [],
      related_topics: [],
      youtube_queries: []
    };
  }
};

export const generateMedicalImage = async (description: string): Promise<string | null> => {
  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { text: `Create a professional, high-fidelity 3D medical illustration of: ${description}. Pure white background.` }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64EncodeString: string = part.inlineData.data;
        return `data:image/png;base64,${base64EncodeString}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    return null;
  }
};

export const analyzeMedicine = async (base64Image: string): Promise<MedicineAnalysis> => {
  try {
    const ai = getAiClient();
    const prompt = `Analyze this medicine image. Return STRICT JSON: { "name": string, "type": string, "usage": string, "mechanism_of_action": string, "warnings": [string], "youtube_queries": [string] }`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data received");
    return JSON.parse(text.trim()) as MedicineAnalysis;
  } catch (error) {
    console.error("Gemini Vision Error:", error);
    throw new Error("Failed to analyze medicine image.");
  }
};

export const analyzeLocationByCoordinates = async (
  lat: number, 
  lng: number, 
  language: string, 
  locationName?: string
): Promise<LocationAnalysisResult> => {
  const ai = getAiClient();
  const prompt = `
    Analyze geographical health data at Lat: ${lat}, Lng: ${lng} (${locationName || 'Unknown'}). 
    Language: ${language}. 
    Return a STRICT JSON object following the LocationAnalysisResult interface:
    {
      "locationName": string,
      "description": string,
      "healthRisks": string[],
      "recommendedMedicines": string[],
      "localFacilities": [{"name": string, "type": string}],
      "manufacturing": {"overview": string, "local_production": string[], "major_imports": string[]},
      "disease_distribution": [{"name": string, "percentage": number, "color": string}],
      "access_stats": [{"label": string, "percentage": number}]
    }
  `;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const text = response.text;
    if (!text) throw new Error("No data");
    return JSON.parse(text.trim()) as LocationAnalysisResult;
  } catch (error) {
    console.error("Location Analysis Error:", error);
    throw error;
  }
};

export const geocodeLocation = async (query: string): Promise<{ lat: number; lng: number; foundLocationName: string }> => {
  const ai = getAiClient();
  const prompt = `Return lat/lng for: "${query}". Return STRICT JSON: { "lat": number, "lng": number, "foundLocationName": "Official Name" }`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const text = response.text;
    if (!text) throw new Error("No data");
    return JSON.parse(text.trim());
  } catch (error) {
    console.error("Geocode Error:", error);
    throw error;
  }
};

export const getCityHealthSnapshot = async (cityName: string, country: string, language: string): Promise<CityHealthSnapshot> => {
  const ai = getAiClient();
  const prompt = `Health snapshot for ${cityName}, ${country}. JSON only.`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });
    const text = response.text;
    if (!text) throw new Error("No data");
    return JSON.parse(text.trim());
  } catch (error) {
    console.error("City Snapshot Error:", error);
    throw error;
  }
};

export const getDemandForecast = async (sales: SaleRecord[]): Promise<ForecastResult> => {
  try {
    const ai = getAiClient();
    const today = new Date();
    const prompt = `
      Act as an Elite Pharmaceutical Supply Chain Analyst.
      Analyze the provided sales history for SEASONAL TRENDS and CATEGORY SURGES.
      
      Sales Data Input: ${JSON.stringify(sales.slice(0, 100))}
      Current Reference Date: ${today.toDateString()}

      Tasks:
      1. Analyze 'sale_date' to find cyclical monthly peaks for specific medicine categories (e.g. Antihistamines peaking in spring/summer months, Cold meds in winter).
      2. Identify HIGH-VELOCITY medicines entering their peak season.
      3. Suggest 'SEASONAL_STOCKUP' for items historically in high demand during the upcoming weeks.

      Required JSON Schema:
      {
        "intelligence_briefing": "string (Summary of seasonal surges and categories)",
        "demand_curve": [
          { "period": "string", "actual": number, "predicted": number }
        ],
        "profit_optimization": [],
        "top_recommendations": [
          {
            "name": "string",
            "action": "string (SEASONAL_STOCKUP | CRITICAL_REPLENISH | STEADY_REORDER)",
            "projected_demand_growth": number,
            "confidence": number,
            "reason": "string (Explain the seasonal or velocity logic)",
            "reorder_qty": number,
            "is_seasonal": boolean
          }
        ],
        "price_alerts": [],
        "seasonal_insights": [
          {
            "category": "string (e.g. Respiratory, Dermatology)",
            "peak_month": "string",
            "peak_week": "string",
            "surge_percentage": number,
            "recommended_stock_multiplier": number,
            "reason": "string"
          }
        ]
      }

      STRICT JSON FORMAT ONLY. NO MARKDOWN.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No forecast data received");
    return JSON.parse(text.trim()) as ForecastResult;
  } catch (error) {
    console.error("Neural Forecasting Error:", error);
    return {
      intelligence_briefing: "Recalibrating seasonal sensors...",
      demand_curve: [],
      profit_optimization: [],
      top_recommendations: []
    };
  }
};

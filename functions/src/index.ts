import { VertexAI } from '@google-cloud/vertexai';
import { onRequest } from 'firebase-functions/v2/https';

/**
 * 1. Initialize Vertex AI. 
 * Using 'us-central1' for the AI endpoint ensures the highest availability 
 * while your functions run in 'europe-west1'.
 */
const vertex_ai = new VertexAI({
    project: 'brookspeed-local', 
    location: 'us-central1' 
});

// Updated to Gemini 2.0 Flash for 2026 stability and performance
const generativeModel = vertex_ai.getGenerativeModel({
    model: 'gemini-2.0-flash-001',
});

/**
 * 2. generateServicePackageName (Powering "Smart Create")
 * This function handles the intelligence behind generating job names 
 * and structures from raw user input like "annual service and MOT".
 */
export const generateServicePackageName = onRequest({ 
    region: 'europe-west1', 
    cpu: 1,                 
    memory: '512MiB',
    invoker: 'public',
    timeoutSeconds: 60 
}, async (req, res) => {
    // Standard CORS headers for cross-origin workstation access
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        res.status(204).send('');
        return;
    }

    try {
        const data = req.body;
        const descriptions = data.lineItems 
            ? data.lineItems.map((item: any) => item.description || 'Service').join(', ') 
            : 'Standard Maintenance';

        const vehicle = `${data.vehicleMake || ''} ${data.vehicleModel || ''}`.trim() || 'Vehicle';

        const prompt = `Task: Create a premium automotive service package name.
Vehicle: ${vehicle}
Included Services: ${descriptions}
Requirement: Return ONLY the catchy name (3-5 words max). No quotes.`;

        const result = await generativeModel.generateContent(prompt);
        const candidate = result.response.candidates?.[0];
        
        let textResponse = "Executive Care Package";
        if (candidate && candidate.content?.parts?.[0]?.text) {
            textResponse = candidate.content.parts[0].text.trim();
        }

        // Return a structured JSON to satisfy frontend parsing logic
        res.status(200).json({ 
            packageName: textResponse,
            name: textResponse,
            success: true
        });
    } catch (error: any) {
        console.error("SMART_CREATE_ERROR:", error);
        res.status(500).json({ 
            error: "Internal AI Error", 
            message: error.message,
            success: false 
        });
    }
});

/**
 * 3. assistantChat (Powering "Technical Assistant")
 * This function provides the chat interface for technical questions.
 * It uses the startChat method for multi-turn conversation support.
 */
export const assistantChat = onRequest({
    region: 'europe-west1',
    cpu: 1,
    memory: '512MiB',
    invoker: 'public',
    timeoutSeconds: 60
}, async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        res.status(204).send('');
        return;
    }

    try {
        const { message, history } = req.body;
        
        // Sanitize history to ensure it matches the required format: { role: string, parts: [{ text: string }] }
        // Vertex AI is very strict about the 'model' vs 'user' roles.
        const sanitizedHistory = Array.isArray(history) ? history.map((item: any) => ({
            role: item.role === 'assistant' ? 'model' : 'user',
            parts: Array.isArray(item.parts) ? item.parts : [{ text: item.content || item.text || "" }]
        })) : [];

        const chat = generativeModel.startChat({
            history: sanitizedHistory,
            systemInstruction: 'You are an automotive technical assistant. Your responses will be displayed in a simple text area that supports some HTML. To ensure readability, follow these rules strictly: 1. Use <b> for bold text. 2. Use <br> for line breaks. 3. Do NOT use any other HTML tags. No <p>, <ul>, <ol>, <li>, <html>, <body>, etc. 4. Do not use Markdown. 5. Respond only with the formatted text, without any preamble.',
        });

        const result = await chat.sendMessage(message || "Hello");
        const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "I'm sorry, I couldn't process that.";

        res.status(200).json({
            text: responseText,
            success: true
        });
    } catch (error: any) {
        // Log the actual error object to the console for debugging
        console.error("ASSISTANT_CHAT_DETAILED_ERROR:", error);
        
        res.status(500).json({
            success: false,
            error: "Assistant failed to respond",
            message: error.message || "Unknown error occurred"
        });
    }
});

/**
 * 4. parseJobRequest (Supplementary Smart Create Helper)
 * Used for deep analysis of raw text to extract vehicle details and checklists.
 */
export const parseJobRequest = onRequest({
    region: 'europe-west1',
    cpu: 1,
    memory: '1GiB', 
    invoker: 'public',
    timeoutSeconds: 120
}, async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        res.status(204).send('');
        return;
    }

    try {
        const data = req.body;
        
        const prompt = `Analyze this automotive service request: "${data.rawText || 'Routine checkup'}"
        Extract vehicle details and a list of specific service line items.
        Return as a structured JSON object including 'make', 'model', and 'lineItems' array.`;

        const result = await generativeModel.generateContent(prompt);
        const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        
        res.status(200).json({
            success: true,
            message: "Job request parsed successfully",
            parsedData: responseText 
        });

    } catch (error: any) {
        console.error("PARSE_JOB_ERROR:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

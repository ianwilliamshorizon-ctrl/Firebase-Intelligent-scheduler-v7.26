import { VertexAI } from '@google-cloud/vertexai';
import { onRequest } from 'firebase-functions/v2/https';

const vertex_ai = new VertexAI({
    project: 'intelligent-v726-4242822-8f679',
    location: 'us-central1'
});

const generativeModel = vertex_ai.getGenerativeModel({
    model: 'gemini-2.0-flash-001',
});

export const generateServicePackageName = onRequest({ 
    region: 'europe-west1',
    cpu: 1,
    memory: '512MiB',
    invoker: 'public',
    timeoutSeconds: 60
}, async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');

    if (req.method === 'OPTIONS') {
        res.set('Access-Control-Allow-Methods', 'POST');
        res.set('Access-Control-Allow-Headers', 'Content-Type');
        res.set('Access-Control-Max-Age', '3600');
        res.status(204).send('');
        return;
    }

    try {
        const data = req.body;
        console.log("Processing request for vehicle:", data.vehicleMake, data.vehicleModel);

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
        
        if (!candidate || !candidate.content?.parts?.[0]?.text) {
            console.warn("AI returned no content. Using fallback. Result:", JSON.stringify(result));
            res.status(200).json({ packageName: "Executive Care Package" });
            return;
        }

        const textResponse = candidate.content.parts[0].text.trim();
        
        res.status(200).json({ packageName: textResponse });

    } catch (error: any) {
        console.error("DETAILED_ERROR:", error.stack || error.message || error);
        
        res.status(500).json({ 
            error: "Internal AI Error", 
            message: "The AI model failed to generate a package name." 
        });
    }
});

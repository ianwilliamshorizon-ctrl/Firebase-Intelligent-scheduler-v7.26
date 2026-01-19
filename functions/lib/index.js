"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateServicePackageName = void 0;
const vertexai_1 = require("@google-cloud/vertexai");
const https_1 = require("firebase-functions/v2/https");
const vertex_ai = new vertexai_1.VertexAI({
    project: 'intelligent-v726-4242822-8f679',
    location: 'us-central1'
});
const generativeModel = vertex_ai.getGenerativeModel({
    model: 'gemini-2.0-flash-001',
});
exports.generateServicePackageName = (0, https_1.onRequest)({
    region: 'europe-west1',
    cpu: 1,
    memory: '512MiB',
    invoker: 'public',
    timeoutSeconds: 60
}, async (req, res) => {
    var _a, _b, _c, _d;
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
            ? data.lineItems.map((item) => item.description || 'Service').join(', ')
            : 'Standard Maintenance';
        const vehicle = `${data.vehicleMake || ''} ${data.vehicleModel || ''}`.trim() || 'Vehicle';
        const prompt = `Task: Create a premium automotive service package name.
Vehicle: ${vehicle}
Included Services: ${descriptions}
Requirement: Return ONLY the catchy name (3-5 words max). No quotes.`;
        const result = await generativeModel.generateContent(prompt);
        const candidate = (_a = result.response.candidates) === null || _a === void 0 ? void 0 : _a[0];
        if (!candidate || !((_d = (_c = (_b = candidate.content) === null || _b === void 0 ? void 0 : _b.parts) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.text)) {
            console.warn("AI returned no content. Using fallback. Result:", JSON.stringify(result));
            res.status(200).json({ packageName: "Executive Care Package" });
            return;
        }
        const textResponse = candidate.content.parts[0].text.trim();
        res.status(200).json({ packageName: textResponse });
    }
    catch (error) {
        console.error("DETAILED_ERROR:", error.stack || error.message || error);
        res.status(500).json({
            error: "Internal AI Error",
            message: "The AI model failed to generate a package name."
        });
    }
});
//# sourceMappingURL=index.js.map
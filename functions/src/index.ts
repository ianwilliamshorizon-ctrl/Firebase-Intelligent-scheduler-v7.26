
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { onRequest } from "firebase-functions/v2/https";
import { VertexAI } from "@google-cloud/vertexai";
import { exec } from "child_process";

// Initialize Firebase Admin SDK
initializeApp();
const db = getFirestore();

// --- Interfaces for type safety ---
interface Vehicle {
    id: string;
    make: string;
    model: string;
    registration: string;
    businessEntityId: string;
}

interface ServicePackage {
    id: string;
    name: string;
    description: string;
    totalPrice: number;
    businessEntityId: string;
}

// Initialize Vertex AI
const vertex_ai = new VertexAI({ project: "brookspeed-local", location: "us-central1" });
const generativeModel = vertex_ai.getGenerativeModel({
    model: "gemini-1.0-pro-001",
});

const handleCors = (req: any, res: any) => {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
        res.status(204).send("");
        return true;
    }
    return false;
};

export const updateSoftware = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;

    const { branch } = req.body;
    if (!branch || (branch !== 'uat' && branch !== 'production')) {
        res.status(400).json({ success: false, message: "Invalid branch specified." });
        return;
    }

    exec(`git pull origin ${branch}`, (error, stdout, stderr) => {
        if (error) {
            console.error(`exec error: ${error}`);
            res.status(500).json({ success: false, message: stderr });
            return;
        }
        res.status(200).json({ success: true, message: stdout });
    });
});

export const smartCreateOrchestrator = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;

    try {
        const { rawText, businessEntityId } = req.body;

        // 1. Parse for Registration and Keywords
        const regPlates = rawText.match(/[A-Z0-9]{2,8}/g) || [];
        const keywords = rawText.toLowerCase().split(/\s+/);

        let vehicleMatch: Vehicle | null = null;
        if (regPlates.length > 0) {
            const vehiclesSnapshot = await db.collection("vehicles")
                .where("businessEntityId", "==", businessEntityId)
                .where("registration", "in", regPlates)
                .limit(1)
                .get();
            if (!vehiclesSnapshot.empty) {
                const doc = vehiclesSnapshot.docs[0];
                const data = doc.data();
                vehicleMatch = {
                    id: doc.id,
                    make: data.make,
                    model: data.model,
                    registration: data.registration,
                    businessEntityId: data.businessEntityId
                };
            }
        }

        // 2. Find Best Service Package
        const servicePackagesSnapshot = await db.collection("servicePackages")
            .where("businessEntityId", "==", businessEntityId)
            .get();

        let bestPackageMatch: ServicePackage | null = null;
        let highestScore = 0;

        servicePackagesSnapshot.forEach(doc => {
            const data = doc.data();
            const servicePackage: ServicePackage = {
                id: doc.id,
                name: data.name,
                description: data.description,
                totalPrice: data.totalPrice,
                businessEntityId: data.businessEntityId
            };

            const nameKeywords = servicePackage.name?.toLowerCase().split(/\s+/) || [];
            const descriptionKeywords = servicePackage.description?.toLowerCase().split(/\s+/) || [];
            const allKeywords = [...nameKeywords, ...descriptionKeywords];

            const score = keywords.reduce((acc: number, keyword: string) => allKeywords.includes(keyword) ? acc + 1 : acc, 0);

            if (score > highestScore) {
                highestScore = score;
                bestPackageMatch = servicePackage;
            }
        });

        // 3. Decide and Respond
        if (vehicleMatch && bestPackageMatch) {
            // Strong match found, return data
            res.status(200).json({
                success: true,
                matchType: "database",
                vehicle: vehicleMatch,
                servicePackage: bestPackageMatch,
                message: "Strong match found in database.",
            });
        } else {
            // Fallback to AI
            const { availableParts, servicePackages, laborRate } = req.body; // Assuming these are passed for AI
            const prompt = `
            You are an expert automotive service advisor.
            Your task is to generate a detailed estimate from a customer\'s request.
            Input:
            1. Customer Request: \"${rawText}\"
            2. Vehicle: ${vehicleMatch ? `${vehicleMatch.make} ${vehicleMatch.model}` : 'Not specified'}
            3. Labor Rate: $${laborRate}/hour
            4. Available Packages: ${JSON.stringify(servicePackages)}
            5. Available Parts: ${JSON.stringify(availableParts)}
            Instructions:
            - Analyze the request.
            - Identify main services and optional extras.
            - Use ONLY the provided parts and packages.
            - For labor, set isLabor to true and quantity in hours.
            - Return a single, valid JSON object: { "mainItems": [], "optionalExtras": [], "suggestedNotes": "" }
            - Do not invent parts or packages. If a part isn\'t available, mention it in the notes.
            - Return ONLY the JSON object.
            `;

            const result = await generativeModel.generateContent(prompt);
            const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

            res.status(200).json({
                success: true,
                matchType: "ai",
                estimate: JSON.parse(responseText),
                vehicle: vehicleMatch, // Return vehicle if found, even if package wasn\'t
                message: "No direct match found. AI-generated estimate provided.",
            });
        }

    } catch (error: any) {
        console.error("SMART_CREATE_ORCHESTRATOR_ERROR:", error);
        res.status(500).json({ success: false, error: "Orchestrator failed", message: error.message });
    }
});


export const generateServicePackageName = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    try {
        const { lineItems, vehicleMake, vehicleModel } = req.body;
        const descriptions = lineItems?.map((item: any) => item.description || "Service").join(", ") || "Standard Maintenance";
        const vehicle = `${vehicleMake || ""} ${vehicleModel || ""}`.trim() || "Vehicle";
        const prompt = `Task: Create a premium automotive service package name.\nVehicle: ${vehicle}\nIncluded Services: ${descriptions}\nRequirement: Return ONLY the catchy name (3-5 words max). No quotes.`;
        
        const result = await generativeModel.generateContent(prompt);
        const textResponse = result.response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Executive Care Package";
        
        res.status(200).json({ packageName: textResponse, name: textResponse, success: true });
    } catch (error: any) {
        console.error("SMART_CREATE_ERROR:", error);
        res.status(500).json({ error: "Internal AI Error", message: error.message, success: false });
    }
});

export const assistantChat = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    try {
        const { message, history } = req.body;
        const sanitizedHistory = (history || []).map((item: any) => ({
            role: item.role === "assistant" ? "model" : "user",
            parts: [{ text: item.content || "" }]
        }));

        const chat = generativeModel.startChat({
            history: sanitizedHistory,
            systemInstruction: "You are an automotive technical assistant. Use <b> for bold and <br> for line breaks. Do not use other HTML or Markdown.",
        });

        const result = await chat.sendMessage(message || "Hello");
        const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "I\'m sorry, I couldn\'t process that.";
        
        res.status(200).json({ text: responseText, success: true });
    } catch (error: any) {
        console.error("ASSISTANT_CHAT_ERROR:", error);
        res.status(500).json({ success: false, error: "Assistant failed to respond", message: error.message });
    }
});

export const parseJobRequest = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    try {
        const { rawText } = req.body;
        const prompt = `Analyze this automotive service request: \"${rawText || "Routine checkup"}\"\n        Extract vehicle details and a list of specific service line items.\n        Return as a structured JSON object including 'make', 'model', and 'lineItems' array.`;

        const result = await generativeModel.generateContent(prompt);
        const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        
        res.status(200).json({ success: true, parsedData: JSON.parse(responseText) });
    } catch (error: any) {
        console.error("PARSE_JOB_ERROR:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

export const generateEstimateFromDescription = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    try {
        const { rawText, vehicle, availableParts, servicePackages, laborRate } = req.body;
        const partsCatalog = JSON.stringify(availableParts.map((p: { partNumber: any; description: any; salePrice: any; }) => ({ partNumber: p.partNumber, description: p.description, salePrice: p.salePrice })));
        const packagesCatalog = JSON.stringify(servicePackages.map((p: { name: any; description: any; totalPrice: any; }) => ({ name: p.name, description: p.description, totalPrice: p.totalPrice })));

        const prompt = `
            You are an expert automotive service advisor.
            Your task is to generate a detailed estimate from a customer\'s request.
            Input:
            1. Customer Request: \"${rawText}\"
            2. Vehicle: ${vehicle.make} ${vehicle.model}
            3. Labor Rate: $${laborRate}/hour
            4. Available Packages: ${packagesCatalog}
            5. Available Parts: ${partsCatalog}
            Instructions:
            - Analyze the request.
            - Identify main services and optional extras.
            - Use ONLY the provided parts and packages.
            - For labor, set isLabor to true and quantity in hours.
            - Return a single, valid JSON object: { "mainItems": [], "optionalExtras": [], "suggestedNotes": "" }
            - Do not invent parts or packages. If a part isn\'t available, mention it in the notes.
            - Return ONLY the JSON object.
        `;

        const result = await generativeModel.generateContent(prompt);
        const responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        
        res.status(200).json(JSON.parse(responseText));
    } catch (error: any) {
        console.error("GENERATE_ESTIMATE_ERROR:", error);
        res.status(500).json({ success: false, error: "Failed to generate estimate", message: error.message });
    }
});

// --- Batch Import Functions ---

const batchImport = async (collectionName: string, items: any[], businessEntityId: string, res: any) => {
    if (!businessEntityId || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, message: "Missing businessEntityId or items." });
    }

    try {
        const batch = db.batch();
        let count = 0;
        items.forEach(item => {
            const docRef = db.collection(collectionName).doc();
            batch.set(docRef, { ...item, businessEntityId });
            count++;
        });

        await batch.commit();
        res.status(200).json({ success: true, message: `Successfully imported ${count} documents into ${collectionName}.` });
    } catch (error: any) {
        console.error(`BATCH_IMPORT_ERROR (${collectionName}):`, error);
        res.status(500).json({ success: false, message: `Failed to import documents: ${error.message}` });
    }
};

export const batchImportJobs = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    const { items, businessEntityId } = req.body;
    await batchImport("jobs", items, businessEntityId, res);
});

export const batchImportInvoices = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    const { items, businessEntityId } = req.body;
    await batchImport("invoices", items, businessEntityId, res);
});

export const batchImportParts = onRequest({ region: "europe-west1", invoker: "public" }, async (req, res) => {
    if (handleCors(req, res)) return;
    const { items, businessEntityId } = req.body;
    await batchImport("parts", items, businessEntityId, res);
});

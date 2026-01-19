
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import * as cors from "cors";
import { VertexAI } from "@google-cloud/vertexai";

admin.initializeApp();

const corsHandler = cors({ origin: true });

// Ensure the project ID is available
const project = process.env.GCLOUD_PROJECT;
if (!project) {
    throw new Error("GCLOUD_PROJECT environment variable not set");
}

const vertexAI = new VertexAI({ 
    project: project, 
    location: 'europe-west1' 
});

const generativeModel = vertexAI.getGenerativeModel({
    model: 'gemini-pro',
    generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.2,
        topP: 0.95,
    },
});

export const generateServicePackageName = functions.region('europe-west1').https.onRequest((request, response) => {
    corsHandler(request, response, async () => {

        const { lineItems, vehicleMake, vehicleModel } = request.body;
        if (!lineItems || !vehicleMake || !vehicleModel) {
            functions.logger.error("Request body missing required fields.", request.body);
            response.status(400).send({
                error: 'The request must include "lineItems", "vehicleMake", and "vehicleModel".'
            });
            return;
        }

        const workItems = lineItems
            .map((item: any) => {
                if (item.isLabor) {
                    return `Labor: ${item.description} (Qty: ${item.quantity})`;
                }
                const partId = item.partNumber ? `(${item.partNumber})` : '';
                return `Part: ${item.description} ${partId} (Qty: ${item.quantity})`;
            })
            .join('\n');

        const prompt = `
          You are an expert automotive service advisor.
          Based on the following vehicle and work items, generate a concise service package name and a brief one-sentence description.

          The package name MUST be in the format: '${vehicleMake} ${vehicleModel} [Main Job]'.
          For example, if the items are for a front brake job, the name must be '${vehicleMake} ${vehicleModel} Front Brake Replacement'.

          Vehicle: ${vehicleMake} ${vehicleModel}
          Work Items:
          ${workItems}

          Return ONLY a single, valid JSON object with two keys: "name" and "description". Do not include any other text or markdown formatting.
        `;

        try {
            functions.logger.info("Sending prompt to Vertex AI", { prompt });

            const aiRequest = {
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
            };
            
            const result = await generativeModel.generateContent(aiRequest);
            
            if (!result || !result.response || !result.response.candidates || result.response.candidates.length === 0) {
                throw new Error("Vertex AI returned an invalid or empty response.");
            }

            const jsonText = result.response.candidates[0].content.parts[0].text;
            if (!jsonText) {
                throw new Error("Vertex AI returned a candidate with no text.");
            }

            functions.logger.info("Received raw response", { jsonText });

            const parsedResult = JSON.parse(jsonText.replace(/```json\n?/, '').replace(/```$/, ''));
            
            if (typeof parsedResult.name !== 'string' || typeof parsedResult.description !== 'string') {
                throw new Error('AI returned an invalid data structure.');
            }

            functions.logger.info("Successfully parsed response", { parsedResult });
            response.status(200).send(parsedResult);

        } catch (error) {
            functions.logger.error("Error in function execution:", error);
            response.status(500).send({ 
                error: "An internal error occurred while communicating with the AI service.",
                details: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    });
});

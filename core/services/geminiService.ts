import { getFunctions } from 'firebase/functions';
import { EstimateLineItem, Part, ServicePackage } from '../../types';

const functions = getFunctions();

const PROJECT_ID = 'intelligent-v726-4242822-8f679';
const REGION = 'europe-west1';

// Determines the correct backend URL based on the environment (local emulator vs. deployed).
const getBaseUrl = () => {
   const host = window.location.hostname;
   if (host.includes('localhost') || host.includes('127.0.0.1')) {
       return `http://127.0.0.1:5001/${PROJECT_ID}/${REGION}`;
   } else {
       return `https://${REGION}-${PROJECT_ID}.cloudfunctions.net`;
   }
};

/**
 * A generic helper function to call a Firebase Function with a given payload.
 * @param functionName The name of the function to call.
 * @param payload The data to send to the function.
 * @returns The JSON response from the function.
 */
const callFirebaseFunction = async (functionName: string, payload: object): Promise<any> => {
    const functionUrl = `${getBaseUrl()}/${functionName}`;
    try {
        console.log(`--- Calling HTTPS Function: ${functionName} at ${functionUrl} ---`);
        
        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Could not parse error JSON.' }));
            throw new Error(`Function '${functionName}' returned an error: ${response.status} ${response.statusText}. Details: ${errorData.error}`);
        }

        const data = await response.json();
        console.log(`--- Received Response from ${functionName} ---`, data);
        return data;

    } catch (error) {
        console.error(`Error calling function '${functionName}':`, error);
        throw error; // Re-throw to be handled by the calling component
    }
};

/**
 * Calls the backend to generate a customer-friendly name and description for a service package.
 */
export const generateServicePackageName = async (
    lineItems: EstimateLineItem[],
    vehicleMake: string,
    vehicleModel: string
): Promise<{ packageName: string }> => {
    const data = await callFirebaseFunction('generateServicePackageName', { lineItems, vehicleMake, vehicleModel });
    if (typeof data.packageName !== 'string') {
        throw new Error('Backend function returned an invalid data structure for service package name.');
    }
    return data;
};

/**
 * Parses a natural language request to create a structured job object.
 */
export const parseJobRequest = async (
    request: string, 
    servicePackages: ServicePackage[], 
    contextDate: string, 
    vehicle?: { make: string, model: string }
): Promise<any> => {
    return callFirebaseFunction('parseJobRequest', { request, servicePackages, contextDate, vehicle });
};

/**
 * Generates a structured estimate from a natural language description of work.
 */
export const generateEstimateFromDescription = async (
    description: string, 
    vehicle: { make: string, model: string }, 
    parts: Part[], 
    packages: ServicePackage[], 
    laborRate: number
): Promise<any> => {
    return callFirebaseFunction('generateEstimateFromDescription', { description, vehicle, parts, packages, laborRate });
};

/**
 * Creates a chat session with the AI assistant for conversational queries.
 * This implementation returns an object with a sendMessage method to manage the chat.
 */
export const createAssistantChat = () => {
    // We can hold chat history in memory for the session
    let history: any[] = []; 

    return {
        sendMessage: async (message: string) => {
            console.log(`--- Sending chat message... ---`);
            const response = await callFirebaseFunction('assistantChat', { message, history });
            
            // Update history with the latest exchange
            history = response.history || [];

            // The backend should return a text response and the updated history
            return {
                response: {
                    text: () => response.text || 'No response text from assistant.'
                }
            };
        }
    };
};


/**
 * Parses and summarizes a customer inquiry message.
 */
export const parseInquiryMessage = async (message: string): Promise<any> => { 
    return callFirebaseFunction('parseInquiryMessage', { message });
};

/**
 * Extracts a structured service package from unstructured text content.
 */
export const parseServicePackageFromContent = async (content: string): Promise<any> => { 
    return callFirebaseFunction('parseServicePackageFromContent', { content });
};

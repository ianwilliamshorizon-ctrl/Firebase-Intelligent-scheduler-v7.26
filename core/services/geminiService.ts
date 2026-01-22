import { getFunctions } from 'firebase/functions';
import { EstimateLineItem, Part, ServicePackage } from '../../types';
import { firebaseConfig } from '../config/firebaseConfig'; // Import the dynamic config

const functions = getFunctions();

// Use the projectId from the dynamically loaded config
const PROJECT_ID = firebaseConfig.projectId;
const REGION = 'europe-west1';

const getBaseUrl = () => {
   const host = window.location.hostname;
   // If it's a dev environment (localhost or cloud workstation), use the local emulator URL.
   if (host.includes('localhost') || host.includes('127.0.0.1') || host.includes('cloudworkstations.dev')) {
       return `http://127.0.0.1:5001/${PROJECT_ID}/${REGION}`;
   } else {
       // Otherwise, use the live function URL.
       return `https://${REGION}-${PROJECT_ID}.cloudfunctions.net`;
   }
};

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
        throw error;
    }
};

export const smartCreateOrchestrator = async (
    rawText: string, 
    businessEntityId: string, 
    availableParts: Part[], 
    servicePackages: ServicePackage[], 
    laborRate: number
): Promise<any> => {
    return callFirebaseFunction('smartCreateOrchestrator', { 
        rawText, 
        businessEntityId, 
        availableParts, 
        servicePackages, 
        laborRate 
    });
};

export const generateServicePackageName = async (lineItems: EstimateLineItem[], vehicleMake: string, vehicleModel: string): Promise<{ packageName: string }> => {
    const data = await callFirebaseFunction('generateServicePackageName', { lineItems, vehicleMake, vehicleModel });
    if (typeof data.packageName !== 'string') {
        throw new Error('Backend function returned an invalid data structure for service package name.');
    }
    return data;
};

export const parseJobRequest = async (request: string, servicePackages: ServicePackage[], contextDate: string, vehicle?: { make: string, model: string }): Promise<any> => {
    return callFirebaseFunction('parseJobRequest', { request, servicePackages, contextDate, vehicle });
};

export const generateEstimateFromDescription = async (description: string, vehicle: { make: string, model: string }, parts: Part[], packages: ServicePackage[], laborRate: number): Promise<any> => {
    return callFirebaseFunction('generateEstimateFromDescription', { description, vehicle, parts, packages, laborRate });
};

export const createAssistantChat = () => {
    let history: any[] = []; 
    return {
        sendMessage: async (message: string) => {
            const response = await callFirebaseFunction('assistantChat', { message, history });
            history = response.history || [];
            return {
                response: {
                    text: () => response.text || 'No response text from assistant.'
                }
            };
        }
    };
};

export const parseInquiryMessage = async (message: string): Promise<any> => { 
    return callFirebaseFunction('parseInquiryMessage', { message });
};

export const parseServicePackageFromContent = async (content: string): Promise<any> => { 
    return callFirebaseFunction('parseServicePackageFromContent', { content });
};

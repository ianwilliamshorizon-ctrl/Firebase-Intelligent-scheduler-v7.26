import { getFunctions } from 'firebase/functions';
import { EstimateLineItem } from '../../types';

const functions = getFunctions();

const PROJECT_ID = 'intelligent-v726-4242822-8f679';
const REGION = 'europe-west1';

const getBaseUrl = () => {
    const host = window.location.hostname;
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
        return `http://127.0.0.1:5001/${PROJECT_ID}/${REGION}`;
    } else {
        return `https://${REGION}-${PROJECT_ID}.cloudfunctions.net`;
    }
};

/**
 * Calls the backend Firebase Function to generate a service package name.
 */
export const generateServicePackageName = async (
    lineItems: EstimateLineItem[],
    vehicleMake: string,
    vehicleModel: string
): Promise<{ name: string; description: string }> => {
    
    const functionUrl = `${getBaseUrl()}/generateServicePackageName`;

    try {
        console.log("--- Calling HTTPS Function: generateServicePackageName ---");
        
        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                lineItems, 
                vehicleMake, 
                vehicleModel 
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Function returned an error: ${response.status} ${response.statusText}. Details: ${errorData.error}`);
        }

        const data = await response.json();
        console.log("--- Received Response from HTTPS Function ---", data);

        if (typeof data.name !== 'string' || typeof data.description !== 'string') {
            throw new Error('Backend function returned an invalid data structure.');
        }

        return data;

    } catch (error) {
        console.error("Error calling HTTPS Function:", error);
        return {
            name: `Service for ${vehicleMake} ${vehicleModel}`,
            description: 'An error occurred while generating a name.'
        };
    }
};


// --- Placeholder Functions ---

export const createAssistantChat = () => {
    console.warn('createAssistantChat not implemented.');
    return { sendMessage: async (msg: string) => console.log('mock message sent', msg) };
};

export const parseJobRequest = async (prompt: string): Promise<any> => {
    console.warn('parseJobRequest is a placeholder.');
    return { description: prompt };
};

export const parseSearchQuery = async (query: string): Promise<any> => {
    console.warn('parseSearchQuery is a placeholder.');
    const isReg = /[A-Z0-9]{1,7}/.test(query.toUpperCase());
    return { searchTerm: query, searchType: isReg ? 'vehicle' : 'customer' };
};

export const generateEstimateFromDescription = async (description: string): Promise<any> => {
    console.warn('generateEstimateFromDescription is a placeholder.');
    return { mainItems: [{ description, quantity: 1, isLabor: true }] };
};

export const parseInquiryMessage = async (message: string): Promise<any> => { 
    console.warn('parseInquiryMessage not migrated'); 
    return { summary: message }; 
};

export const parseServicePackageFromContent = async (content: string): Promise<any> => { 
    console.warn('parseServicePackageFromContent not migrated'); 
    return { name: 'Parsed Package' }; 
};


// This is a simple script to directly test the generateServicePackageName Firebase Function.

import fetch from 'node-fetch';

const functionUrl = 'https://europe-west1-intelligent-v726-4242822-8f679.cloudfunctions.net/generateServicePackageName';

const testData = {
    lineItems: [
        { description: 'Full Synthetic Oil 5L', quantity: 1, unitPrice: 75 },
        { description: 'Oil Filter', quantity: 1, unitPrice: 15 },
        { description: 'Labor for Oil Change', quantity: 1, unitPrice: 50 }
    ],
    vehicleMake: 'Ford',
    vehicleModel: 'Focus'
};

async function runTest() {
    console.log(`--- Sending test request to: ${functionUrl} ---`);
    console.log('--- Test Data: ---');
    console.log(JSON.stringify(testData, null, 2));

    try {
        const response = await fetch(functionUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testData)
        });

        const responseBody = await response.text();

        console.log(`\n--- Response Status: ${response.status} ${response.statusText} ---`);
        console.log('--- Response Body: ---');
        console.log(responseBody);

        if (response.ok) {
            console.log('\n--- Test PASSED: The function returned a successful response. ---');
        } else {
            console.error('\n--- Test FAILED: The function returned an error. ---');
        }

    } catch (error) {
        console.error('\n--- Test FAILED: An error occurred while making the request. ---');
        console.error(error);
    }
}

runTest();

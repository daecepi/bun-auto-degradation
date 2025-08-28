// A Node.js script to send 1000 POST requests in 30 seconds.
// 5 requests will be 'emergency' type, and 995 will be 'GEO' type.

// First, you need to install the 'axios' library if you haven't already.
// Open your terminal and run: npm install axios

const axios = require('axios');

// --- CONFIGURATION ---
const ENDPOINT_URL = 'http://127.0.0.1:3000/traffic-requests'; // <--- IMPORTANT: Change this to your actual endpoint
const TOTAL_REQUESTS = 1000;
const DURATION_SECONDS = 30;
const EMERGENCY_REQUEST_COUNT = 5;

// --- HELPER FUNCTIONS ---

/**
 * Generates a random string of a given length.
 * Used for creating random vehicle IDs.
 * @param {number} length - The desired length of the string.
 * @returns {string} A random alphanumeric string.
 */
const generateRandomString = (length) => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
};

/**
 * Generates a random floating-point number within a specified range.
 * @param {number} min - The minimum value.
 * @param {number} max - The maximum value.
 * @returns {number} A random float.
 */
const generateRandomFloat = (min, max) => {
    return Math.random() * (max - min) + min;
};

/**
 * Shuffles an array in place.
 * @param {Array} array - The array to shuffle.
 * @returns {Array} The shuffled array.
 */
const shuffleArray = (array) => {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]]; // Swap elements
    }
    return array;
};


// --- MAIN SCRIPT LOGIC ---

async function runLoadTest() {
    console.log(`Starting load test: ${TOTAL_REQUESTS} requests to ${ENDPOINT_URL} over ${DURATION_SECONDS} seconds.`);

    const requests = [];
    const locations = ["Main St & 1st Ave", "Oakwood Mall Parking Lot", "Highway 101, mile 42", "Elm Street Bridge", "Riverside Park"];

    // 1. Create the 5 'emergency' request bodies
    const emergencyuserIds = ["DADLAKZXHC1", "DADLAKZXHC2", "DADLAKZXHC3", "DADLAKZXHC4", "DADLAKZXHC5"];
    for (let i = 0; i < EMERGENCY_REQUEST_COUNT; i++) {
        const requestBody = {
            type: 'EMERGENCY',
            userId: emergencyuserIds[i],
            incidentType: 'Car crash',
            incidentDescription: locations[Math.floor(Math.random() * locations.length)],
            timestamp: new Date().toISOString()
        };
         requests.push(requestBody);
    }
    console.log(`${EMERGENCY_REQUEST_COUNT} 'emergency' request bodies created.`);

    // 2. Create the remaining 995 'GEO' request bodies
    const geoRequestCount = TOTAL_REQUESTS - EMERGENCY_REQUEST_COUNT;
    for (let i = 0; i < geoRequestCount; i++) {
        const requestBody = {
            type: 'GEOLOCATION',
            userId: generateRandomString(11), // Same size as the emergency IDs
            latitude: generateRandomFloat(-90, 90).toFixed(6),
            longitude: generateRandomFloat(-180, 180).toFixed(6),
            timestamp: new Date().toISOString()
        };
        requests.push(requestBody);
    }
    console.log(`${geoRequestCount} 'GEO' request bodies created.`);

    // 3. Shuffle the requests to ensure emergencies are sent at random times
    shuffleArray(requests);
    console.log('All request bodies have been shuffled.');

    // 4. Send the requests over the specified duration
    const interval = (DURATION_SECONDS * 1000) / TOTAL_REQUESTS;
    let successCount = 0;
    let errorCount = 0;

    console.log(`Sending a request approximately every ${interval.toFixed(2)} ms.`);

    const startTime = Date.now();
    console.log(`Load test started at: ${new Date(startTime).toLocaleTimeString()}`);
    for (let i = 0; i < requests.length; i++) {
        setTimeout(async () => {
            let tmpCount = i+1;
            const requestBody = requests[i];
            try {
                const startTime = Date.now();
                await axios.post(ENDPOINT_URL, {testNumber: tmpCount,...requestBody}, {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });
                const endTime = Date.now();
                successCount++;
                console.log(`Request ${i + 1}/${TOTAL_REQUESTS} | Type: ${requestBody.type} | Status: Success | Latency: ${endTime - startTime}ms`);
            } catch (error) {
                errorCount++;
                console.error(`Request ${i + 1}/${TOTAL_REQUESTS} | Type: ${requestBody.type} | Status: Error | Message: ${error.message}`);
            }

            // Log final summary when the last request is processed
            if (successCount + errorCount === TOTAL_REQUESTS) {
                const endTime = Date.now();
                console.log(`Test took: ${(endTime - startTime) / 1000} seconds\n--- Load Test Complete ---\nTotal Requests Sent: ${TOTAL_REQUESTS}\nSuccessful Requests: ${successCount}\n---------------`);
            }
        }, i * interval);
    }
    //console.log(`Load test will run for approximately ${DURATION_SECONDS} seconds.`, );
}

// Execute the main function
runLoadTest();

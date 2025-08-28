
require('dotenv').config();


// Closure to control register the error requests
const ErrorDegradationController = () => {
  let badRequestsCounter = 0;
  let lastMinute = new Date().getUTCMinutes();
  let operationLevel = 1; // 1 - normal, 2 - limited, 3 - minimum
  const registerErrorRequest = (time) => {
    const timeClone = new Date(time);
    const minute = timeClone.getUTCMinutes();
    if (minute !== lastMinute) {
      lastMinute = minute;
      let currentBadRequests = badRequestsCounter;
      badRequestsCounter = 0; // Reset counter for new minute

      // Check if same minute degradation should be applied
      if (currentBadRequests < 5) {
        operationLevel = 1; // Limited operation
      } else if (currentBadRequests < 10) {
        operationLevel = 2; // Minimum operation
      }else{
        operationLevel = 3; // Minimum operation
      }
    }else{
      badRequestsCounter++;
    }
  }

  const startMinuteDegradationControl = async () => {
    while(true){
      // Check every second if the minute has changed
      const now = new Date();
      const minute = now.getUTCMinutes();
      if (minute !== lastMinute) {
        const currentBadRequests = badRequestsCounter;
        lastMinute = minute;
        badRequestsCounter = 0; // Reset counter for new minute

        // Determine operation level based on bad requests
        if (currentBadRequests < 5) {
          operationLevel = 1; // Normal operation
        } else if (currentBadRequests < 10) {
          operationLevel = 2; // Limited operation
        } else {
          operationLevel = 3; // Minimum operation
        }
      }

      // Wait for 1 second before checking again
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  const getCurrentResponseLevel = () => {
    return operationLevel;
  }

  return {
    registerErrorRequest,
    getCurrentResponseLevel,
  };
}

const reponsesSuccess = {
  level1: "Ok",
  level2: "Ok, operation limited",
  level3: "Ok, operation at minimum"
}

const reponsesError = {
  level1: "Ok, but with error",
  level2: "Error, operation limited",
  level3: "In maintenance, please try later"
}


let DegrationController = undefined;

const main = ()=>{
  const controller = ErrorDegradationController();
  // controller.startMinuteDegradationControl();
  DegrationController = controller;
}


main();


const server = Bun.serve({
  port: 3000,
  async fetch(req) { // Note: the function is now async
    const url = new URL(req.url);

    // Endpoint for creating a user
    if (url.pathname === '/operate' && req.method === 'POST') {
      // console.log("Received POST request to /traffic-requests");

        try {
          // 1. Get the request body as JSON
          const body = await req.json();
        // console.log("Request Body:", body);

        // 2. Get a specific header
        // const authHeader = req.headers.get('Authorization');
        // console.log("Authorization Header:", authHeader);

        // Look for type property in the body
        if (!body.error && !body.timestamp) {
          return new Response(
            JSON.stringify({ error: "Missing 'error' or 'timestamp' property in request body" }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
          );
        }

        // Check that current request is error
        if (body.error) {
          controller.registerErrorRequest(new Date(body.timestamp));
        }

        // Based on the current operation level, and the there was an error in the request repond with payload
        const currentLevel = controller.getCurrentResponseLevel();
        
        const currentLevelResponse = body.error ? reponsesError[`level${currentLevel}`] : reponsesSuccess[`level${currentLevel}`];

        // 3. Send a success response
        return new Response(
          JSON.stringify({ message: currentLevelResponse }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        );

      } catch (error) {
        // Handle cases where the request body is not valid JSON
        return new Response(
          JSON.stringify({ error: "Invalid JSON format" }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }else if (url.pathname === '/health-check') {
      // Endpoint for health check
      return new Response(
        JSON.stringify({ status: "OK", message: "Server is running" }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Fallback for all other routes
    return new Response("Not Found", { status: 404 });
  },
});
console.log(`Bun server listening on http://localhost:${server.port}`);
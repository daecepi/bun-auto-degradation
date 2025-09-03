
require('dotenv').config();

import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { DegradationReponseManagerLevel1, DegradationReponseManagerLevel2, DegradationReponseManagerLevel3 } from "./DegradationManager/DegrationManagerFactory";

const ssmClient = new SSMClient({ region: "us-east-2" });


// Closure to control register the error requests
const ErrorDegradationController = () => {
  let badRequestsCounter = 0;
  let lastMinute = new Date().getUTCMinutes();
  let operationLevel = 1; // 1 - normal, 2 - limited, 3 - minimum
  const registerErrorRequest = (time) => {
    const timeClone = new Date(time);
    const minute = timeClone.getUTCMinutes();
    badRequestsCounter++;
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

        console.log(`Minute changed to ${minute} ${lastMinute}. Bad requests in last minute: ${currentBadRequests}: ${currentBadRequests < 5 ? '(Normal operation)' : currentBadRequests < 10 ? '(Limited operation)' : '(Minimum operation)'}`);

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
    return operationLevel === undefined ? 1 : operationLevel;
  }

  return {
    registerErrorRequest,
    startMinuteDegradationControl,
    getCurrentResponseLevel,
  };
}

// Pipelines execution
const ResponsePipelineManagerInstanceCarrier = {};

const reponsesSuccess = {
  level1: "Level 1: Ok",
  level2: "Level 2: Ok, operation limited",
  level3: "Level 3: Ok, operation at minimum"
}

const reponsesError = {
  level1: "Level 1: Ok, but with error",
  level2: "Level 2: Error, operation limited",
  level3: "Level 3: In maintenance, please try later"
}


let DegrationController = undefined;

const main = ()=>{
  //const controller = ErrorDegradationController();
  // controller.startMinuteDegradationControl();
  // DegrationController = controller;

  // Create the factories per level
  const factoryLevel1 = DegradationReponseManagerLevel1();
  const factoryLevel2 = DegradationReponseManagerLevel2();
  const factoryLevel3 = DegradationReponseManagerLevel3();

  // Store the instances in the carrier
  ResponsePipelineManagerInstanceCarrier.level1 = factoryLevel1;
  ResponsePipelineManagerInstanceCarrier.level2 = factoryLevel2;
  ResponsePipelineManagerInstanceCarrier.level3 = factoryLevel3;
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
        // if (body.error) {
        //   DegrationController.registerErrorRequest(new Date(body.timestamp));
        // }

        // Based on the current operation level, and the there was an error in the request repond with payload
        //const currentLevel = DegrationController.getCurrentResponseLevel();

        // Get current error level from the system manager
        const paramName = "/app/errorLevel"; // Replace with your parameter name

        try {
          const command = new GetParameterCommand({
            Name: paramName,
            WithDecryption: true, // Set to true if it's a SecureString
          });

          const response = await ssmClient.send(command);
          const currentLevel = response.Parameter.Value;
          console.log("Parameter value:", currentLevel);
          // return response.Parameter.Value;

              const currentLevelResponse = ResponsePipelineManagerInstanceCarrier[`level${currentLevel}`].handleRequest(body.error);

              // 3. Send a success response
              return new Response(
                JSON.stringify({ message: currentLevelResponse }),
                { status: body.error ? 500 : 200, headers: { 'Content-Type': 'application/json' } }
              );

        } catch (error) {
          console.error("Error fetching parameter:", error);
          throw new Error("Failed to fetch parameter");
        }


      } catch (error) {
        console.error("Error processing request:", error);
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
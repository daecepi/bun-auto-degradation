// Creates factory that can receive instances from 3 different levels
const DegradationReponseManagerLevel1 = () => {
    let responses = {
        success: "Level 1: Ok",
        error: "Level 1: Ok, but with error"
    };
  return {
    handleRequest: (isError) => {
      // Handle request for level 1
      return isError ? responses.error : responses.success;
    },
  };
};

const DegradationReponseManagerLevel2 = () => {
    let responses = {
        success: "Level 2: Ok, operation limited",
        error: "Level 2: Error, operation limited"
    };
  return {
    handleRequest: (isError) => {
      // Handle request for level 2
      return isError ? responses.error : responses.success;
    },
  };
};

const DegradationReponseManagerLevel3 = () => {
    let responses = {
        success: "Level 3: Ok, operation at minimum",
        error: "Level 3: In maintenance, please try later"
    };
  return {
    handleRequest: (isError) => {
      // Handle request for level 3
      return isError ? responses.error : responses.success;
    },
  };
};


// Export the factory functions
export {
  DegradationReponseManagerLevel1,
  DegradationReponseManagerLevel2,
  DegradationReponseManagerLevel3
};
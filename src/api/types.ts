// Shapes of API responses. Only the fields that the tests use are listed.

/** GET /api/v1/about */
export interface AboutResponse {
  data: {
    version: string;
  };
}

/** GET /api/v1/about/user */
export interface AboutUserResponse {
  data: {
    attributes: {
      email: string;
    };
  };
}

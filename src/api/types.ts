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

/** A response with one object. */
export interface SingleResponse<Attributes> {
  data: {
    id: string;
    attributes: Attributes;
  };
}

/** A response with a list of objects. */
export interface ListResponse<Attributes> {
  data: SingleResponse<Attributes>['data'][];
}

export interface AccountAttributes {
  name: string;
  /** "asset", "expense", "revenue", "initial-balance", … */
  type: string;
  current_balance: string;
}

export interface TransactionAttributes {
  transactions: {
    amount: string;
    description: string;
  }[];
}

/** Body of a 422 answer: the names of the refused fields with their messages. */
export interface ValidationErrorResponse {
  errors: Record<string, string[]>;
}

// Shapes of API responses. Only the fields that the tests use are listed.

/** GET /api/v1/about */
export interface AboutResponse {
  data: {
    version: string;
  };
}

export interface UserAttributes {
  email: string;
  /** "owner" for the first user, otherwise empty */
  role: string | null;
}

/** GET /api/v1/about/user */
export interface AboutUserResponse {
  data: {
    id: string;
    attributes: UserAttributes;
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
    transaction_journal_id: string;
    amount: string;
    description: string;
    budget_id: string | null;
    bill_id: string | null;
    foreign_amount: string | null;
    foreign_currency_code: string | null;
  }[];
}

export interface BudgetAttributes {
  name: string;
  /** one entry per currency with spending; "sum" is negative */
  spent: { sum: string; currency_code: string }[];
}

/** Body of a 422 answer: the names of the refused fields with their messages. */
export interface ValidationErrorResponse {
  errors: Record<string, string[]>;
}

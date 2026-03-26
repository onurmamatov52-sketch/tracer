export type AuthFormState = {
  error?: string;
  success?: string;
  values?: {
    name?: string;
    email?: string;
  };
};

export const emptyAuthFormState: AuthFormState = {};

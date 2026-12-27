import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { NavigateFunction } from "react-router-dom";
import FormField from "../components/FormField";
import { useAuth } from "../hooks/useAuth";
import { ApiError, signup } from "../services/authService";
import type { AuthResponse, SignupRequest } from "../services/authService";
import { hasErrors, validateSignup } from "../utils/authValidation";
import type { FieldErrors, SignupField } from "../utils/authValidation";

const INITIAL_VALUES: SignupRequest = { name: "", email: "", password: "" };
const UNEXPECTED_ERROR_MESSAGE: string = "Something went wrong. Please try again.";

const SignupPage = (): ReactElement => {
  const [values, setValues] = useState<SignupRequest>(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<SignupField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const { saveSession } = useAuth();
  const navigate: NavigateFunction = useNavigate();
  // False once the user leaves this page, so a late response cannot replace a newer session.
  const isActiveRef = useRef<boolean>(true);

  useEffect((): (() => void) => {
    isActiveRef.current = true;
    return (): void => {
      isActiveRef.current = false;
    };
  }, []);

  const updateField = (field: SignupField, value: string): void => {
    setValues((current: SignupRequest): SignupRequest => ({ ...current, [field]: value }));
    setFieldErrors(
      (current: FieldErrors<SignupField>): FieldErrors<SignupField> => ({ ...current, [field]: undefined })
    );
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const errors: FieldErrors<SignupField> = validateSignup(values);
    setFieldErrors(errors);
    setFormError(null);
    if (hasErrors(errors)) {
      return;
    }
    setIsSubmitting(true);
    try {
      const result: AuthResponse = await signup({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      if (!isActiveRef.current) {
        return;
      }
      saveSession(result);
      void navigate("/dashboard", { replace: true });
    } catch (error) {
      if (!isActiveRef.current) {
        return;
      }
      setFormError(error instanceof ApiError ? error.message : UNEXPECTED_ERROR_MESSAGE);
    } finally {
      if (isActiveRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <main className="auth-page">
      <form
        className="auth-form"
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>): void => {
          void handleSubmit(event);
        }}
      >
        <h1>Create an account</h1>
        {formError !== null && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <FormField
          id="name"
          label="Name"
          type="text"
          autoComplete="name"
          value={values.name}
          error={fieldErrors.name}
          onChange={(value: string): void => updateField("name", value)}
        />
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={fieldErrors.email}
          onChange={(value: string): void => updateField("email", value)}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          error={fieldErrors.password}
          onChange={(value: string): void => updateField("password", value)}
        />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Sign up"}
        </button>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </main>
  );
};

export default SignupPage;

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { NavigateFunction } from "react-router-dom";
import FormField from "../components/FormField";
import { useAuth } from "../hooks/useAuth";
import { ApiError, login } from "../services/authService";
import type { AuthResponse, LoginRequest } from "../services/authService";
import { hasErrors, validateLogin } from "../utils/authValidation";
import type { FieldErrors, LoginField } from "../utils/authValidation";

const INITIAL_VALUES: LoginRequest = { email: "", password: "" };
const UNEXPECTED_ERROR_MESSAGE: string = "Something went wrong. Please try again.";

const LoginPage = (): ReactElement => {
  const [values, setValues] = useState<LoginRequest>(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<LoginField>>({});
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

  const updateField = (field: LoginField, value: string): void => {
    setValues((current: LoginRequest): LoginRequest => ({ ...current, [field]: value }));
    setFieldErrors(
      (current: FieldErrors<LoginField>): FieldErrors<LoginField> => ({ ...current, [field]: undefined })
    );
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const errors: FieldErrors<LoginField> = validateLogin(values);
    setFieldErrors(errors);
    setFormError(null);
    if (hasErrors(errors)) {
      return;
    }
    setIsSubmitting(true);
    try {
      const result: AuthResponse = await login({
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
        <h1>Log in</h1>
        {formError !== null && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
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
          autoComplete="current-password"
          value={values.password}
          error={fieldErrors.password}
          onChange={(value: string): void => updateField("password", value)}
        />
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Logging in..." : "Log in"}
        </button>
        <p className="auth-switch">
          No account yet? <Link to="/signup">Sign up</Link>
        </p>
      </form>
    </main>
  );
};

export default LoginPage;

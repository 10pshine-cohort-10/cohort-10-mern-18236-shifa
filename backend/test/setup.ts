// Runs before any test file is loaded (see .mocharc.json "require").
// src/config/env.ts throws when required variables are missing, so safe fake values are set here first.
// None of these are real secrets: they only exist while the tests run.
process.env.NODE_ENV = "test";
process.env.PORT = "5099";
process.env.DB_HOST = "localhost";
process.env.DB_PORT = "5432";
process.env.DB_USER = "test_user";
process.env.DB_PASSWORD = ["fake", "test", "only"].join("-");
process.env.DB_NAME = "notes_app_test";
process.env.JWT_SECRET = `test-only-jwt-secret-${"x".repeat(40)}`;
process.env.TRUST_PROXY = "false";


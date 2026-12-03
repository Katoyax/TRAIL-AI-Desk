// Removes inherited service configuration before isolated tests construct any backend services.
export function isolateTestEnvironment(environment = process.env) {
  const serviceSetting = /^(MONGODB_|GEMINI_|OPENAI_|RESEND_|RESET_|AUTH_|PASSWORD_|RETRIEVAL_|SOURCE_|KNOWLEDGE_|EXPO_PUBLIC_TRAIL_)/;
  for (const key of Object.keys(environment)) {
    if (serviceSetting.test(key) || ['NODE_ENV', 'PORT', 'CORS_ORIGINS'].includes(key)) delete environment[key];
  }
  Object.assign(environment, { NODE_ENV: 'test', MONGODB_URI: '', MONGODB_DATABASE: '', MONGODB_SEED_DEMO: 'false', KNOWLEDGE_DEMO_ENABLED: 'false' });
  return environment;
}

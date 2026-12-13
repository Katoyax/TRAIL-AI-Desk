export const MONGODB_TARGET = Object.freeze({
  protocol: 'mongodb+srv:',
  hostname: 'cluster1.9duxxbp.mongodb.net',
  databaseName: 'trail_db',
  // Frozen separately because Object.freeze is shallow; only owner-approved database users belong here.
  usernames: Object.freeze(['trail_db', 'edjill']),
});

export const LOCAL_ACCEPTANCE_TARGET = Object.freeze({
  name: 'local-acceptance',
  uri: 'mongodb://127.0.0.1:27018/trail_db?replicaSet=trailAcceptance01&directConnection=true',
  apiHost: '127.0.0.1',
  apiPort: 3001,
});

const MONGODB_PASSWORD_PLACEHOLDERS = new Set([
  'password',
  '<password>',
  'your_password',
  'your_url_encoded_password',
  'replace_with_password',
  'replace_with_url_encoded_password',
]);

function configurationValue(config, name) {
  return typeof config[name] === 'string' ? config[name].trim() : '';
}

// Requires explicit safe settings before an acceptance startup or provisioning operation can create a client.
function validateAcceptanceSafety(config) {
  for (const name of ['MONGODB_SEED_DEMO', 'KNOWLEDGE_DEMO_ENABLED', 'SOURCE_REFRESH_ENABLED']) {
    if (config[name] !== 'false') throw new Error(`Local acceptance requires ${name}=false.`);
  }
  if (config.PORT !== String(LOCAL_ACCEPTANCE_TARGET.apiPort)) throw new Error('Local acceptance requires PORT=3001.');
  if (Object.keys(config).some((name) => /^(GEMINI_|OPENAI_|RESEND_)/.test(name) && config[name] !== undefined && config[name] !== '')) {
    throw new Error('Remove provider configuration before using local acceptance.');
  }
  if (config.NODE_OPTIONS) throw new Error('Clear NODE_OPTIONS before using local acceptance; preloaded code is not permitted.');
}

// Checks the selected database target before startup or provisioning creates a client.
export function validateMongoConfig(
  config = process.env,
  { allowDemo = true } = {},
) {
  const uri = configurationValue(config, 'MONGODB_URI');
  const databaseName = configurationValue(config, 'MONGODB_DATABASE');
  const target = config.MONGODB_TARGET ?? 'atlas';
  if (!['atlas', 'local', LOCAL_ACCEPTANCE_TARGET.name].includes(target)) {
    throw new Error('MONGODB_TARGET must be atlas, local or local-acceptance.');
  }
  if (target === 'local' && config.NODE_ENV !== 'development') {
    throw new Error('Local MongoDB requires NODE_ENV=development.');
  }
  if (target === LOCAL_ACCEPTANCE_TARGET.name && config.NODE_ENV !== 'development') {
    throw new Error('Local acceptance MongoDB requires NODE_ENV=development.');
  }

  if (!uri && !databaseName) {
    if (!allowDemo || config.MONGODB_TARGET !== undefined) {
      throw new Error('Live MongoDB configuration is required for this operation.');
    }

    return { mode: 'demo', uri: null, databaseName: null };
  }

  if (!uri) {
    throw new Error('MONGODB_URI is required when MONGODB_DATABASE is configured.');
  }

  if (!databaseName) {
    throw new Error('MONGODB_DATABASE is required when MONGODB_URI is configured.');
  }

  if (databaseName !== MONGODB_TARGET.databaseName) {
    throw new Error(`MONGODB_DATABASE must be ${MONGODB_TARGET.databaseName}.`);
  }

  if (target === LOCAL_ACCEPTANCE_TARGET.name) {
    let parsed;
    try { parsed = new URL(uri); }
    catch { throw new Error('Local acceptance MongoDB connection configuration is invalid.'); }
    const [address, options, ...extra] = uri.split('?');
    // Literal address and option allowlists also reject normalized aliases, encoded alternatives and duplicates.
    if (address !== 'mongodb://127.0.0.1:27018/trail_db' || parsed.username || parsed.password || parsed.hash || extra.length ||
        options?.split('&').sort().join('&') !== 'directConnection=true&replicaSet=trailAcceptance01') {
      throw new Error('Local acceptance MongoDB connection configuration does not match the approved target.');
    }
    validateAcceptanceSafety(config);
    return { mode: 'live', uri, databaseName };
  }

  if (target === 'local') {
    // Match the literal single-host address passed to the driver. Direct mode keeps discovery on loopback.
    const [address, options, ...extra] = uri.split('?');
    const localAddress = /^mongodb:\/\/(localhost|127\.0\.0\.1):27017\/(?:trail_db)?$/.test(address);
    const localOptions = options?.split('&').sort().join('&') === 'directConnection=true&replicaSet=rs0';
    if (!localAddress || !localOptions || extra.length) {
      throw new Error('Local MongoDB connection configuration does not match the approved target.');
    }
    return { mode: 'live', uri, databaseName };
  }

  let parsed;
  let username;
  let password;
  let pathDatabase;

  try {
    parsed = new URL(uri);
    username = decodeURIComponent(parsed.username);
    password = decodeURIComponent(parsed.password);
    pathDatabase = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  } catch {
    throw new Error('MongoDB connection configuration is invalid.');
  }

  const normalizedPassword = password.trim().toLowerCase();
  const placeholderPassword =
    !normalizedPassword ||
    MONGODB_PASSWORD_PLACEHOLDERS.has(normalizedPassword) ||
    normalizedPassword.includes('replace_with');

  if (
    parsed.protocol !== MONGODB_TARGET.protocol ||
    parsed.hostname.toLowerCase() !== MONGODB_TARGET.hostname ||
    !MONGODB_TARGET.usernames.includes(username) ||
    placeholderPassword ||
    (pathDatabase && pathDatabase !== MONGODB_TARGET.databaseName)
  ) {
    throw new Error('MongoDB connection configuration does not match the approved target.');
  }

  return {
    mode: 'live',
    uri,
    databaseName: MONGODB_TARGET.databaseName,
  };
}

// Enables synthetic knowledge only by explicit opt-in in development or isolated tests.
export function demoKnowledgeEnabled(config) {
  return config.MONGODB_TARGET !== LOCAL_ACCEPTANCE_TARGET.name && config.KNOWLEDGE_DEMO_ENABLED === 'true' && ['development', 'test'].includes(config.NODE_ENV);
}

// Validates startup settings while rejecting production or ambiguous demo opt-in.
export function validateConfig(config = process.env) {
  if (config.KNOWLEDGE_DEMO_ENABLED !== undefined && !['true', 'false'].includes(config.KNOWLEDGE_DEMO_ENABLED)) throw new Error('KNOWLEDGE_DEMO_ENABLED must be true or false.');
  if (config.KNOWLEDGE_DEMO_ENABLED === 'true' && !demoKnowledgeEnabled(config)) throw new Error('Demo knowledge requires NODE_ENV=development or test. Production demo fallback is forbidden.');
  const ranges = {
    PORT: [1, 65535], SOURCE_REFRESH_INTERVAL_HOURS: [1 / 60, 720], SOURCE_REFRESH_POLL_MS: [1000, 3600000],
    AUTH_SESSION_HOURS: [1, 168], PASSWORD_RESET_MINUTES: [5, 60], RETRIEVAL_MIN_COSINE: [0, 1],
  };
  for (const [name, [minimum, maximum]] of Object.entries(ranges)) {
    if (config[name] === undefined || config[name] === '') continue;
    const value = Number(config[name]);
    if (!Number.isFinite(value) || value < minimum || value > maximum) throw new Error(`${name} must be between ${minimum} and ${maximum}.`);
  }
  if (config.SOURCE_REFRESH_ENABLED && !['true', 'false'].includes(config.SOURCE_REFRESH_ENABLED)) throw new Error('SOURCE_REFRESH_ENABLED must be true or false.');
  if (config.SOURCE_ALLOWED_DOMAINS) {
    const domains = config.SOURCE_ALLOWED_DOMAINS.split(',').map((domain) => domain.trim());
    if (domains.some((domain) => !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain))) throw new Error('SOURCE_ALLOWED_DOMAINS must contain domain names, without protocols or wildcards.');
  }
  validateMongoConfig(config);
  return config;
}

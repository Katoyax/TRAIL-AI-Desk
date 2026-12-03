import { MongoClient } from 'mongodb';
import dns from 'node:dns';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { LOCAL_ACCEPTANCE_TARGET, validateMongoConfig } from '../config.mjs';
import { provisionUser } from './service.mjs';
import { createMongoAuthStore, ensureAuthIndexes } from './store.mjs';



async function readPassword() {
  if (!process.stdin.isTTY) {
    let password = '';
    for await (const chunk of process.stdin) {
      password += chunk;
      if (password.length > 1024) throw new Error('Password input is too long.');
    }
    return password.replace(/\r?\n$/, '');
  }
  process.stdout.write('New password (12-128 characters; input hidden): ');
  const output = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const prompt = createInterface({ input: process.stdin, output, terminal: true });
  try { return await prompt.question(''); }
  finally { prompt.close(); process.stdout.write('\n'); }
}

let client;
try {
  const args = process.argv.slice(2);
  if (args.length % 2 || args.some((value, index) => index % 2 === 0 && !['--email', '--name', '--role', '--student-id'].includes(value))) {
    throw new Error('Usage: node --env-file-if-exists=.env src/auth/provision.mjs --email <email> --name <name> --role <student|admin> [--student-id <Student ID Number>]. Student accounts require --student-id. Password is read privately from the terminal or stdin; never pass it in command arguments.');
  }
  const fields = Object.fromEntries(Array.from({ length: args.length / 2 }, (_, index) => [args[index * 2].slice(2), args[index * 2 + 1]]));
  if (!fields.email || !fields.name || !['student', 'admin'].includes(fields.role)) throw new Error('Email, name, and an explicit student or admin role are required.');
  if (fields.role === 'student' && !fields['student-id']) throw new Error('Student provisioning requires an explicit Student ID Number.');
  if (fields.role === 'admin' && fields['student-id'] !== undefined) throw new Error('Do not assign a Student ID Number to an Admin account.');
  const target = validateMongoConfig(process.env, { allowDemo: false });

const password = await readPassword();

// Keep acceptance on literal loopback; normal provisioning retains its optional Atlas DNS override.
const dnsServer = process.env.MONGODB_DNS_SERVER?.trim();

if (process.env.MONGODB_TARGET !== LOCAL_ACCEPTANCE_TARGET.name && dnsServer) {
  dns.setServers([dnsServer]);
}

// Match the backend's MongoDB connection options.
client = new MongoClient(target.uri, {
  serverSelectionTimeoutMS: 5000,
  ...(process.env.MONGODB_IPV4_ONLY === 'true'
    ? { family: 4 }
    : {}),
});

await client.connect();

  const database = client.db(target.databaseName);
  await ensureAuthIndexes(database);
  const user = await provisionUser(createMongoAuthStore({ database }), {
    email: fields.email,
    name: fields.name,
    role: fields.role,
    studentIdNumber: fields['student-id'],
    password,
  });
  console.log(`Created ${user.role} account ${user.email}. No default accounts were created.`);
} catch (error) {
  // Avoid printing MongoDB connection errors that could include a URI/secret.
  console.error(error.status || !client ? error.message : 'Account provisioning failed. Check MongoDB connection and server configuration.');
  process.exitCode = 1;
} finally { await client?.close(); }

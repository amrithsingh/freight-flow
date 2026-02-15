import { ApolloServer } from '@apollo/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../lib/mongodb.js';
import { typeDefs } from '../lib/schema.js';
import { resolvers } from '../lib/resolvers.js';
import { User } from '../lib/models/index.js';

let server;

async function getServer() {
  if (!server) {
    server = new ApolloServer({ typeDefs, resolvers });
    await server.start();
  }
  return server;
}

async function getContext(req) {
  const auth = req.headers.authorization || req.headers.Authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';

  if (!token) return { user: null };

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    return { user };
  } catch {
    return { user: null };
  }
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body) return resolve(req.body);
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(data)); }
      catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  await connectDB();
  const apolloServer = await getServer();
  const context = await getContext(req);
  const body = await parseBody(req);

  const httpGraphQLResponse = await apolloServer.executeHTTPGraphQLRequest({
    httpGraphQLRequest: {
      method: req.method,
      headers: new Map(Object.entries(req.headers)),
      body,
      search: new URL(req.url, `http://${req.headers.host}`).search || '',
    },
    context: async () => context,
  });

  for (const [key, value] of httpGraphQLResponse.headers) {
    res.setHeader(key, value);
  }

  res.status(httpGraphQLResponse.status || 200);

  if (httpGraphQLResponse.body.kind === 'complete') {
    res.send(httpGraphQLResponse.body.string);
  } else {
    // Streaming not supported in serverless
    let result = '';
    for await (const chunk of httpGraphQLResponse.body.asyncIterator) {
      result += chunk;
    }
    res.send(result);
  }
}

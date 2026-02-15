import 'dotenv/config';
import http from 'node:http';
import { ApolloServer } from '@apollo/server';
import jwt from 'jsonwebtoken';
import { connectDB } from '../lib/mongodb.js';
import { typeDefs } from '../lib/schema.js';
import { resolvers } from '../lib/resolvers.js';
import { User } from '../lib/models/index.js';

const server = new ApolloServer({ typeDefs, resolvers });
await server.start();
await connectDB();
console.log('Connected to MongoDB');

const httpServer = http.createServer(async (req, res) => {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Parse body
  let body = '';
  for await (const chunk of req) body += chunk;
  let parsed = {};
  try { parsed = JSON.parse(body); } catch {}

  // Auth context
  let user = null;
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      user = await User.findById(decoded.userId).select('-password');
    } catch {}
  }

  const httpGraphQLResponse = await server.executeHTTPGraphQLRequest({
    httpGraphQLRequest: {
      method: req.method,
      headers: new Map(Object.entries(req.headers)),
      body: parsed,
      search: new URL(req.url, `http://${req.headers.host}`).search || '',
    },
    context: async () => ({ user }),
  });

  for (const [key, value] of httpGraphQLResponse.headers) {
    res.setHeader(key, value);
  }

  res.writeHead(httpGraphQLResponse.status || 200);

  if (httpGraphQLResponse.body.kind === 'complete') {
    res.end(httpGraphQLResponse.body.string);
  } else {
    let result = '';
    for await (const chunk of httpGraphQLResponse.body.asyncIterator) {
      result += chunk;
    }
    res.end(result);
  }
});

httpServer.listen(3001, () => {
  console.log('GraphQL API running at http://localhost:3001/api/graphql');
});

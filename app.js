import express from 'express';
import { createHandler } from 'graphql-http/lib/use/express';

import schema from './schema/index.js';

const app = express();

app.use(express.json());

app.use(
  '/graphql',
  createHandler({
    schema: schema,
  })
);

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to GraphQL Real Estate Booking API',
    graphqlEndpoint: 'http://localhost:3001/graphql',
  });
});

export default app;

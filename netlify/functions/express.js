import serverlessHttp from 'serverless-http';
import app from '../../app.js';

const expressHandler = serverlessHttp(app);
const functionPrefix = '/.netlify/functions/express';

function stripFunctionPrefix(path) {
  if (typeof path !== 'string') {
    return path;
  }
  if (path === functionPrefix) {
    return '/';
  }
  if (path.startsWith(`${functionPrefix}/`)) {
    return path.slice(functionPrefix.length);
  }
  return path;
}

export const handler = async (event, context) => {
  const rewrittenEvent = { ...event };
  rewrittenEvent.path = stripFunctionPrefix(event.path);
  rewrittenEvent.rawPath = stripFunctionPrefix(event.rawPath);
  return expressHandler(rewrittenEvent, context);
};

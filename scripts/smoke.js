import { spawn } from 'child_process';

const port = process.env.SMOKE_PORT || '3100';
const baseUrl = `http://127.0.0.1:${port}`;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    console.log(`ok - ${name}`);
  } else {
    failures.push(`${name} (${detail})`);
    console.error(`not ok - ${name} (${detail})`);
  }
}

async function waitForServer(child) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`server exited early with code ${child.exitCode}`);
    }
    try {
      await fetch(`${baseUrl}/`, { redirect: 'manual' });
      return;
    } catch (_err) {
      await new Promise(resolve => setTimeout(resolve, 250));
    }
  }
  throw new Error('server did not respond within 15s');
}

async function checkHttpServer() {
  const child = spawn(process.execPath, ['./bin/www'], {
    env: { ...process.env, PORT: port },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', data => process.stdout.write(`[server] ${data}`));
  child.stderr.on('data', data => process.stderr.write(`[server] ${data}`));

  try {
    await waitForServer(child);

    const root = await fetch(`${baseUrl}/`, { redirect: 'manual' });
    const location = root.headers.get('location') || '';
    check('GET / redirects to the default language', root.status === 302 && location.startsWith('/en-US'), `status=${root.status} location=${location}`);

    const css = await fetch(`${baseUrl}/stylesheets/style.css`, { redirect: 'manual' });
    const cssBody = await css.text();
    check('GET /stylesheets/style.css is served', css.status === 200 && cssBody.length > 0, `status=${css.status} bytes=${cssBody.length}`);
  } catch (err) {
    failures.push(`server boot/fetch failed: ${err.message}`);
    console.error(`not ok - server boot/fetch failed: ${err.message}`);
  } finally {
    child.kill('SIGTERM');
    await Promise.race([
      new Promise(resolve => child.once('exit', resolve)),
      new Promise(resolve => setTimeout(resolve, 3000)).then(() => child.kill('SIGKILL'))
    ]);
  }
}

async function checkNetlifyFunction() {
  try {
    const { handler } = await import('../netlify/functions/express.js');
    const event = {
      httpMethod: 'GET',
      path: '/.netlify/functions/express/',
      rawPath: '/.netlify/functions/express/',
      headers: { host: 'example.netlify.app' },
      queryStringParameters: null,
      multiValueQueryStringParameters: null,
      multiValueHeaders: {},
      body: null,
      isBase64Encoded: false,
      requestContext: {}
    };
    const result = await handler(event, {});
    const headers = result.headers || {};
    const location = headers.location || headers.Location || '';
    check('Netlify function handler redirects / to the default language', result.statusCode === 302 && location.startsWith('/en-US'), `status=${result.statusCode} location=${location}`);
  } catch (err) {
    failures.push(`Netlify function handler failed: ${err.message}`);
    console.error(`not ok - Netlify function handler failed: ${err.message}`);
  }
}

async function main() {
  await checkHttpServer();
  await checkNetlifyFunction();
}

main()
  .then(() => {
    if (failures.length > 0) {
      console.error(`smoke test failed: ${failures.length} check(s) failed`);
      process.exit(1);
    }
    console.log('smoke test passed');
  })
  .catch(err => {
    console.error(`smoke test failed: ${err.message}`);
    process.exit(1);
  });

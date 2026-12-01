export const OPENAPI_SPEC = {
  openapi: '3.0.3',
  info: {
    title: 'EcoSort AI — Waste Segregation REST API',
    version: '1.0.0',
    description:
      'RESTful API for AI-powered waste image classification, disposal recommendations, user analytics, and administration.',
  },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new user account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User created with JWT access token' },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate user and obtain JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated with JWT token' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Get authenticated user profile',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Current user profile' } },
      },
    },
    '/waste/classify': {
      post: {
        tags: ['Waste Classification'],
        summary: 'Upload and classify a waste image (JPG, JPEG, PNG)',
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Classification result, probabilities, and disposal guidance' },
          '400': { description: 'Invalid image format or size' },
          '503': { description: 'AI model service unavailable' },
        },
      },
    },
    '/waste/history': {
      get: {
        tags: ['Waste Classification'],
        summary: 'List authenticated user classification history',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Array of user classification records' } },
      },
    },
    '/waste/history/{id}': {
      get: {
        tags: ['Waste Classification'],
        summary: 'Fetch single classification record by ID',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Classification detail' } },
      },
      delete: {
        tags: ['Waste Classification'],
        summary: 'Delete a classification record',
        security: [{ BearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Record deleted' } },
      },
    },
    '/analytics/overview': {
      get: {
        tags: ['Analytics'],
        summary: 'User classification KPI overview',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Overview metrics' } },
      },
    },
    '/analytics/category-distribution': {
      get: {
        tags: ['Analytics'],
        summary: 'Category breakdown counts and average confidence',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Distribution array' } },
      },
    },
    '/analytics/activity': {
      get: {
        tags: ['Analytics'],
        summary: 'Daily classification activity timeline',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Time-series activity' } },
      },
    },
    '/analytics/impact': {
      get: {
        tags: ['Analytics'],
        summary: 'Estimated cumulative waste diverted and CO2e avoided over time',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Environmental impact timeline and totals' } },
      },
    },
    '/waste/categories': {
      get: {
        tags: ['Waste Management'],
        summary: 'List all waste categories and disposal guidelines',
        responses: { '200': { description: 'Categories and recommendations' } },
      },
    },
    '/waste/recommendations/{category}': {
      get: {
        tags: ['Waste Management'],
        summary: 'Get disposal recommendation for a category',
        parameters: [
          { name: 'category', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Category guidelines' } },
      },
    },
    '/admin/users': {
      get: {
        tags: ['Administration'],
        summary: 'List all registered users (Admin only)',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'User list' }, '403': { description: 'Forbidden' } },
      },
    },
    '/admin/statistics': {
      get: {
        tags: ['Administration'],
        summary: 'Platform-wide classification statistics (Admin only)',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Global analytics' } },
      },
    },
    '/admin/classifications': {
      get: {
        tags: ['Administration'],
        summary: 'Monitor recent classifications across users (Admin only)',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Global classification feed' } },
      },
    },
    '/admin/categories/{category}': {
      put: {
        tags: ['Administration'],
        summary: 'Update category disposal guidelines & recommendation (Admin only)',
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: 'category', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Updated category' } },
      },
    },
  },
};

export function renderSwaggerHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>EcoSort AI — OpenAPI Reference</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #ffffff; color: #18181b; }
    header { border-bottom: 1px solid #e4e4e7; padding: 20px 32px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-weight: 700; font-size: 18px; color: #d2042d; text-decoration: none; }
    .container { max-width: 1040px; margin: 0 auto; padding: 32px 24px 64px; }
    h1 { font-size: 28px; margin: 0 0 8px; }
    .subtitle { color: #52525b; margin: 0 0 28px; }
    .toolbar { display: flex; gap: 12px; align-items: center; margin-bottom: 28px; padding: 14px 16px; border: 1px solid #e4e4e7; border-radius: 8px; background: #fafafa; }
    .toolbar input { flex: 1; padding: 8px 12px; border: 1px solid #d4d4d8; border-radius: 6px; font-family: monospace; font-size: 13px; }
    .btn { background: #d2042d; color: #fff; border: 0; border-radius: 6px; padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; text-decoration: none; }
    .btn-ghost { background: #fff; color: #18181b; border: 1px solid #d4d4d8; }
    .endpoint { border: 1px solid #e4e4e7; border-radius: 8px; margin-bottom: 12px; overflow: hidden; }
    .ep-head { display: flex; align-items: center; gap: 12px; padding: 12px 16px; cursor: pointer; background: #fff; }
    .ep-head:hover { background: #fafafa; }
    .method { font-family: monospace; font-size: 12px; font-weight: 700; padding: 3px 8px; border-radius: 4px; text-transform: uppercase; min-width: 64px; text-align: center; }
    .GET { background: #f4f4f5; color: #18181b; }
    .POST { background: #fff1f3; color: #d2042d; }
    .PUT { background: #fef3c7; color: #92400e; }
    .DELETE { background: #fee2e2; color: #991b1b; }
    .path { font-family: monospace; font-size: 14px; font-weight: 600; }
    .summary { color: #52525b; font-size: 14px; margin-left: auto; }
    .ep-body { display: none; padding: 16px; border-top: 1px solid #e4e4e7; background: #fafafa; }
    .ep-body.open { display: block; }
    pre { background: #18181b; color: #f4f4f5; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 12px; }
    textarea { width: 100%; min-height: 76px; font-family: monospace; font-size: 12px; padding: 8px; border: 1px solid #d4d4d8; border-radius: 6px; margin: 8px 0; }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="/">EcoSort AI</a>
    <div style="display:flex;gap:12px;align-items:center;">
      <a class="btn btn-ghost" href="/api/openapi.json" target="_blank">openapi.json</a>
      <a class="btn" href="/">Back to App</a>
    </div>
  </header>
  <div class="container">
    <h1>EcoSort AI REST API Documentation</h1>
    <p class="subtitle">Interactive OpenAPI 3.0 explorer for authentication, AI waste classification, analytics, and admin endpoints.</p>
    <div class="toolbar">
      <label for="bearer" style="font-size:13px;font-weight:600;">Bearer JWT:</label>
      <input id="bearer" type="text" placeholder="Optional JWT token for protected endpoints" />
    </div>
    <div id="list"></div>
  </div>
  <script>
    fetch('/api/openapi.json').then(r => r.json()).then(spec => {
      const list = document.getElementById('list');
      Object.entries(spec.paths).forEach(([path, methods]) => {
        Object.entries(methods).forEach(([method, meta]) => {
          const m = method.toUpperCase();
          const card = document.createElement('div');
          card.className = 'endpoint';
          const id = (m + '_' + path).replace(/[^a-zA-Z0-9_]/g, '_');
          const hasJsonBody = meta.requestBody && meta.requestBody.content && meta.requestBody.content['application/json'];
          card.innerHTML = \`
            <div class="ep-head" onclick="document.getElementById('\${id}').classList.toggle('open')">
              <span class="method \${m}">\${m}</span>
              <span class="path">/api\${path}</span>
              <span class="summary">\${meta.summary || ''}</span>
            </div>
            <div class="ep-body" id="\${id}">
              <div style="font-size:13px;color:#52525b;margin-bottom:8px;">Tags: \${(meta.tags || []).join(', ')}</div>
              \${hasJsonBody ? '<label style="font-size:12px;font-weight:600;">JSON Body</label><textarea id="body_' + id + '">{}</textarea>' : ''}
              <button class="btn" onclick="tryCall('\${m}', '/api\${path}', '\${id}', \${!!hasJsonBody})">Execute Request</button>
              <pre id="res_\${id}" style="margin-top:12px;display:none;"></pre>
            </div>
          \`;
          list.appendChild(card);
        });
      });
    });

    async function tryCall(method, path, id, hasBody) {
      let resolvedPath = path;
      if (path.includes('{')) {
        const val = prompt('Enter path parameter value for ' + path + ':');
        if (!val) return;
        resolvedPath = path.replace(/\\{[^}]+\\}/, encodeURIComponent(val));
      }
      const headers = {};
      const token = document.getElementById('bearer').value.trim();
      if (token) headers['Authorization'] = 'Bearer ' + token;
      const opts = { method, headers };
      if (hasBody) {
        headers['Content-Type'] = 'application/json';
        opts.body = document.getElementById('body_' + id).value;
      }
      const resEl = document.getElementById('res_' + id);
      resEl.style.display = 'block';
      resEl.textContent = 'Sending request...';
      try {
        const res = await fetch(resolvedPath, opts);
        const text = await res.text();
        resEl.textContent = 'HTTP ' + res.status + '\\n\\n' + text;
      } catch (e) {
        resEl.textContent = String(e);
      }
    }
  </script>
</body>
</html>`;
}

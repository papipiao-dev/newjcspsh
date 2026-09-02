/**
 * 闽商普惠网站 - 前后端一体服务器（MySQL 数据库）
 *
 * 启动：node server.js
 * 依赖：npm install mysql2
 *
 * 路由：
 *   /                     → 前端官网首页
 *   /admin                → 后台管理列表
 *   /add-service          → 新增/编辑服务
 *   /service-detail       → 服务详情页
 *   GET    /api/services        → 获取服务列表
 *   POST   /api/services        → 新增服务
 *   PUT    /api/services/:id    → 更新服务
 *   DELETE /api/services/:id    → 删除服务
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const mysql = require('mysql2/promise');

const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const FRONTEND_HTML = path.join(__dirname, '2026前端代码', 'code.html');
const ADMIN_HTML = path.join(__dirname, '2026服务端代码', 'code.html');
const ADD_SERVICE_HTML = path.join(__dirname, '2026服务端代码', 'add-service.html');
const DETAIL_HTML = path.join(__dirname, '2026前端代码', 'service-detail.html');

// ---------- MySQL 连接池 ----------
let pool = null;
try {
  pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    database: 'jcspsh',
    charset: 'utf8mb4',
    connectTimeout: 1500
  });
  (async () => {
    try { await pool.query('SELECT 1'); console.log('✅ MySQL 已连接'); }
    catch { pool = null; console.log('⚠️ MySQL 不可用，API 将返回空列表'); }
  })();
} catch (e) {
  pool = null;
  console.log('⚠️ MySQL 未加载');
}

// ---------- 工具 ----------
function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

// 支持 gzip 压缩的 JSON 响应（适用于大数据接口）
function sendGzipJson(req, res, status, obj) {
  const body = JSON.stringify(obj);
  const accept = req.headers['accept-encoding'] || '';
  if (accept.includes('gzip') && body.length > 1024) {
    zlib.gzip(body, (err, buf) => {
      if (err) return sendJson(res, status, obj);
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Encoding': 'gzip',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      res.end(buf);
    });
  } else {
    sendJson(res, status, obj);
  }
}

// ---------- 列表接口内存缓存 ----------
let listCache = null;
let listCacheTime = 0;
const LIST_CACHE_TTL = 60 * 1000; // 1分钟服务端缓存
function invalidateListCache() {
  listCache = null;
  listCacheTime = 0;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 5e6) req.destroy(); });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { resolve(null); }
    });
    req.on('error', reject);
  });
}

function serveHtml(res, file) {
  fs.readFile(file, (err, buf) => {
    if (err) return sendJson(res, 500, { code: 1, message: '页面文件不存在: ' + file });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
}

// 静态资源缓存头：1 天强缓存 + ETag/Last-Modified 协商缓存
// 运营图会同名覆盖更新，1 天内走本地缓存，1 天后回源校验：文件变了返回新图，没变返回 304 续期
const STATIC_CACHE = 'public, max-age=86400';
function serveStatic(req, res, file, mime) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return sendJson(res, 404, { code: 1, message: 'Not Found' });
    const etag = '"' + st.size + '-' + Math.floor(st.mtimeMs).toString(16) + '"';
    const lastModified = st.mtime.toUTCString();
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { 'ETag': etag, 'Cache-Control': STATIC_CACHE });
      return res.end();
    }
    if (!req.headers['if-none-match'] && req.headers['if-modified-since'] &&
        new Date(req.headers['if-modified-since']) >= st.mtime) {
      res.writeHead(304, { 'ETag': etag, 'Cache-Control': STATIC_CACHE });
      return res.end();
    }
    fs.readFile(file, (err2, buf) => {
      if (err2) return sendJson(res, 404, { code: 1, message: 'Not Found' });
      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': STATIC_CACHE,
        'ETag': etag,
        'Last-Modified': lastModified
      });
      res.end(buf);
    });
  });
}

// ---------- 图片上传处理 ----------
function handleUpload(req, res, boundary) {
  const chunks = [];
  req.on('data', chunk => chunks.push(chunk));
  req.on('end', () => {
    try {
      const buf = Buffer.concat(chunks);
      // Parse multipart body
      const boundaryBytes = Buffer.from('\r\n' + boundary, 'utf-8');
      // Find the first boundary (skip preamble)
      const firstIdx = buf.indexOf(boundaryBytes);
      if (firstIdx === -1) return sendJson(res, 400, { code: 1, message: '文件格式错误' });
      // Find end of content-disposition header
      const contentStart = buf.indexOf('\r\n\r\n', firstIdx);
      if (contentStart === -1) return sendJson(res, 400, { code: 1, message: '文件格式错误' });
      // Extract headers section
      const headerSection = buf.toString('utf8', firstIdx, contentStart);
      const filenameMatch = headerSection.match(/filename="([^"]+)"/i);
      const typeMatch = headerSection.match(/Content-Type:\s*(\S+)/i);
      const contentType = typeMatch ? typeMatch[1].trim() : 'image/png';
      const ext = path.extname(filenameMatch ? filenameMatch[1] : 'img.png') || '.png';

      // Content starts after \r\n\r\n
      const fileStart = contentStart + 4;
      // Find the closing boundary
      const endBoundary = Buffer.from('\r\n' + boundary, 'utf-8');
      let fileEnd = buf.indexOf(endBoundary, fileStart);
      if (fileEnd === -1) {
        // Try without leading \r\n
        const endBoundary2 = Buffer.from(boundary, 'utf-8');
        fileEnd = buf.indexOf(endBoundary2, fileStart);
        if (fileEnd !== -1) {
          // Also strip trailing \r\n before boundary
          if (buf[fileEnd - 2] === 0x0d && buf[fileEnd - 1] === 0x0a) {
            fileEnd -= 2;
          }
        }
      }
      if (fileEnd === -1) fileEnd = buf.length;

      const fileData = buf.slice(fileStart, fileEnd);
      const filename = crypto.randomBytes(8).toString('hex') + ext;
      const filepath = path.join(UPLOAD_DIR, filename);
      fs.writeFileSync(filepath, fileData);

      if (fileData.length > 5 * 1024 * 1024) {
        fs.unlinkSync(filepath);
        return sendJson(res, 400, { code: 1, message: '图片不能超过 5MB' });
      }
      return sendJson(res, 200, { code: 0, data: { url: '/uploads/' + filename } });
    } catch (e) {
      return sendJson(res, 500, { code: 1, message: '上传失败: ' + e.message });
    }
  });
}

// ---------- API ----------
async function handleApi(req, res, pathname) {
  try {
    const m = pathname.match(/^\/api\/services\/(\d+)$/);

    // 登录接口
    if (req.method === 'POST' && pathname === '/api/login') {
      const body = await readBody(req);
      if (body && body.username === 'admin' && body.password === 'calmer123') {
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Set-Cookie': 'admin_auth=1; Path=/; HttpOnly; Max-Age=86400'
        });
        return res.end(JSON.stringify({ code: 0, message: '登录成功' }));
      }
      return sendJson(res, 401, { code: 1, message: '账号或密码错误' });
    }

    // 退出登录
    if (req.method === 'GET' && pathname === '/api/logout') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': 'admin_auth=; Path=/; HttpOnly; Max-Age=0'
      });
      return res.end(JSON.stringify({ code: 0 }));
    }

    // 图片上传（multipart/form-data）
    if (req.method === 'POST' && pathname === '/api/upload') {
      const contentType = req.headers['content-type'] || '';
      const boundaryMatch = contentType.match(/boundary=(.*)$/);
      if (!boundaryMatch) return sendJson(res, 400, { code: 1, message: '请求格式错误' });
      const boundary = '--' + boundaryMatch[1];
      return handleUpload(req, res, boundary);
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      });
      return res.end();
    }

    // 查询单条服务详情（使用 gzip 压缩，详情页 detail 字段可能很大）
    if (m && req.method === 'GET') {
      const id = Number(m[1]);
      if (!pool) return sendJson(res, 200, { code: 0, data: null });
      const [rows] = await pool.query(
        'SELECT id, title, subtitle, `desc`, detail, icon, status, DATE_FORMAT(created_at,"%Y-%m-%d") as created_at FROM services WHERE id = ?',
        [id]
      );
      return sendGzipJson(req, res, 200, { code: 0, data: rows[0] || null });
    }

    // 列表
    if (req.method === 'GET' && pathname === '/api/services') {
      if (!pool) return sendJson(res, 200, { code: 0, data: [] });
      // 内存缓存 1 分钟，减少数据库查询
      const now = Date.now();
      if (listCache && (now - listCacheTime) < LIST_CACHE_TTL) {
        return sendJson(res, 200, listCache);
      }
      // 列表页不需要 detail 字段（富文本很大），只查摘要
      const [rows] = await pool.query(
        'SELECT id, title, subtitle, `desc`, icon, status, DATE_FORMAT(created_at,"%Y-%m-%d") as created_at FROM services ORDER BY id DESC'
      );
      listCache = { code: 0, data: rows };
      listCacheTime = Date.now();
      return sendJson(res, 200, listCache);
    }

    // 新增
    if (req.method === 'POST' && pathname === '/api/services') {
      const body = await readBody(req);
      if (!body || !body.title || !String(body.title).trim()) {
        return sendJson(res, 400, { code: 1, message: '服务标题不能为空' });
      }
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const created = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const [result] = await pool.query(
        `INSERT INTO services (title, subtitle, \`desc\`, detail, icon, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          String(body.title).trim(),
          String(body.subtitle || '').trim(),
          String(body.desc || '').trim(),
          String(body.detail || body.desc || '').trim(),
          String(body.icon || 'credit_card').trim(),
          body.status === 0 ? 0 : 1,
          created
        ]
      );
      const [newItem] = await pool.query('SELECT * FROM services WHERE id = ?', [result.insertId]);
      invalidateListCache();
      return sendJson(res, 200, { code: 0, data: newItem[0], message: '添加成功' });
    }

    // 更新 / 删除
    if (m) {
      const id = Number(m[1]);

      if (req.method === 'PUT') {
        const body = await readBody(req);
        if (!body) return sendJson(res, 400, { code: 1, message: '请求体格式错误' });
        if (body.title !== undefined && !String(body.title).trim()) {
          return sendJson(res, 400, { code: 1, message: '服务标题不能为空' });
        }
        const [existing] = await pool.query('SELECT * FROM services WHERE id = ?', [id]);
        if (!existing.length) return sendJson(res, 404, { code: 1, message: '服务不存在' });
        const s = existing[0];
        const fields = {};
        if (body.title !== undefined) fields.title = String(body.title).trim();
        if (body.subtitle !== undefined) fields.subtitle = String(body.subtitle).trim();
        if (body.desc !== undefined) fields['desc'] = String(body.desc).trim();
        if (body.detail !== undefined) fields.detail = String(body.detail).trim();
        if (body.icon !== undefined) fields.icon = String(body.icon).trim();
        if (body.status !== undefined) fields.status = body.status ? 1 : 0;
        if (Object.keys(fields).length > 0) {
          const setParts = Object.keys(fields).map(k => {
            if (k === 'desc') return '`desc` = ?';
            return `${k} = ?`;
          });
          const vals = Object.values(fields);
          await pool.query(
            `UPDATE services SET ${setParts.join(', ')} WHERE id = ?`,
            [...vals, id]
          );
        }
        const [updated] = await pool.query('SELECT * FROM services WHERE id = ?', [id]);
        invalidateListCache();
        return sendJson(res, 200, { code: 0, data: updated[0], message: '更新成功' });
      }

      if (req.method === 'DELETE') {
        const [existing] = await pool.query('SELECT id FROM services WHERE id = ?', [id]);
        if (!existing.length) return sendJson(res, 404, { code: 1, message: '服务不存在' });
        await pool.query('DELETE FROM services WHERE id = ?', [id]);
        invalidateListCache();
        return sendJson(res, 200, { code: 0, message: '删除成功' });
      }
    }

    return sendJson(res, 404, { code: 1, message: '接口不存在' });
  } catch (e) {
    console.error('API error:', e.message);
    return sendJson(res, 500, { code: 1, message: '服务器错误: ' + e.message });
  }
}

const LOGIN_HTML = path.join(__dirname, '2026服务端代码', 'login.html');

// ---------- Cookie 解析 ----------
function parseCookies(req) {
  const cookies = {};
  (req.headers.cookie || '').split(';').forEach(c => {
    const [k, v] = c.trim().split('=');
    if (k) cookies[k] = decodeURIComponent(v || '');
  });
  return cookies;
}

// ---------- 服务器 ----------
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);

  if (pathname.startsWith('/api/')) return handleApi(req, res, pathname);

  // 登录页
  if (pathname === '/login' || pathname === '/login.html') return serveHtml(res, LOGIN_HTML);

  // 后台页面需要登录验证
  if (pathname === '/admin' || pathname === '/admin.html' ||
      pathname === '/add-service' || pathname === '/add-service.html') {
    const cookies = parseCookies(req);
    if (!cookies.admin_auth || cookies.admin_auth !== '1') {
      res.writeHead(302, { 'Location': '/login' });
      return res.end();
    }
  }

  if (pathname === '/admin' || pathname === '/admin.html') return serveHtml(res, ADMIN_HTML);
  if (pathname === '/add-service' || pathname === '/add-service.html') return serveHtml(res, ADD_SERVICE_HTML);
  if (pathname === '/service-detail' || pathname === '/service-detail.html') return serveHtml(res, DETAIL_HTML);
  // 根路径 → 前端首页
  if (pathname === '/' || pathname === '/index.html') return serveHtml(res, FRONTEND_HTML);
  // 静态资源：langs/*
  if (pathname.startsWith('/langs/')) {
    const langFile = path.join(__dirname, '2026服务端代码', pathname);
    return fs.readFile(langFile, (err, buf) => {
      if (err) return sendJson(res, 404, { code: 1, message: 'File not found' });
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(buf);
    });
  }
  // 静态资源：前端 assets/*
  if (pathname.startsWith('/assets/')) {
    const assetFile = path.join(__dirname, '2026前端代码', pathname);
    const ext = path.extname(pathname).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'application/octet-stream';
    return serveStatic(req, res, assetFile, mime);
  }
  // 静态资源：前端图片
  if (pathname.startsWith('/qrcode.jpg')) {
    const imgFile = path.join(__dirname, '2026前端代码', 'qrcode.jpg');
    return serveStatic(req, res, imgFile, 'image/jpeg');
  }
  if (/^\/step[1-4]\.png$/.test(pathname)) {
    const imgFile = path.join(__dirname, '2026前端代码', pathname.slice(1));
    return serveStatic(req, res, imgFile, 'image/png');
  }
  // 上传的图片
  if (pathname.startsWith('/uploads/')) {
    const imgFile = path.join(UPLOAD_DIR, path.basename(pathname));
    const ext = path.extname(pathname).toLowerCase();
    const mime = ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.gif' ? 'image/gif' : ext === '.webp' ? 'image/webp' : 'application/octet-stream';
    return serveStatic(req, res, imgFile, mime);
  }

  sendJson(res, 404, { code: 1, message: 'Not Found' });
});

server.listen(PORT, () => {
  console.log('====================================');
  console.log('闽商普惠网站服务已启动 (MySQL)');
  console.log('  前端官网:  http://localhost:' + PORT + '/');
  console.log('  服务详情:  http://localhost:' + PORT + '/service-detail?id=1');
  console.log('  后台管理:  http://localhost:' + PORT + '/admin');
  console.log('  服务接口:  http://localhost:' + PORT + '/api/services');
  console.log('====================================');
});

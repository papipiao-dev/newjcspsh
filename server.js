/**
 * 闽商普惠网站 - 前后端一体服务器（零依赖，Node.js 原生实现）
 *
 * 启动：node server.js  （默认端口 3000，可用 PORT=8080 环境变量修改）
 *
 * 路由：
 *   / 或 /index.html        → 前端官网首页（2026前端代码/code.html）
 *   /admin 或 /admin.html   → 后台管理页（2026服务端代码/code.html）
 *   GET    /api/services        → 获取服务列表
 *   POST   /api/services        → 新增服务 {title, desc, icon, status}
 *   PUT    /api/services/:id    → 更新服务
 *   DELETE /api/services/:id    → 删除服务
 *
 * 数据持久化：data.json（与 server.js 同目录，自动创建）
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const FRONTEND_HTML = path.join(__dirname, '2026前端代码', 'code.html');
const ADMIN_HTML = path.join(__dirname, '2026服务端代码', 'code.html');
const DETAIL_HTML = path.join(__dirname, '2026前端代码', 'service-detail.html');

// ---------- 数据层 ----------
function initData() {
  return { services: [
    { id: 1, title: '信用卡申请', subtitle: '快速办理，额度高', desc: '提供多种银行信用卡在线申请服务，快速审批。', icon: 'credit_card', status: 1, created_at: '2023-10-24' },
    { id: 2, title: '个人消费贷', subtitle: '低利率，灵活还款', desc: '无抵押个人信用贷款，满足日常消费需求。', icon: 'payments', status: 1, created_at: '2023-10-22' },
    { id: 3, title: '房屋抵押贷款', subtitle: '大额长期，利率优惠', desc: '大额长期贷款，手续简便，利率优惠。', icon: 'real_estate_agent', status: 1, created_at: '2023-09-15' },
    { id: 4, title: '企业经营贷', subtitle: '额度高，放款快', desc: '助力中小微企业成长，额度高，放款快。', icon: 'store', status: 1, created_at: '2023-09-10' },
    { id: 5, title: '理财咨询', subtitle: '一对一专业服务', desc: '专业理财顾问一对一服务，定制化资产配置方案。', icon: 'account_balance', status: 1, created_at: '2023-08-28' },
    { id: 6, title: '黄金投资', subtitle: '避险保值之选', desc: '实物金、积存金等多种投资方式，避险保值。', icon: 'diamond', status: 1, created_at: '2023-07-10' }
  ], nextId: 7 };
}

function loadData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    const d = initData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));
    return d;
  }
}

function saveData(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

// ---------- 工具 ----------
function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { resolve(null); }
    });
    req.on('error', reject);
  });
}

function serveHtml(res, file) {
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 500, { code: 1, message: '页面文件不存在: ' + file });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buf);
  });
}

// ---------- API ----------
async function handleApi(req, res, pathname) {
  const db = loadData();
  const m = pathname.match(/^\/api\/services\/(\d+)$/);

  // OPTIONS 预检
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  // 列表（前端只展示已启用的）
  if (req.method === 'GET' && pathname === '/api/services') {
    return send(res, 200, { code: 0, data: db.services });
  }

  // 新增
  if (req.method === 'POST' && pathname === '/api/services') {
    const body = await readBody(req);
    if (!body || !body.title || !String(body.title).trim()) {
      return send(res, 400, { code: 1, message: '服务标题不能为空' });
    }
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const item = {
      id: db.nextId++,
      title: String(body.title).trim(),
      subtitle: String(body.subtitle || '').trim(),
      desc: String(body.desc || '').trim(),
      detail: String(body.detail || body.desc || '').trim(),
      icon: String(body.icon || 'credit_card').trim(),
      status: body.status === 0 ? 0 : 1,
      created_at: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    };
    db.services.unshift(item);
    saveData(db);
    return send(res, 200, { code: 0, data: item, message: '添加成功' });
  }

  // 更新 / 删除
  if (m) {
    const id = Number(m[1]);
    const idx = db.services.findIndex(s => s.id === id);
    if (idx === -1) return send(res, 404, { code: 1, message: '服务不存在' });

    if (req.method === 'PUT') {
      const body = await readBody(req);
      if (!body) return send(res, 400, { code: 1, message: '请求体格式错误' });
      const s = db.services[idx];
      if (body.title !== undefined) {
        if (!String(body.title).trim()) return send(res, 400, { code: 1, message: '服务标题不能为空' });
        s.title = String(body.title).trim();
      }
      if (body.subtitle !== undefined) s.subtitle = String(body.subtitle).trim();
      if (body.desc !== undefined) s.desc = String(body.desc).trim();
      if (body.icon !== undefined) s.icon = String(body.icon).trim();
      if (body.detail !== undefined) s.detail = String(body.detail).trim();
      if (body.status !== undefined) s.status = body.status ? 1 : 0;
      saveData(db);
      return send(res, 200, { code: 0, data: s, message: '更新成功' });
    }

    if (req.method === 'DELETE') {
      db.services.splice(idx, 1);
      saveData(db);
      return send(res, 200, { code: 0, message: '删除成功' });
    }
  }

  return send(res, 404, { code: 1, message: '接口不存在' });
}

// ---------- 服务器 ----------
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname);

  if (pathname.startsWith('/api/')) return handleApi(req, res, pathname);

  if (pathname === '/' || pathname === '/index.html') return serveHtml(res, FRONTEND_HTML);
  if (pathname === '/admin' || pathname === '/admin.html') return serveHtml(res, ADMIN_HTML);
  if (pathname === '/add-service' || pathname === '/add-service.html') return serveHtml(res, path.join(__dirname, '2026服务端代码', 'add-service.html'));
  if (pathname === '/service-detail' || pathname === '/service-detail.html') return serveHtml(res, DETAIL_HTML);
  // 静态资源：langs/*
  if (pathname.startsWith('/langs/')) {
    const langFile = path.join(__dirname, '2026服务端代码', pathname);
    fs.readFile(langFile, (err, buf) => {
      if (err) return send(res, 404, { code: 1, message: 'File not found' });
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(buf);
    });
    return;
  }

  send(res, 404, { code: 1, message: 'Not Found' });
});

server.listen(PORT, () => {
  console.log('====================================');
  console.log('闽商普惠网站服务已启动');
  console.log('  前端官网:  http://localhost:' + PORT + '/');
  console.log('  服务详情:  http://localhost:' + PORT + '/service-detail?id=1');
  console.log('  后台管理:  http://localhost:' + PORT + '/admin');
  console.log('  服务接口:  http://localhost:' + PORT + '/api/services');
  console.log('====================================');
});

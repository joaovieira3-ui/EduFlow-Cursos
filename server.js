/* ==========================================================================
   EduFlow — Servidor HTTP Node.js pronto para produção (Railway / Local)
   ========================================================================== */

"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const courses = require("./js/data.js");

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT_DIR = __dirname;
const MAX_BODY_BYTES = 64 * 1024;

// Armazenamento em memória das matrículas realizadas na instância
const enrollments = [];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const PUBLIC_DIRS = new Set(["css", "js", "assets"]);
const PUBLIC_FILES = new Set(["index.html"]);

function sendJSON(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(body);
}

function sendError(res, statusCode, message, details) {
  const payload = { error: message };
  if (details) payload.details = details;
  sendJSON(res, statusCode, payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Corpo da requisição excede o limite permitido."), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        reject(Object.assign(new Error("JSON inválido."), { statusCode: 400 }));
      }
    });

    req.on("error", (err) => reject(err));
  });
}

function validateEnrollmentPayload(body) {
  const errors = {};
  const courseId = typeof body.courseId === "string" ? body.courseId.trim() : "";
  const studentName = typeof body.studentName === "string" ? body.studentName.trim() : "";
  const studentEmail = typeof body.studentEmail === "string" ? body.studentEmail.trim() : "";
  const studentPhone = typeof body.studentPhone === "string" ? body.studentPhone.trim() : "";
  const acceptedTerms = body.acceptedTerms === true;

  const course = courses.find((c) => c.id === courseId);
  if (!course) {
    errors.courseId = "Curso selecionado não encontrado.";
  }

  if (!studentName || studentName.length < 3 || !studentName.includes(" ")) {
    errors.studentName = "Informe nome e sobrenome válidos.";
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(studentEmail)) {
    errors.studentEmail = "Informe um endereço de e-mail válido.";
  }

  const phoneDigits = studentPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    errors.studentPhone = "Informe um telefone com DDD (10 ou 11 dígitos).";
  }

  if (!acceptedTerms) {
    errors.acceptedTerms = "É necessário aceitar os termos de uso.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    course,
    clean: {
      courseId,
      studentName,
      studentEmail,
      studentPhone
    }
  };
}

function filterCourses(urlObj) {
  const category = (urlObj.searchParams.get("category") || "Todos").trim();
  const q = (urlObj.searchParams.get("q") || "").trim().toLowerCase();

  return courses.filter((course) => {
    if (category && category !== "Todos" && course.category !== category) {
      return false;
    }
    if (!q) return true;
    const syllabusText = Array.isArray(course.syllabus)
      ? course.syllabus.map((m) => `${m.title} ${m.detail}`).join(" ")
      : "";
    const haystack = `${course.title} ${course.category} ${course.instructor} ${course.shortSummary} ${course.level} ${syllabusText}`.toLowerCase();
    return haystack.includes(q);
  });
}

function isAllowedStaticPath(relPath) {
  const normalized = relPath.replace(/^\/+/, "");
  if (normalized === "" || PUBLIC_FILES.has(normalized)) return true;
  const firstSegment = normalized.split("/")[0];
  return PUBLIC_DIRS.has(firstSegment);
}

function serveStaticFile(req, res, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(safePath);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Caminho inválido.");
    return;
  }

  const normalized = path.posix.normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, "");
  if (!isAllowedStaticPath(normalized)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Recurso não encontrado.");
    return;
  }

  const filePath = path.join(ROOT_DIR, normalized);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Acesso negado.");
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      // Fallback para SPA caso seja uma rota HTML desconhecida sem extensão
      if (!path.extname(filePath) && req.method === "GET") {
        const indexPath = path.join(ROOT_DIR, "index.html");
        fs.readFile(indexPath, (idxErr, html) => {
          if (idxErr) {
            res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Página não encontrada.");
            return;
          }
          res.writeHead(200, {
            "Content-Type": MIME_TYPES[".html"],
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "SAMEORIGIN"
          });
          res.end(html);
        });
        return;
      }

      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Arquivo não encontrado.");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const cacheControl =
      ext === ".html" ? "no-cache" : "public, max-age=86400";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Content-Length": stats.size,
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    });

    if (req.method === "HEAD") {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      }
      res.end("Erro ao ler arquivo.");
    });
    stream.pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const hostHeader = req.headers.host || `localhost:${PORT}`;
  const urlObj = new URL(req.url || "/", `http://${hostHeader}`);
  const { pathname } = urlObj;

  // Rotas de API
  if (pathname === "/api/health" && req.method === "GET") {
    sendJSON(res, 200, {
      status: "ok",
      service: "eduflow",
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (pathname === "/api/courses" && req.method === "GET") {
    const filtered = filterCourses(urlObj);
    sendJSON(res, 200, { courses: filtered, total: filtered.length });
    return;
  }

  if (pathname === "/api/enrollments" && req.method === "GET") {
    sendJSON(res, 200, { enrollments, total: enrollments.length });
    return;
  }

  if (pathname === "/api/enrollments" && req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const validation = validateEnrollmentPayload(body);

      if (!validation.valid) {
        sendError(res, 400, "Dados de inscrição inválidos.", validation.errors);
        return;
      }

      const protocol = `EF-2026-${crypto.randomInt(1000, 10000)}`;
      const record = {
        id: crypto.randomUUID(),
        courseId: validation.course.id,
        courseTitle: validation.course.title,
        price: validation.course.price,
        studentName: validation.clean.studentName,
        studentEmail: validation.clean.studentEmail,
        studentPhone: validation.clean.studentPhone,
        protocol,
        enrolledAt: new Date().toISOString()
      };

      enrollments.push(record);
      sendJSON(res, 201, { enrollment: record });
    } catch (err) {
      sendError(res, err.statusCode || 500, err.message || "Erro interno ao registrar inscrição.");
    }
    return;
  }

  if (pathname.startsWith("/api/")) {
    sendError(res, 404, "Endpoint da API não encontrado.");
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Método não permitido.");
    return;
  }

  serveStaticFile(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`EduFlow servidor ativo em http://${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`Recebido ${signal}. Encerrando servidor EduFlow...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

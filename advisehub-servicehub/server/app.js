const express = require('express');
const path = require('path');
const { dbAll, dbGet, dbRun } = require('./db');
const { validateCreatePayload, validateUpdatePayload } = require('./validators');

const ADVISOR_ACCESS_TOKEN = process.env.ADVISOR_TOKEN || 'MSA-ADV-2026';

function mapRowToDto(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    studentName: row.student_name,
    studentEmail: row.student_email,
    courseCode: row.course_code,
    category: row.category,
    urgency: row.urgency,
    description: row.description,
    status: row.status,
    advisorName: row.advisor_name || '',
    advisorNote: row.advisor_note || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function createApp() {
  const app = express();

  // Security headers middleware
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self';"
    );
    next();
  });

  app.use(express.json({ limit: '32kb' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  /**
   * Authorization middleware for J3 Advisor actions (PATCH / DELETE)
   */
  function requireAdvisorAuth(req, res, next) {
    const token = req.headers['x-advisor-token'];
    if (!token || token !== ADVISOR_ACCESS_TOKEN) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Valid Advisor Access Token (X-Advisor-Token) is required to review, update, or delete requests.'
      });
    }
    next();
  }

  /**
   * J1: Browse, Search, and Filter Advising Requests
   * GET /api/requests?search=&category=&urgency=&status=
   */
  app.get('/api/requests', async (req, res, next) => {
    try {
      const { search = '', category = '', urgency = '', status = '' } = req.query;
      const clauses = [];
      const params = [];

      if (category.trim()) {
        clauses.push('category = ?');
        params.push(category.trim());
      }
      if (urgency.trim()) {
        clauses.push('urgency = ?');
        params.push(urgency.trim());
      }
      if (status.trim()) {
        clauses.push('status = ?');
        params.push(status.trim());
      }
      if (search.trim()) {
        const likeTerm = `%${search.trim()}%`;
        clauses.push('(student_id LIKE ? OR student_name LIKE ? OR course_code LIKE ? OR description LIKE ?)');
        params.push(likeTerm, likeTerm, likeTerm, likeTerm);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = await dbAll(
        `SELECT * FROM advising_requests ${whereSql} ORDER BY id DESC`,
        params
      );

      res.status(200).json({
        count: rows.length,
        data: rows.map(mapRowToDto)
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * J1: Inspect a single Advising Request by ID
   * GET /api/requests/:id
   */
  app.get('/api/requests/:id', async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: 'Bad Request',
          message: 'Request ID must be a positive integer.'
        });
      }

      const row = await dbGet('SELECT * FROM advising_requests WHERE id = ?', [id]);
      if (!row) {
        return res.status(404).json({
          error: 'Not Found',
          message: `Advising request #${id} was not found.`
        });
      }

      res.status(200).json({ data: mapRowToDto(row) });
    } catch (err) {
      next(err);
    }
  });

  /**
   * J2: Create / Submit a new Advising Request
   * POST /api/requests
   */
  app.post('/api/requests', async (req, res, next) => {
    try {
      const validation = validateCreatePayload(req.body);
      if (!validation.isValid) {
        return res.status(400).json({
          error: 'Validation Failed',
          message: 'Please correct the highlighted form fields before submitting.',
          fields: validation.errors
        });
      }

      const {
        studentId,
        studentName,
        studentEmail,
        courseCode,
        category,
        urgency,
        description
      } = validation.cleaned;

      // Business Rule check: Prevent duplicate active request in the same category for the same student
      const duplicateActive = await dbGet(
        `SELECT id, status FROM advising_requests
         WHERE student_id = ? AND category = ? AND status IN ('Open', 'In Review')`,
        [studentId, category]
      );

      if (duplicateActive) {
        return res.status(409).json({
          error: 'Conflict',
          message: `Student ${studentId} already has an active (${duplicateActive.status}) request (#${duplicateActive.id}) in category "${category}".`
        });
      }

      const result = await dbRun(
        `INSERT INTO advising_requests (
          student_id, student_name, student_email, course_code,
          category, urgency, description, status, advisor_name, advisor_note,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Open', '', '', datetime('now'), datetime('now'))`,
        [studentId, studentName, studentEmail, courseCode, category, urgency, description]
      );

      const createdRow = await dbGet('SELECT * FROM advising_requests WHERE id = ?', [result.lastID]);
      res.status(201).json({
        message: 'Advising request submitted and saved persistently.',
        data: mapRowToDto(createdRow)
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * J3: Authorized Advisor Review, Status Progression, or Resolution Update
   * PATCH /api/requests/:id
   */
  app.patch('/api/requests/:id', requireAdvisorAuth, async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: 'Bad Request',
          message: 'Request ID must be a positive integer.'
        });
      }

      const existing = await dbGet('SELECT * FROM advising_requests WHERE id = ?', [id]);
      if (!existing) {
        return res.status(404).json({
          error: 'Not Found',
          message: `Advising request #${id} does not exist.`
        });
      }

      const validation = validateUpdatePayload(req.body, existing);
      if (!validation.isValid) {
        const statusCode = validation.isBusinessRuleViolation ? 422 : 400;
        return res.status(statusCode).json({
          error: validation.isBusinessRuleViolation ? 'Business Rule Violation' : 'Validation Failed',
          message: 'Unable to update advising request due to validation or business rule constraints.',
          fields: validation.errors
        });
      }

      const { status, advisorName, advisorNote, urgency } = validation.cleaned;

      await dbRun(
        `UPDATE advising_requests
         SET status = ?, advisor_name = ?, advisor_note = ?, urgency = ?, updated_at = datetime('now')
         WHERE id = ?`,
        [status, advisorName, advisorNote, urgency, id]
      );

      const updatedRow = await dbGet('SELECT * FROM advising_requests WHERE id = ?', [id]);
      res.status(200).json({
        message: `Advising request #${id} updated to "${status}".`,
        data: mapRowToDto(updatedRow)
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * CRUD Delete: Authorized Advisor can remove obsolete/test records
   * DELETE /api/requests/:id
   */
  app.delete('/api/requests/:id', requireAdvisorAuth, async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: 'Bad Request',
          message: 'Request ID must be a positive integer.'
        });
      }

      const existing = await dbGet('SELECT * FROM advising_requests WHERE id = ?', [id]);
      if (!existing) {
        return res.status(404).json({
          error: 'Not Found',
          message: `Advising request #${id} does not exist.`
        });
      }

      await dbRun('DELETE FROM advising_requests WHERE id = ?', [id]);
      res.status(200).json({
        message: `Advising request #${id} deleted permanently.`,
        deletedId: id
      });
    } catch (err) {
      next(err);
    }
  });

  // Controlled JSON Error Handler
  app.use((err, req, res, next) => {
    console.error('[Server Error]:', err.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An unexpected server error occurred while processing your request.'
    });
  });

  return app;
}

module.exports = { createApp, ADVISOR_ACCESS_TOKEN };

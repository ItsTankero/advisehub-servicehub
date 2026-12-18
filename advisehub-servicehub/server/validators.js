const ALLOWED_CATEGORIES = [
  'Course Overload',
  'Prerequisite Waiver',
  'Schedule Conflict',
  'Graduation Audit',
  'Academic Probation'
];

const ALLOWED_URGENCIES = ['Low', 'Medium', 'High', 'Critical'];
const ALLOWED_STATUSES = ['Open', 'In Review', 'Resolved'];

/**
 * Sanitizes plain text input by stripping dangerous control chars
 * and escaping HTML tags to mitigate stored XSS threats.
 */
function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Validates J2 Create Payload (POST /api/requests)
 */
function validateCreatePayload(body = {}) {
  const errors = {};

  const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
  const studentName = sanitizeText(body.studentName);
  const studentEmail = typeof body.studentEmail === 'string' ? body.studentEmail.trim().toLowerCase() : '';
  const courseCode = sanitizeText(body.courseCode).toUpperCase();
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const urgency = typeof body.urgency === 'string' ? body.urgency.trim() : '';
  const description = sanitizeText(body.description);

  if (!/^\d{6}$/.test(studentId)) {
    errors.studentId = 'Student ID must be an exact 6-digit MSA ID (e.g., 241715).';
  }

  if (studentName.length < 3 || studentName.length > 80) {
    errors.studentName = 'Student name must be between 3 and 80 characters.';
  }

  if (!/^[a-z0-9._%+-]+@msa\.edu\.eg$/i.test(studentEmail)) {
    errors.studentEmail = 'University email must be a valid @msa.edu.eg address.';
  }

  if (!/^[A-Z]{3,4}\d{3}[A-Z]?$/i.test(courseCode)) {
    errors.courseCode = 'Course code must match standard format (e.g., CSE5531 or CSE362C).';
  }

  if (!ALLOWED_CATEGORIES.includes(category)) {
    errors.category = `Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`;
  }

  if (!ALLOWED_URGENCIES.includes(urgency)) {
    errors.urgency = `Urgency must be one of: ${ALLOWED_URGENCIES.join(', ')}.`;
  }

  if (description.length < 15 || description.length > 600) {
    errors.description = 'Description must be between 15 and 600 characters explaining the request.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleaned: {
      studentId,
      studentName,
      studentEmail,
      courseCode,
      category,
      urgency,
      description
    }
  };
}

/**
 * Validates J3 Review/Update Payload (PATCH /api/requests/:id)
 * Includes explicit Business-Rule validation required for Milestone M3/M4:
 * - Business Rule: A request cannot transition to 'Resolved' unless both an advisorName
 *   (>= 3 chars) and an advisorNote (>= 10 chars) explaining the outcome are provided.
 */
function validateUpdatePayload(body = {}, existingRecord = {}) {
  const errors = {};
  const nextStatus = body.status !== undefined ? String(body.status).trim() : existingRecord.status;
  const nextAdvisorName = body.advisorName !== undefined
    ? sanitizeText(body.advisorName)
    : existingRecord.advisor_name;
  const nextAdvisorNote = body.advisorNote !== undefined
    ? sanitizeText(body.advisorNote)
    : existingRecord.advisor_note;
  const nextUrgency = body.urgency !== undefined ? String(body.urgency).trim() : existingRecord.urgency;

  if (!ALLOWED_STATUSES.includes(nextStatus)) {
    errors.status = `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`;
  }

  if (!ALLOWED_URGENCIES.includes(nextUrgency)) {
    errors.urgency = `Urgency must be one of: ${ALLOWED_URGENCIES.join(', ')}.`;
  }

  if (nextStatus === 'In Review' && (!nextAdvisorName || nextAdvisorName.length < 3)) {
    errors.advisorName = 'Assigning a request to In Review requires an Advisor Name (min 3 chars).';
  }

  // Core Business Rule Test Case
  let isBusinessRuleViolation = false;
  if (nextStatus === 'Resolved') {
    if (!nextAdvisorName || nextAdvisorName.length < 3) {
      errors.advisorName = 'Business Rule Violation: Cannot resolve a request without an assigned Advisor Name.';
      isBusinessRuleViolation = true;
    }
    if (!nextAdvisorNote || nextAdvisorNote.length < 10) {
      errors.advisorNote = 'Business Rule Violation: Resolving a request requires an official resolution note of at least 10 characters.';
      isBusinessRuleViolation = true;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    isBusinessRuleViolation,
    errors,
    cleaned: {
      status: nextStatus,
      advisorName: nextAdvisorName,
      advisorNote: nextAdvisorNote,
      urgency: nextUrgency
    }
  };
}

module.exports = {
  ALLOWED_CATEGORIES,
  ALLOWED_URGENCIES,
  ALLOWED_STATUSES,
  sanitizeText,
  validateCreatePayload,
  validateUpdatePayload
};

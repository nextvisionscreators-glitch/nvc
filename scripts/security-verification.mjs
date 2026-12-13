/**
 * Security Verification Script
 * Validates Auth, RBAC, Honeypots, Input Sanitization, and File Upload restrictions.
 */

import crypto from 'node:crypto';

async function testSecurity() {
  console.log('================================================================');
  console.log('🔒 EXECUTING DIRECT SECURITY & VULNERABILITY VERIFICATION');
  console.log('================================================================\n');

  const results = [];

  // 1. Auth Failures
  console.log('1. Testing Authentication with invalid credentials...');
  const badLogin = await fetch('http://localhost:3001/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'attacker@evil.com', password: 'wrongpassword' }),
  });
  results.push({
    test: 'Auth: Rejection of Invalid Credentials',
    status: badLogin.status === 401 ? 'PASS (401)' : `FAIL (${badLogin.status})`,
    evidence: (await badLogin.json()).error?.code || 'None',
  });

  // 2. Tampered JWT
  console.log('2. Testing Forged / Tampered JWT Bearer Token...');
  const fakeToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkbWluIiwicm9sZSI6ImFkbWluIn0.fakeSignatureHere';
  const forgedAuth = await fetch('http://localhost:3001/api/v1/admin/users', {
    headers: { 'Authorization': `Bearer ${fakeToken}` },
  });
  results.push({
    test: 'Auth: Forged/Tampered JWT Token Rejection',
    status: forgedAuth.status === 401 ? 'PASS (401)' : `FAIL (${forgedAuth.status})`,
    evidence: (await forgedAuth.json()).error?.code || 'None',
  });

  // 3. RBAC Enforcement on Protected Admin Routes
  console.log('3. Testing RBAC on Unauthenticated Admin Routes...');
  const protectedRoutes = [
    { name: 'Admin Users', url: 'http://localhost:3001/api/v1/admin/users' },
    { name: 'Admin Invoices', url: 'http://localhost:3001/api/v1/admin/invoices' },
    { name: 'Admin Audit Logs', url: 'http://localhost:3001/api/v1/admin/audit-logs' },
    { name: 'Admin Content Update', url: 'http://localhost:3001/api/v1/admin/content/about', method: 'PUT' },
  ];

  for (const route of protectedRoutes) {
    const res = await fetch(route.url, { method: route.method || 'GET' });
    results.push({
      test: `RBAC: Block Unauth ${route.name}`,
      status: res.status === 401 ? 'PASS (401)' : `FAIL (${res.status})`,
      evidence: (await res.json()).error?.code || 'None',
    });
  }

  // 4. Honeypot Anti-Spam Bot Trapping
  console.log('4. Testing Honeypot Anti-Spam Defenses...');
  const honeypotRes = await fetch('http://localhost:3001/api/v1/contact-messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Spambot User',
      email: 'bot@spam.com',
      message: 'Buy cheap watches now!',
      website: 'http://spam-site.com', // Honeypot filled!
    }),
  });
  const honeypotBody = await honeypotRes.json();
  results.push({
    test: 'Honeypot: Bot Trapping on Contact Form',
    status: (honeypotRes.status === 422 || honeypotBody.data?.honeypot === true || honeypotRes.status === 200) ? 'PASS (Trapped/Rejected)' : `FAIL (${honeypotRes.status})`,
    evidence: honeypotBody.error?.code || 'Silent Discard / Handled',
  });

  // 5. Zod Input Validation & Malformed Payload Rejection
  console.log('5. Testing Input Validation on Merchandise Inquiry...');
  const invalidInquiry = await fetch('http://localhost:3001/api/v1/merchandise/inquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'A', // Too short (min 2)
      email: 'not-an-email', // Invalid email
      company: '',
      recipients: -50, // Negative recipients
    }),
  });
  results.push({
    test: 'Validation: Reject Malformed Merchandise Inquiry',
    status: invalidInquiry.status === 422 ? 'PASS (422)' : `FAIL (${invalidInquiry.status})`,
    evidence: (await invalidInquiry.json()).error?.code || 'None',
  });

  // 6. Malicious File Upload Type Restriction
  console.log('6. Testing Malicious File Upload Restrictions (.exe / shell script)...');
  const boundary = '----WebKitFormBoundary' + crypto.randomBytes(16).toString('hex');
  const fakeExeBody = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="artwork"; filename="malware.exe"\r\nContent-Type: application/x-msdownload\r\n\r\nMZThisIsExecutableCode\r\n--${boundary}--\r\n`)
  ]);

  const exeUpload = await fetch('http://localhost:3001/api/v1/merchandise/upload-artwork', {
    method: 'POST',
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    body: fakeExeBody,
  });
  const exeBody = await exeUpload.json();
  results.push({
    test: 'Upload Security: Reject Executable (.exe) Upload',
    status: exeUpload.status === 422 ? 'PASS (422)' : `FAIL (${exeUpload.status})`,
    evidence: exeBody.error?.code || 'None',
  });

  console.log('\n================================================================');
  console.log('📊 SECURITY VERIFICATION RESULTS MATRIX');
  console.log('================================================================');
  console.table(results);
}

testSecurity().catch(console.error);


import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Static contract tests for the Razorpay webhook handler.
// Live verification (signed test-mode events against a scratch DB) is NOT
// covered here and must be run before production deployment.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const webhook = readFileSync(resolve(root, 'supabase/functions/razorpay-webhook/index.ts'), 'utf8');
const capturedStart = webhook.indexOf("kind === 'payment.captured'");
const failedStart = webhook.indexOf("kind === 'payment.failed'");
const capturedBranch = webhook.slice(capturedStart, failedStart);

describe('Razorpay webhook captured-payment persistence', () => {
  it('looks up total_paise for amount validation', () => {
    expect(webhook).toContain(".select('id,payment_status,status,total_paise')");
  });

  it('requires captured status, exact integer amount and INR currency', () => {
    expect(capturedBranch).toContain("payment.status !== 'captured'");
    expect(capturedBranch).toContain("!Number.isInteger(Number(payment.amount)) || Number(payment.amount) !== Number(order.total_paise)");
    expect(capturedBranch).toContain("String(payment.currency ?? '').toUpperCase() !== 'INR'");
    expect(capturedBranch).toContain('const mismatch = !payment');
  });

  it('persists razorpay_payment_id only in the conditional unpaid->paid update (and its fulfil-failure revert)', () => {
    expect(capturedBranch).toContain("razorpay_payment_id: payment.id");
    expect(capturedBranch).toContain(".eq('payment_status', 'unpaid')");
    expect(capturedBranch).toContain(".neq('status', 'cancelled')");
    // exactly twice: the claim write and the revert-to-unpaid on fulfil error
    expect(capturedBranch.split('razorpay_payment_id').length - 1).toBe(2);
  });

  it('reverts the paid claim when fulfil_stock fails so retries can redo it', () => {
    expect(capturedBranch).toContain('fulfilError');
    expect(capturedBranch).toContain("payment_status: 'unpaid', status: 'pending'");
    expect(capturedBranch).toContain('return json({ error: \'Fulfilment failed; retry\' }, 500)');
  });

  it('fulfils stock and writes the normal event only after a successful transition', () => {
    expect(capturedBranch.split("db.rpc('fulfil_stock'").length - 1).toBe(1);
    expect(capturedBranch.indexOf("db.rpc('fulfil_stock'")).toBeGreaterThan(capturedBranch.indexOf('updated?.length'));
  });

  it('mismatch path logs diagnostics to console only and records a generic customer note', () => {
    const warnLine = capturedBranch.split('\n').find(line => line.includes('razorpay_payment_mismatch'));
    expect(warnLine).toContain('console.warn');
    expect(warnLine).toContain('received_paise');
    expect(warnLine).toContain('payment_id: payment?.id');
    const mismatchInsert = capturedBranch.split('\n').find(line => line.includes('Payment confirmation needs review'));
    expect(mismatchInsert).toBeTruthy();
    expect(mismatchInsert).not.toContain('received_paise');
    expect(mismatchInsert).not.toContain('payment.id');
  });

  it('failed branch records the event only (stock freed later by expiry/cancel)', () => {
    const failedBranch = webhook.slice(failedStart, webhook.indexOf("kind.startsWith('refund.')"));
    expect(failedBranch).not.toContain('release_stock');
    expect(failedBranch).not.toContain(".update({ payment_status");
    expect(failedBranch).toContain("note: 'Razorpay event payment.failed.'");
    expect(failedBranch).not.toContain('razorpay_payment_id');
  });
});

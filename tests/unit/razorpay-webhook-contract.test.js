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

  it('persists razorpay_payment_id only in the conditional unpaid->paid update', () => {
    expect(capturedBranch).toContain("razorpay_payment_id: payment.id");
    expect(capturedBranch).toContain(".eq('payment_status', 'unpaid')");
    expect(capturedBranch.split('razorpay_payment_id').length - 1).toBe(1);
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

  it('failed branch is unchanged (unconditional release, no conditional mechanism)', () => {
    const failedBranch = webhook.slice(failedStart, webhook.indexOf("kind.startsWith('refund.')"));
    expect(failedBranch).toContain("db.rpc('release_stock', { items })");
    expect(failedBranch).toContain(".update({ payment_status: 'unpaid' }).eq('id', order.id)");
    expect(failedBranch).not.toContain('total_paise');
    expect(failedBranch).not.toContain('razorpay_payment_id');
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLoan } from '../dist/services/loanCalculator.js';

test('FLAT interest loan calculation is mathematically exact', () => {
  const res = calculateLoan({
    principal: 20000,
    tenureMonths: 3,
    annualInterestRate: 18,
    interestType: 'FLAT',
    processingFeePct: 2,
    frequency: 'MONTHLY',
  });

  // 20000 * 0.18 * (3/12) = 900
  assert.equal(res.totalInterest, 900);
  assert.equal(res.processingFee, 400);
  assert.equal(res.totalRepayment, 20900);
  assert.equal(res.numberOfInstalments, 3);
  assert.equal(res.schedule.length, 3);
  const sumSchedule = res.schedule.reduce((acc, s) => acc + s.totalDue, 0);
  assert.equal(Math.round(sumSchedule), 20900);
});

test('REDUCING interest loan calculation amortizes principal to zero', () => {
  const res = calculateLoan({
    principal: 30000,
    tenureMonths: 6,
    annualInterestRate: 20,
    interestType: 'REDUCING',
    processingFeePct: 1.5,
    frequency: 'MONTHLY',
  });

  assert.equal(res.processingFee, 450);
  assert.equal(res.schedule.length, 6);
  const totalPrincipalPaid = res.schedule.reduce((acc, s) => acc + s.principalComponent, 0);
  assert.equal(Math.round(totalPrincipalPaid), 30000);
});

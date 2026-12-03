const assert = require('node:assert/strict');

async function main() {
  const { LeadScoringService } = await import('../dist/leads/leadScoringService.js');
  const { isDbOnline } = await import('../dist/db/client.js');

  for (let i = 0; i < 30 && !isDbOnline(); i++) {
    await new Promise((r) => setTimeout(r, 100));
  }

  let passed = 0;
  let failed = 0;

  async function runTest(name, fn) {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err);
      failed++;
    }
  }

  console.log('=== CRM PREDICTIVE LEAD SCORING TESTS ===');

  await runTest('Empty history returns 50% baseline with Low confidence', async () => {
    const res = LeadScoringService.computeBayesianProbability({ source: 'Website' }, []);
    assert.equal(res.probability, 50);
    assert.equal(res.confidence, 'Low');
    assert.equal(res.sampleSize, 0);
    assert.deepEqual(res.factors, []);
  });

  await runTest('Positive historical win rates boost probability and emit positive factors', async () => {
    const history = [
      ...Array.from({ length: 12 }, () => ({ source: 'Website', utm_campaign: 'q4_launch', isWon: true })),
      ...Array.from({ length: 10 }, () => ({ source: 'Cold Call', utm_campaign: 'outbound', isWon: false })),
    ];
    const res = LeadScoringService.computeBayesianProbability(
      { source: 'Website', utm_campaign: 'q4_launch' },
      history
    );
    assert.ok(res.probability > 85, `Expected >85%, got ${res.probability}`);
    assert.equal(res.confidence, 'High');
    assert.equal(res.sampleSize, 22);
    assert.ok(res.factors.some((f) => f.variable === 'source' && f.impact === 'positive'));
  });

  await runTest('Negative historical win rates lower probability and emit negative factors', async () => {
    const history = [
      ...Array.from({ length: 6 }, () => ({ source: 'Referral', isWon: true })),
      ...Array.from({ length: 8 }, () => ({ source: 'Cold Call', isWon: false })),
    ];
    const res = LeadScoringService.computeBayesianProbability({ source: 'Cold Call' }, history);
    assert.ok(res.probability < 20, `Expected <20%, got ${res.probability}`);
    assert.equal(res.confidence, 'Medium');
    assert.ok(res.factors.some((f) => f.variable === 'source' && f.impact === 'negative'));
  });

  await runTest('Authorization: Customer role is blocked from getPredictiveLeadScore (403)', async () => {
    await assert.rejects(
      () =>
        LeadScoringService.getPredictiveLeadScore(
          { id: 'cust-1', tenantId: 'tenant-acme', role: 'Customer', name: 'Cust', email: 'c@test.com' },
          'lead-1'
        ),
      (err) => err && err.status === 403
    );
  });

  console.log(`\nPredictive Lead Scoring Test Summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import { Router, Request, Response } from 'express';
import { extractSecurityContext } from '../security/authorizationPolicy.js';
import { RenewalService } from './renewalService.js';
import { CustomerHealthService } from './customerHealthService.js';
import { CustomerSatisfactionService } from './customerSatisfactionService.js';
import { CustomerRetentionActionService } from './customerRetentionActionService.js';
import { CustomerGrowthService } from './customerGrowthService.js';

export const customerSuccessRouter = Router();

function sendCsErr(res: Response, err: any) {
  const status = err?.status || 500;
  res.status(status).json({
    success: false,
    code: err?.code || 'CUSTOMER_SUCCESS_ERROR',
    message: err?.message || 'Unexpected customer success error.',
  });
}

// Customer Health, Engagement & Retention Risk
customerSuccessRouter.get('/customers/:customerId/overview', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerHealthService.getOverview(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.post('/customers/:customerId/health/assess', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerHealthService.assessAndPersistHealth(user, String(req.params.customerId));
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/retention-risk', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerHealthService.getRetentionRisk(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/portfolio-risk', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerHealthService.getPortfolioRisk(user, req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Renewal Portfolio (must be declared before /renewals/:renewalId)
customerSuccessRouter.get('/renewals/upcoming', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.listUpcomingRenewals(user, req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/renewals/overdue', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.listOverdueRenewals(user, req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Renewal CRUD
customerSuccessRouter.get('/customers/:customerId/renewals', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.listCustomerRenewals(user, String(req.params.customerId), req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.post('/customers/:customerId/renewals', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.createRenewal(user, String(req.params.customerId), req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/renewals/:renewalId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.getRenewal(user, String(req.params.renewalId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.patch('/renewals/:renewalId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.updateRenewal(user, String(req.params.renewalId), req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.post('/renewals/:renewalId/cancel', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await RenewalService.cancelRenewal(user, String(req.params.renewalId), req.body?.notes);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Phase 5B: AI-Assisted Customer Satisfaction, Complaint Themes, Trends, Feedback & History
customerSuccessRouter.post('/customers/:customerId/satisfaction/assess', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.assessSatisfaction(user, String(req.params.customerId));
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/satisfaction', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.getLatestSatisfaction(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/complaint-themes', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.getComplaintThemes(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/satisfaction/trends', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.getTrends(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/intelligence/history', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.getHistory(user, String(req.params.customerId), req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.post('/insights/:insightId/feedback', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.submitFeedback(user, String(req.params.insightId), req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/insights/:insightId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerSatisfactionService.getInsightById(user, String(req.params.insightId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Phase 5C: Consolidated Success Overview (zero LLM calls)
customerSuccessRouter.get('/customers/:customerId/success-overview', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  const customerId = String(req.params.customerId);
  try {
    const [overview, satisfaction, complaintThemes, trends, renewals, retentionActions, growthOpportunities, successActions] =
      await Promise.all([
        CustomerHealthService.getOverview(user, customerId),
        CustomerSatisfactionService.getLatestSatisfaction(user, customerId),
        CustomerSatisfactionService.getComplaintThemes(user, customerId),
        CustomerSatisfactionService.getTrends(user, customerId),
        RenewalService.listCustomerRenewals(user, customerId, { limit: 20, offset: 0 }),
        CustomerRetentionActionService.listRetentionActions(user, customerId, { limit: 20, offset: 0 }),
        CustomerGrowthService.listGrowthOpportunities(user, customerId, { limit: 20, offset: 0 }),
        CustomerRetentionActionService.listSuccessActions(user, customerId, { limit: 20, offset: 0 }),
      ]);
    res.json({
      success: true,
      data: {
        overview,
        satisfaction,
        complaintThemes,
        trends,
        renewals: renewals.items,
        retentionActions: retentionActions.items,
        growthOpportunities: growthOpportunities.items,
        successActions: successActions.items,
      },
    });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Phase 5C: Retention Recommendations
customerSuccessRouter.post('/customers/:customerId/retention-actions/assess', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.assessRetentionActions(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/retention-actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.listRetentionActions(user, String(req.params.customerId), req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/retention-actions/:recommendationId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.getRetentionAction(user, String(req.params.recommendationId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.patch('/retention-actions/:recommendationId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.updateRetentionAction(user, String(req.params.recommendationId), req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Phase 5C: Growth Opportunities
customerSuccessRouter.post('/customers/:customerId/growth-opportunities/assess', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerGrowthService.assessGrowthOpportunities(user, String(req.params.customerId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/growth-opportunities', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerGrowthService.listGrowthOpportunities(user, String(req.params.customerId), req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/growth-opportunities/:opportunityId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerGrowthService.getGrowthOpportunity(user, String(req.params.opportunityId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.patch('/growth-opportunities/:opportunityId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerGrowthService.updateGrowthOpportunity(user, String(req.params.opportunityId), req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Phase 5C: Customer Success Actions (backed by crm_activities)
customerSuccessRouter.post('/customers/:customerId/success-actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.createSuccessAction(user, String(req.params.customerId), req.body || {});
    res.status(201).json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/customers/:customerId/success-actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.listSuccessActions(user, String(req.params.customerId), req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/success-actions/:actionId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.getSuccessAction(user, String(req.params.actionId));
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.patch('/success-actions/:actionId', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.updateSuccessAction(user, String(req.params.actionId), req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

// Phase 5C: Portfolio Views
customerSuccessRouter.get('/portfolio/retention-actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.listPortfolioRetentionActions(user, req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/portfolio/growth-opportunities', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerGrowthService.listPortfolioGrowthOpportunities(user, req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

customerSuccessRouter.get('/portfolio/success-actions', async (req: Request, res: Response) => {
  const user = extractSecurityContext(req);
  if (!user) return res.status(401).json({ success: false, message: 'Authentication required' });
  try {
    const data = await CustomerRetentionActionService.listPortfolioActions(user, req.query);
    res.json({ success: true, data });
  } catch (err) {
    sendCsErr(res, err);
  }
});

import { Router } from 'express';
import { analyzeConversation, getConversation, getDashboardSummary, listConversations } from '../controllers/conversationController.js';
import { listIncidents, updateIncidentStatus } from '../controllers/incidentController.js';
import { POLICIES, POLICY_VERSION } from '../config/policies.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok', service: 'voiceguard-api' }));
router.get('/dashboard/summary', getDashboardSummary);
router.get('/policies', (_req, res) => res.json({ policyVersion: POLICY_VERSION, items: POLICIES }));
router.post('/conversations/analyze', analyzeConversation);
router.get('/conversations', listConversations);
router.get('/conversations/:id', getConversation);
router.get('/incidents', listIncidents);
router.patch('/incidents/:id/status', updateIncidentStatus);

export default router;

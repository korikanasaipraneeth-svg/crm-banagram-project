import { Router } from 'express';
import { crmDataCore } from '../../core/crmDataCore.js';
export const webhookRouter = Router();
// Helper to find customer by phone and log timeline event
function logMessageToTimeline(phone, channel, messageBody, messageId) {
    try {
        // Basic phone matching - in production, this would use normalized E.164 phone numbers
        const customers = crmDataCore.getCustomers();
        const customer = customers.find(c => c.phone && (c.phone.includes(phone) || phone.includes(c.phone)));
        if (customer) {
            crmDataCore.addTimelineEvent(customer.id, {
                type: 'Message Received',
                title: `Inbound ${channel.toUpperCase()} Message`,
                description: messageBody,
                actor: customer.name,
                metadata: { channel, messageId, phone }
            });
            console.log(`[WEBHOOK] Mapped ${channel} message to Customer ${customer.id}`);
        }
        else {
            console.log(`[WEBHOOK] Could not map ${channel} message from ${phone} to any CRM contact.`);
        }
    }
    catch (err) {
        console.error(`[WEBHOOK] Error logging message to timeline:`, err);
    }
}
// ==============================================================================
// 1. WhatsApp Webhook (Meta Cloud API)
// ==============================================================================
// Verification endpoint for Meta
webhookRouter.get('/whatsapp', (req, res) => {
    const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token === verifyToken) {
        console.log('[WEBHOOK] WhatsApp webhook verified successfully.');
        res.status(200).send(challenge);
    }
    else {
        console.warn('[WEBHOOK] WhatsApp webhook verification failed.');
        res.sendStatus(403);
    }
});
// Message receipt endpoint for Meta
webhookRouter.post('/whatsapp', (req, res) => {
    const body = req.body;
    if (body.object === 'whatsapp_business_account') {
        body.entry?.forEach((entry) => {
            const changes = entry.changes?.[0]?.value;
            if (changes?.messages) {
                const msg = changes.messages[0];
                console.log(`[WEBHOOK] WhatsApp Inbound Message from ${msg.from}:`, msg.text?.body);
                logMessageToTimeline(msg.from, 'whatsapp', msg.text?.body || '[Media/Non-text Message]', msg.id);
            }
            if (changes?.statuses) {
                const status = changes.statuses[0];
                console.log(`[WEBHOOK] WhatsApp Message Status Update [${status.id}]: ${status.status}`);
                // Status tracking would ideally update a 'Messages' table. For now we log it.
            }
        });
        res.sendStatus(200);
    }
    else {
        res.sendStatus(404);
    }
});
// ==============================================================================
// 2. SMS Webhook (Twilio)
// ==============================================================================
webhookRouter.post('/sms', (req, res) => {
    const { MessageStatus, MessageSid, From, Body } = req.body;
    if (MessageStatus) {
        console.log(`[WEBHOOK] Twilio SMS Status Update [${MessageSid}]: ${MessageStatus}`);
    }
    else if (From && Body) {
        console.log(`[WEBHOOK] Twilio Inbound SMS from ${From}:`, Body);
        logMessageToTimeline(From, 'sms', Body, MessageSid);
    }
    // Twilio expects TwiML or a 200 OK for status callbacks
    res.status(200).send('<Response></Response>');
});

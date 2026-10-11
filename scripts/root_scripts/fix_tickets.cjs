const fs = require('fs');

const platformServicePath = 'backend/src/platform/platformService.ts';
let platformCode = fs.readFileSync(platformServicePath, 'utf8');

if (!platformCode.includes('static addPlatformTicket(')) {
  const methodToAdd = `
  static addPlatformTicket(ticket: PlatformTicketRecord) {
    memoryTickets.unshift(ticket);
  }
`;
  platformCode = platformCode.replace(
    'static async getPlatformTickets',
    methodToAdd + '\n  static async getPlatformTickets'
  );
  
  if (!platformCode.includes('export interface PlatformTicketRecord')) {
     platformCode = platformCode.replace('interface PlatformTicketRecord', 'export interface PlatformTicketRecord');
  }

  fs.writeFileSync(platformServicePath, platformCode);
  console.log('Added addPlatformTicket to PlatformService');
}

const orgAdminServicePath = 'backend/src/orgadmin/orgAdminService.ts';
let orgCode = fs.readFileSync(orgAdminServicePath, 'utf8');

if (!orgCode.includes('PlatformService.addPlatformTicket')) {
  // We need to import PlatformService inside orgAdminService if it's not imported
  if (!orgCode.includes('PlatformService')) {
    orgCode = "import { PlatformService } from '../platform/platformService.js';\n" + orgCode;
  }
  
  const injectCode = `
      // Sync to platform admin
      try {
        const orgProfile = await this.getOrganizationProfile(tenantId);
        PlatformService.addPlatformTicket({
          id: newTkt.id,
          organizationId: tenantId,
          organizationName: orgProfile.name || tenantId,
          requester: actor.name,
          category: newTkt.category,
          priority: newTkt.priority as any,
          status: newTkt.status as any,
          assignedTo: 'Unassigned',
          slaHours: 24,
          slaStatus: 'WITHIN_SLA',
          description: newTkt.subject + '\\n' + newTkt.description,
          createdAt: newTkt.createdAt,
          updatedAt: newTkt.updatedAt,
        });
      } catch (err) {
        console.error('Failed to sync ticket to platform', err);
      }
  `;
  
  orgCode = orgCode.replace(
    'memorySupportTickets[tenantId] = list;',
    'memorySupportTickets[tenantId] = list;' + injectCode
  );
  fs.writeFileSync(orgAdminServicePath, orgCode);
  console.log('Injected platform sync into OrgAdminService.createSupportTicket');
}

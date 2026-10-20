const fs = require('fs');

// 1. Patch regionalRoutes.ts
{
  const filePath = 'backend/src/regional/regionalRoutes.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';
  
  const searchStr = `  res.setHeader('Content-Type', 'text/event-stream');${target}  res.setHeader('Cache-Control', 'no-cache');${target}  res.setHeader('Connection', 'keep-alive');${target}  res.flushHeaders();${target}${target}  res.write(\`data: \${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\\n\\n\`);${target}${target}  const heartbeat = setInterval(() => {${target}    try { res.write(': heartbeat\\n\\n'); } catch (_) {}${target}  }, 25000);${target}${target}  req.on('close', () => clearInterval(heartbeat));`;

  const replaceStr = `  res.setHeader('Content-Type', 'text/event-stream');${target}  res.setHeader('Cache-Control', 'no-cache, no-transform');${target}  res.setHeader('Connection', 'keep-alive');${target}  res.setHeader('X-Accel-Buffering', 'no');${target}  res.flushHeaders();${target}${target}  res.write(\`data: \${JSON.stringify({ type: 'CONNECTED', tenantId, timestamp: new Date().toISOString() })}\\n\\n\`);${target}${target}  const heartbeat = setInterval(() => {${target}    try { res.write(': heartbeat\\n\\n'); } catch (_) {}${target}  }, 25000);${target}${target}  const eventListener = (event: any) => {${target}    try {${target}      if (!event) return;${target}      const eventTenant = event.organizationId || event.tenantId;${target}      if (eventTenant && eventTenant !== tenantId) return;${target}      res.write(\`data: \${JSON.stringify(event)}\\n\\n\`);${target}    } catch (_) {}${target}  };${target}${target}  regionalEventEmitter.on('regional-update', eventListener);${target}${target}  req.on('close', () => {${target}    clearInterval(heartbeat);${target}    regionalEventEmitter.off('regional-update', eventListener);${target}  });`;

  if (content.includes(searchStr)) {
    content = content.replace(searchStr, replaceStr);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Successfully patched regionalRoutes.ts');
  } else {
    console.log('regionalRoutes.ts already patched or target not matched');
  }
}

// 2. Patch teamRoutes.ts
{
  const filePath = 'backend/src/team/teamRoutes.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  const oldTeamStr = `  const forwardEvent = (eventType: string) => (payload: any) => {${target}    try {${target}      if (!tenantId || !payload || !payload.tenantId || payload.tenantId === tenantId) {${target}        res.write(\`data: \${JSON.stringify({ type: eventType, data: payload, timestamp: new Date().toISOString() })}\\n\\n\`);${target}      }${target}    } catch (_) {}${target}  };`;

  const newTeamStr = `  const forwardEvent = (eventType: string) => (payload: any) => {${target}    try {${target}      const payloadTenant = payload?.organizationId || payload?.tenantId;${target}      if (payloadTenant && payloadTenant !== tenantId) return;${target}      res.write(\`data: \${JSON.stringify({ type: eventType, data: payload, timestamp: new Date().toISOString() })}\\n\\n\`);${target}    } catch (_) {}${target}  };${target}${target}  const onTeamUpdate = (event: any) => {${target}    try {${target}      if (!event) return;${target}      const eventTenant = event.organizationId || event.tenantId;${target}      if (eventTenant && eventTenant !== tenantId) return;${target}      res.write(\`data: \${JSON.stringify(event)}\\n\\n\`);${target}    } catch (_) {}${target}  };`;

  if (content.includes(oldTeamStr)) {
    content = content.replace(oldTeamStr, newTeamStr);
    // Also add to event listeners and cleanup
    content = content.replace(
      `  teamEventEmitter.on('notifications:cleared', onNotificationCleared);`,
      `  teamEventEmitter.on('notifications:cleared', onNotificationCleared);${target}  teamEventEmitter.on('team-update', onTeamUpdate);`
    );
    content = content.replace(
      `    teamEventEmitter.off('notifications:cleared', onNotificationCleared);`,
      `    teamEventEmitter.off('notifications:cleared', onNotificationCleared);${target}    teamEventEmitter.off('team-update', onTeamUpdate);`
    );
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Successfully patched teamRoutes.ts');
  } else {
    console.log('teamRoutes.ts already patched or target not matched');
  }
}

// 3. Patch notificationService.ts
{
  const filePath = 'frontend/src/services/notificationService.ts';
  let content = fs.readFileSync(filePath, 'utf8');
  const target = content.includes('\r\n') ? '\r\n' : '\n';

  // Check if processedEventIds already added
  if (!content.includes('processedEventIds')) {
    content = content.replace(
      `  private isSyncing = false;`,
      `  private isSyncing = false;${target}  private processedEventIds = new Set<string>();`
    );

    const oldHandle = `  private handleRealtimeEvent(event: CrmRealtimeEvent) {${target}    if (!event || !event.type || event.type === 'handshake') return;`;
    const newHandle = `  private handleRealtimeEvent(event: CrmRealtimeEvent) {${target}    if (!event || !event.type) return;${target}    const ignorableTypes = ['handshake', 'ping', 'heartbeat', 'connected', 'status', 'keepalive'];${target}    if (ignorableTypes.includes(event.type.toLowerCase())) return;${target}${target}    const eventKey = event.id || (event.seq ? \`seq-\${event.seq}\` : null);${target}    if (eventKey) {${target}      if (this.processedEventIds.has(eventKey)) return;${target}      this.processedEventIds.add(eventKey);${target}      if (this.processedEventIds.size > 1000) {${target}        const firstKey = this.processedEventIds.values().next().value;${target}        if (firstKey) this.processedEventIds.delete(firstKey);${target}      }${target}    }`;

    content = content.replace(oldHandle, newHandle);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Successfully patched notificationService.ts');
  } else {
    console.log('notificationService.ts already patched');
  }
}

console.log('Phase E patching complete.');

const fs = require('fs');
let api = fs.readFileSync('frontend/src/services/customerAccountApi.ts', 'utf8');

const apiInjection = `
  async completeTask(id: string, taskId: string): Promise<any> {
    const res = await fetch(\`/api/v1/customer-account/accounts/\${id}/tasks/\${taskId}/complete\`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) throw new Error('Failed to verify task on server');
    const json = await res.json();
    return json.task;
  },

  async getTimeline`;

if (!api.includes('completeTask(')) {
    api = api.replace("async getTimeline", apiInjection);
    fs.writeFileSync('frontend/src/services/customerAccountApi.ts', api);
    console.log('Added completeTask to customerAccountApi');
} else {
    console.log('API method exists');
}

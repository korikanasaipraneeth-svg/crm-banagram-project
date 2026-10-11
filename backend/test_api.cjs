
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1LWxpYW0iLCJ0ZW5hbnRJZCI6InRlbmFudC1hY21lIiwicm9sZSI6IlNhbGVzIEV4ZWN1dGl2ZSIsIm5hbWUiOiJMaWFtIENvb3BlciIsImVtYWlsIjoibGlhbUBhcnNwY3JtLmxvY2FsIiwiaXNzIjoiYXJzcC1jcm0tYXV0aC1zZXJ2ZXIiLCJhdWQiOiJhcnNwLWNybS1hcGkiLCJpYXQiOjE3OTE2NDkyMTIsImV4cCI6MTc5MTY1MjgxMn0.c85gPLWWeYUGH3VsnefW48szIrffFG24JlHEwrpLmNM';
fetch('http://localhost:3001/api/v1/leads', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ name: 'Test Lead API 2', email: 'testlead2@api.local', company: 'API Corp 2', source: 'API' })
}).then(r => r.json()).then(console.log).catch(console.error);


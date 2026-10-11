
const { genericInsert } = require('./dist/db/genericCrud.js');
async function test() {
  const result = await genericInsert('customers', { name: 'Test', email: 'test@example.com' });
  console.log('Result:', result);
}
test();


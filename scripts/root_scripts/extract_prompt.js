const readline = require('readline');
const fs = require('fs');

const fileStream = fs.createReadStream('C:/Users/korik/.gemini/antigravity/brain/6b156237-37b2-4c96-b739-b1b7bc7accc0/.system_generated/logs/transcript_full.jsonl');
const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

rl.on('line', (line) => {
  if (line.includes('"step_index":3171')) {
    try {
      const obj = JSON.parse(line);
      fs.writeFileSync('full_customer_prompt.txt', obj.content);
      console.log('Successfully wrote full prompt, length:', obj.content.length);
      process.exit(0);
    } catch (e) {
      console.error(e);
    }
  }
});

import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverScript = path.join(__dirname, 'holidays-mcp-server.mjs');

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [serverScript],
});

const client = new Client({
  name: 'holidays-mcp-verifier',
  version: '1.0.0',
});

await client.connect(transport);

try {
  const { tools } = await client.listTools();
  const toolNames = tools.map((t) => t.name).sort();
  assert.deepEqual(toolNames, ['is_holiday', 'list_holidays']);
  console.log('1) tools/list OK:', toolNames.join(', '));

  const badCountry = await client.callTool({
    name: 'list_holidays',
    arguments: { countryCode: 'VNM', year: 2026 },
  });
  assert.equal(badCountry.isError, true);
  assert.match(badCountry.content[0].text, /Country code 'VNM' is not valid/);
  console.log('2) Friendly invalid country error OK:', badCountry.content[0].text);

  const badDate = await client.callTool({
    name: 'is_holiday',
    arguments: { countryCode: 'VN', date: '2026-02-30' },
  });
  assert.equal(badDate.isError, true);
  assert.match(badDate.content[0].text, /not a real calendar date/);
  console.log('3) Friendly invalid date error OK:', badDate.content[0].text);

  const listResult = await client.callTool({
    name: 'list_holidays',
    arguments: { countryCode: 'VN', year: 2026 },
  });
  assert.notEqual(listResult.isError, true);
  assert.match(listResult.content[0].text, /Public holidays for VN in 2026/);
  console.log('4) list_holidays(VN, 2026) OK:\n' + listResult.content[0].text.split('\n').slice(0, 5).join('\n'));

  const checkHoliday = await client.callTool({
    name: 'is_holiday',
    arguments: { countryCode: 'VN', date: '2026-09-02' },
  });
  assert.notEqual(checkHoliday.isError, true);
  assert.match(checkHoliday.content[0].text, /IS a public holiday in VN/);
  console.log('5) is_holiday(VN, 2026-09-02) OK:', checkHoliday.content[0].text);

  const checkRegular = await client.callTool({
    name: 'is_holiday',
    arguments: { countryCode: 'VN', date: '2026-03-15' },
  });
  assert.notEqual(checkRegular.isError, true);
  assert.match(checkRegular.content[0].text, /NOT a public holiday in VN/);
  console.log('6) is_holiday(VN, 2026-03-15) OK:', checkRegular.content[0].text);

  console.log('\nAll MCP server checks passed.');
} finally {
  await client.close();
}

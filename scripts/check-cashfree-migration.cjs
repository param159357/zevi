const fs = require('node:fs');
const migration=process.argv.includes('--installed') ? '' : fs.readFileSync('supabase/migrations/20260927132703_cashfree_collection.sql','utf8');
const test=fs.readFileSync('supabase/tests/cashfree_collection.sql','utf8');
fs.writeFileSync('supabase/cashfree-migration-check.sql','begin;\n'+migration+'\n'+test+"\nrollback;\nselect 'Cashfree migration and transactional checks passed; all fixtures rolled back' as result;\n");

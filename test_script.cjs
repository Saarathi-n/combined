const sqlite3 = require(process.env.TEMP + '/sqlite-test/node_modules/sqlite3').verbose();
const path = require('path');
const os = require('os');
const fs = require('fs');

const dbPath = path.join(os.homedir(), 'AppData', 'Roaming', 'com.intentflow.app', 'intentflow.db');
const dbPath2 = path.join(os.homedir(), 'AppData', 'Roaming', 'com.intentflow.dev', 'intentflow.db');
const actualPath = fs.existsSync(dbPath) ? dbPath : dbPath2;

const db = new sqlite3.Database(actualPath);
db.all('SELECT metadata FROM activities WHERE app_name LIKE \'%whatsapp%\' AND metadata IS NOT NULL ORDER BY start_time DESC LIMIT 10', [], (err, rows) => {
    if (err) {
        console.error(err);
        return;
    }
    const out = [];
    for (const row of rows) {
        try {
            const metaStr = row.metadata instanceof Buffer ? row.metadata.toString() : row.metadata;
            const meta = JSON.parse(metaStr);
            if (meta && meta.screen_text) {
                out.push(meta.screen_text);
            }
        } catch (e) {
            console.error(e);
        }
    }
    fs.writeFileSync('c:/Users/Saarathi N/Downloads/intent-flow-main/debug_ocr.json', JSON.stringify(out, null, 2));
});
db.close();

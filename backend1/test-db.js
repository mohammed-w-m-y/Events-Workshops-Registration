
const db = require("./config/db");

async function testConnection() {
    try {
        const [rows] = await db.query("SELECT VERSION() AS version");

        console.log("MySQL Connected Successfully!");
        console.log("Database Version:", rows[0].version);
    } catch (error) {
        console.log("Database Connection Failed!");
        console.log(error.message);
    } finally {
        await db.end();
    }
}

testConnection();

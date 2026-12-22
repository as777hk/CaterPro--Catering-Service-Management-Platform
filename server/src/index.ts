import "dotenv/config";
import {app} from "./app.js";
import {env} from "./config/env.js";
import {ensureIndexes,mongoClient} from "./config/database.js";
await ensureIndexes();
const server=app.listen(env.PORT,()=>console.log(`CaterPro API listening on port ${env.PORT}`));
async function shutdown(){server.close(async()=>{await mongoClient.close();process.exit(0);});}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);

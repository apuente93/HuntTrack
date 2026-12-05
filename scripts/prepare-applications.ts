import { prepareApplicationQueue } from "@/lib/application-preparation";
import { db } from "@/lib/db";

prepareApplicationQueue(process.argv.includes("--dry-run"))
  .then(result => console.log(JSON.stringify(result)))
  .catch(() => {
    console.error("Application preparation failed.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

import { runMiaScenarios } from "@/lib/mia/scenarios";

runMiaScenarios()
  .then((notes) => {
    for (const note of notes) console.log(note);
    console.log(`${notes.length} scénarios passés`);
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "scénarios interrompus");
    process.exitCode = 1;
  });

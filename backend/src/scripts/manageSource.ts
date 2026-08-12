/**
 * Petit outil en ligne de commande pour gérer les sources (connecteurs)
 * sans passer par l'API HTTP — pratique pour le bootstrap initial d'une
 * démonstration.
 *
 * Usage :
 *   npm run source:create -- --name "Odoo 19 - Démo"
 *   npm run source:list
 *   npm run source:rotate -- --id <sourceId>
 */
import { createSource, listSources, rotateApiKey } from "../storage/sourceStore";

const [, , command, ...args] = process.argv;

function getArg(flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

function printUsage(): void {
  console.log(`Usage :
  npm run source:create -- --name "Odoo 19 - Démo"
  npm run source:list
  npm run source:rotate -- --id <sourceId>`);
}

function main(): void {
  switch (command) {
    case "create": {
      const name = getArg("--name");
      if (!name) {
        console.error("Erreur : --name est requis.");
        printUsage();
        process.exit(1);
      }
      const { source, apiKey } = createSource(name);
      console.log("Source créée :");
      console.log(JSON.stringify(source, null, 2));
      console.log("\nClé d'API (à conserver précieusement, elle ne sera plus jamais affichée) :");
      console.log(apiKey);
      console.log("\nÀ renseigner côté connecteur (ex: Odoo) dans les paramètres Audit Shield.");
      break;
    }
    case "list": {
      console.log(JSON.stringify(listSources(), null, 2));
      break;
    }
    case "rotate": {
      const id = getArg("--id");
      if (!id) {
        console.error("Erreur : --id est requis.");
        printUsage();
        process.exit(1);
      }
      const apiKey = rotateApiKey(id);
      if (!apiKey) {
        console.error("Source introuvable.");
        process.exit(1);
      }
      console.log("Nouvelle clé d'API (l'ancienne est désormais invalide) :");
      console.log(apiKey);
      break;
    }
    default: {
      printUsage();
      process.exit(command ? 1 : 0);
    }
  }
}

main();

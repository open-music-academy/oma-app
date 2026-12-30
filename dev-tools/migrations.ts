import url from 'node:url';
import path from 'node:path';
import { EOL } from 'node:os';
import inquirer from 'inquirer';
import { normalizedGlob } from './helpers.ts';
import { MongoDBStorage, Umzug, type RunnableMigration } from 'umzug';
import { MongoClient, ServerApiVersion, type Db } from 'mongodb';

type Migration = { name?: string; up(): Promise<void>; down(): Promise<void> };
type MigrationInfo = { name: string; filePath: string; migration?: Migration; isExecuted?: boolean };

export async function runInteractiveMigrations({
  migrationsDirectory,
  migrationFileNamePattern,
  recursive = false
}: {
  migrationsDirectory: string;
  migrationFileNamePattern: RegExp;
  recursive?: boolean;
}) {
  let mongoClient: MongoClient | undefined;

  try {
    const migrationFiles = await normalizedGlob(
      path.join(migrationsDirectory, recursive ? './**/*.{js,ts}' : './*.{js,ts}')
    );
    const migrationInfos: MigrationInfo[] = migrationFiles
      .filter(fileName => migrationFileNamePattern.test(path.basename(fileName)))
      .sort()
      .map(fileName => ({
        name: path.parse(fileName).name,
        filePath: path.resolve(fileName)
      }));

    const { connectionString, migrationsCollection } = await inquirer.prompt([
      {
        message: 'Connection string:',
        name: 'connectionString',
        type: 'input',
        filter: (s: string) => (s || '').trim(),
        validate: (s: string) => (!s || !s.trim() ? 'Please provide a value' : true)
      },
      {
        message: 'Migrations collection name:',
        name: 'migrationsCollection',
        type: 'input',
        default: 'migrations',
        filter: (s: string) => (s || '').trim(),
        validate: (s: string) => (!s || !s.trim() ? 'Please provide a value' : true)
      }
    ]);

    mongoClient = await MongoClient.connect(connectionString, { serverApi: ServerApiVersion.v1 });
    const client = mongoClient;

    await Promise.all(
      migrationInfos.map(async info => {
        const MigrationClass: new (db: Db, client: MongoClient) => Migration = (
          await import(url.pathToFileURL(info.filePath).href)
        ).default;
        const instance = new MigrationClass(client.db(), client);
        instance.name = info.name;
        info.migration = instance;
      })
    );

    const umzug = new Umzug({
      migrations: migrationInfos.map(info => info.migration as RunnableMigration<unknown>),
      storage: new MongoDBStorage({ collection: mongoClient.db().collection(migrationsCollection) }),
      logger: console
    });

    umzug.on('migrated', ({ name }) => console.log(`Finished migrating ${name}`));

    const executedMigrationNames = (await umzug.executed()).map(migration => migration.name);

    migrationInfos.forEach(info => {
      info.isExecuted = executedMigrationNames.includes(info.name);
    });

    const migrationChoices = migrationInfos.map(info => ({
      name: `${info.isExecuted ? '🔄' : '  '} ${info.name}`,
      value: info.name
    }));

    const { migrationsToRun, isConfirmed } = await inquirer.prompt<{ migrationsToRun: string[]; isConfirmed: boolean }>(
      [
        {
          message: 'Migrations to run:',
          name: 'migrationsToRun',
          type: 'checkbox',
          choices: migrationChoices,
          pageSize: migrationChoices.length + 1,
          loop: false
        },
        {
          when: currentAnswers => !!currentAnswers.migrationsToRun!.length,
          message: currentAnswers =>
            [
              'You have selected the follwing migrations:',
              ...currentAnswers.migrationsToRun!,
              'Do you want to run them now?'
            ].join(EOL),
          name: 'isConfirmed',
          type: 'confirm'
        }
      ]
    );

    if (!isConfirmed) {
      console.log('No migration will be run, quitting');
      return;
    }

    console.log(`Running ${migrationsToRun.length} ${migrationsToRun.length === 1 ? 'migration' : 'migrations'}`);
    await umzug.up({ migrations: migrationsToRun, rerun: 'ALLOW' });
  } finally {
    await mongoClient?.close();
  }
}

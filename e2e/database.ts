import fs from "fs";
import path from "path";

const E2E_DIRECTORY_NAME = ".e2e";
const E2E_DATABASE_FILE_NAME = "properties.db";
const SQLITE_SIDECAR_SUFFIXES = ["", "-journal", "-shm", "-wal"];

export function getE2eArtifactsDir() {
  return path.resolve(process.cwd(), E2E_DIRECTORY_NAME);
}

export function getE2eDatabasePath() {
  return path.join(getE2eArtifactsDir(), E2E_DATABASE_FILE_NAME);
}

export function assertE2eDatabasePath(databasePath: string, e2eArtifactsDir = getE2eArtifactsDir()) {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(databasePath)) {
    throw new Error("E2E database cleanup only accepts a local path.");
  }

  const resolvedArtifactsDir = path.resolve(e2eArtifactsDir);
  const resolvedDatabasePath = path.resolve(databasePath);
  const relativePath = path.relative(resolvedArtifactsDir, resolvedDatabasePath);
  const isInsideArtifactsDir = relativePath && !relativePath.startsWith(`..${path.sep}`) && !path.isAbsolute(relativePath);

  if (!isInsideArtifactsDir) {
    throw new Error("E2E database cleanup only accepts paths inside the dedicated .e2e directory.");
  }

  return resolvedDatabasePath;
}

export function cleanupE2eDatabase(databasePath = getE2eDatabasePath()) {
  const safeDatabasePath = assertE2eDatabasePath(databasePath);

  for (const suffix of SQLITE_SIDECAR_SUFFIXES) {
    const cleanupPath = assertE2eDatabasePath(`${safeDatabasePath}${suffix}`);
    fs.rmSync(cleanupPath, { force: true });
  }
}

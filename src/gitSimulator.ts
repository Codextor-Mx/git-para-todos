import LightningFS from "@isomorphic-git/lightning-fs";
import { Buffer } from "buffer/";
import {
  add,
  commit,
  currentBranch,
  init,
  log,
  readBlob,
  readTree,
  statusMatrix,
} from "isomorphic-git";
import {
  commitSubject,
  formatLog,
  formatStatus,
  type GitOutputLine,
} from "./gitOutput";

// isomorphic-git uses Buffer to read Git objects and the index in the browser.
if (!("Buffer" in globalThis)) {
  Object.assign(globalThis, { Buffer });
}

export type TerminalResult = {
  command: string;
  output: GitOutputLine[];
  isError: boolean;
};

const storageName = "git-para-todos-practice";
const fs = new LightningFS(storageName, { defer: true });
const dir = "/Proyecto";
const repository = { fs, dir };
const readmeName = "README.md";
const branchName = "main";
const practiceAuthor = {
  name: "Estudiante de Git Para Todos",
  email: "estudiante@example.invalid",
};

let commandQueue = Promise.resolve();

async function exists(filepath: string) {
  try {
    await fs.promises.stat(filepath);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

async function branchState() {
  const branch = (await currentBranch(repository)) ?? branchName;
  const hasCommits = Boolean(
    await currentBranch({ ...repository, test: true }),
  );
  return { branch, hasCommits };
}

async function executeCommand(command: string): Promise<TerminalResult> {
  const tokens = command.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
  const [program, action, ...args] = tokens.map((token) =>
    token.replace(
      /"([^"]*)"|'([^']*)'/g,
      (_, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted,
    ),
  );
  const success = (...output: GitOutputLine[]) => ({
    command,
    output,
    isError: false,
  });
  const error = (...output: GitOutputLine[]) => ({
    command,
    output,
    isError: true,
  });
  const unavailable = () =>
    error(["Comando u opción fuera de los ejercicios de esta terminal."]);

  if (tokens.join("").replace(/\s/g, "") !== command.replace(/\s/g, "")) {
    return error(["Cierra las comillas antes de ejecutar el comando."]);
  }
  if (program !== "git") {
    return error(["Los comandos de esta terminal empiezan con git."]);
  }
  if (action === "stats") {
    return error(
      [
        "git: 'stats' is not a git command. See 'git --help'.",
        "git: «stats» no es un comando de Git. Consulta «git --help».",
      ],
      [""],
      ["The most similar command is", "El comando más parecido es"],
      ["\tstatus"],
    );
  }
  if (!["init", "status", "add", "commit", "log"].includes(action)) {
    return unavailable();
  }

  const initialized = await exists(dir + "/.git/HEAD");
  if (action === "init") {
    if (args.length) return unavailable();
    if (initialized) {
      return success([
        "Reinitialized existing Git repository in " + dir + "/.git/",
        "Se reinicializó el repositorio Git existente en " + dir + "/.git/",
      ]);
    }

    if (!(await exists(dir))) await fs.promises.mkdir(dir);
    const readmePath = dir + "/" + readmeName;
    if (!(await exists(readmePath))) {
      await fs.promises.writeFile(
        readmePath,
        "# Lista de compras\n\n- Leche\n",
        { mode: 0o644 },
      );
    }
    await init({ ...repository, defaultBranch: branchName });
    await fs.promises.flush();
    return success([
      "Initialized empty Git repository in " + dir + "/.git/",
      "Se creó un repositorio Git vacío en " + dir + "/.git/",
    ]);
  }

  if (!initialized) {
    return error([
      "fatal: not a git repository (or any of the parent directories): .git",
      "Error fatal: no se encontró un repositorio Git (.git) en esta carpeta ni en sus carpetas superiores.",
    ]);
  }

  switch (action) {
    case "status": {
      const short = args.includes("-s") || args.includes("--short");
      const showBranch = args.includes("-b") || args.includes("--branch");
      if (
        args.some((arg) => !["-s", "--short", "-b", "--branch"].includes(arg))
      ) {
        return unavailable();
      }

      const { branch, hasCommits } = await branchState();
      const rows = await statusMatrix({ ...repository, refresh: false });
      return success(
        ...formatStatus(rows, branch, hasCommits, { short, showBranch }),
      );
    }

    case "add": {
      const paths = args[0] === "--" ? args.slice(1) : args;
      if (!paths.length) {
        return success(
          [
            "Nothing specified, nothing added.",
            "Como no indicaste archivos, no se preparó ninguno.",
          ],
          [
            "hint: Maybe you wanted to say 'git add .'?",
            "Sugerencia: ¿Querías escribir «git add .»?",
          ],
          [
            'hint: Disable this message with "git config set advice.addEmptyPathspec false"',
            'Sugerencia: desactiva este mensaje con "git config set advice.addEmptyPathspec false".',
          ],
        );
      }
      const missing = paths.find(
        (path) =>
          ![readmeName, "./" + readmeName, ".", "--all", "-A"].includes(path),
      );
      const missingPath = (path: string) =>
        error([
          "fatal: pathspec '" + path + "' did not match any files",
          "Error fatal: la ruta «" + path + "» no coincide con ningún archivo.",
        ]);
      if (missing !== undefined) {
        return missing.startsWith("-") ? unavailable() : missingPath(missing);
      }
      if (!(await exists(dir + "/" + readmeName))) {
        return missingPath(readmeName);
      }
      await add({ ...repository, filepath: readmeName });
      await fs.promises.flush();
      return success();
    }

    case "commit": {
      if (args[0] === "-m" && args.length === 1) {
        return error([
          "error: switch `m' requires a value",
          "Error: la opción -m requiere un valor.",
        ]);
      }
      if (args.length && (args[0] !== "-m" || args.length !== 2))
        return unavailable();

      const { branch, hasCommits } = await branchState();
      const rows = await statusMatrix({ ...repository, refresh: false });
      if (!rows.some(([, head, , index]) => head !== index)) {
        return error(
          ...formatStatus(rows, branch, hasCommits, { forCommit: true }),
        );
      }
      if (!args.length) {
        return error(
          [
            "error: Terminal is dumb, but EDITOR unset",
            "Error: la terminal es básica y la variable EDITOR no está configurada.",
          ],
          [
            "Please supply the message using either -m or -F option.",
            "Proporciona el mensaje con la opción -m o -F.",
          ],
        );
      }
      const message = args[1].trim();
      if (!message) {
        return error([
          "Aborting commit due to empty commit message.",
          "Se canceló el commit porque el mensaje estaba vacío.",
        ]);
      }

      const oid = await commit({
        ...repository,
        message,
        author: practiceAuthor,
        disallowEmpty: true,
      });
      await fs.promises.flush();

      const root = hasCommits ? "" : " (root-commit)";
      const subject = commitSubject(message);
      const header: GitOutputLine = [
        "[" + branch + root + " " + oid.slice(0, 7) + "] " + subject,
        (hasCommits ? "Commit creado en " : "Primer commit en ") +
          branch +
          ": " +
          subject,
      ];
      const newFiles = rows.filter(
        ([, head, , index]) => head === 0 && index !== 0,
      );
      if (!newFiles.length) return success(header);

      const { tree } = await readTree({ ...repository, oid });
      let insertions = 0;
      const fileModes: GitOutputLine[] = [];
      for (const [path] of newFiles) {
        const { blob } = await readBlob({ ...repository, oid, filepath: path });
        const text = new TextDecoder().decode(blob);
        if (text)
          insertions += text.split("\n").length - Number(text.endsWith("\n"));
        const entry = tree.find((item) => item.path === path);
        if (entry) {
          fileModes.push([
            " create mode " + entry.mode + " " + path,
            "Archivo creado con modo " + entry.mode + ": " + path,
          ]);
        }
      }
      const count = newFiles.length;
      const stats =
        " " + count + (count === 1 ? " file changed" : " files changed");
      const added =
        ", " +
        insertions +
        (insertions === 1 ? " insertion(+)" : " insertions(+)");
      const translatedStats =
        count + (count === 1 ? " archivo cambiado" : " archivos cambiados");
      const translatedAdded =
        ", " +
        insertions +
        (insertions === 1 ? " línea añadida (+)" : " líneas añadidas (+)");
      return success(
        header,
        [stats + added, translatedStats + translatedAdded],
        ...fileModes,
      );
    }

    case "log": {
      const oneline = args[0] === "--oneline";
      if (args.length && (!oneline || args.length > 1)) return unavailable();

      const { branch, hasCommits } = await branchState();
      if (!hasCommits) {
        return error([
          "fatal: your current branch '" +
            branch +
            "' does not have any commits yet",
          "Error fatal: la rama actual «" +
            branch +
            "» todavía no tiene commits.",
        ]);
      }
      return success(...formatLog(await log(repository), branch, oneline));
    }

    default:
      return unavailable();
  }
}

export function runGitCommand(input: string): Promise<TerminalResult> {
  const command = input.trim();
  const execute = () => executeCommand(command);

  // Keep each command together when different terminals or tabs use the same repo.
  const result = commandQueue
    .then(
      () =>
        navigator.locks?.request(storageName + "-command", execute) ??
        execute(),
    )
    .catch((error: unknown): TerminalResult => {
      console.error("Error en el repositorio de práctica", error);
      return {
        command,
        output: [
          [
            "No se pudo acceder al repositorio de práctica. Vuelve a intentar el comando.",
          ],
        ],
        isError: true,
      };
    });

  commandQueue = result.then(() => {});
  return result;
}

import type { ReadCommitResult, StatusRow } from "isomorphic-git";

export type GitOutputLine = [text: string, translation?: string];

export function formatStatus(
  rows: StatusRow[],
  branch: string,
  hasCommits: boolean,
  options: { short?: boolean; showBranch?: boolean; forCommit?: boolean } = {},
): GitOutputLine[] {
  const staged: GitOutputLine[] = [];
  const unstaged: GitOutputLine[] = [];
  const untracked: string[] = [];
  const shortEntries: GitOutputLine[] = [];
  const labels = {
    A: ["new file:", "Archivo nuevo"],
    D: ["deleted:", "Archivo eliminado"],
    M: ["modified:", "Archivo modificado"],
  };

  for (const [path, head, working, index] of rows) {
    const stagedCode =
      index === head ? " " : index === 0 ? "D" : head === 0 ? "A" : "M";
    const unstagedCode =
      index === 0 || working === index ? " " : working === 0 ? "D" : "M";

    if (stagedCode !== " ") {
      const [english, spanish] = labels[stagedCode];
      staged.push(["\t" + english.padEnd(12) + path, spanish + ": " + path]);
    }
    if (unstagedCode !== " ") {
      const [english, spanish] = labels[unstagedCode];
      unstaged.push(["\t" + english.padEnd(12) + path, spanish + ": " + path]);
    }
    if (stagedCode !== " " || unstagedCode !== " ") {
      const changes = [];
      if (stagedCode !== " ")
        changes.push(labels[stagedCode][1] + " (preparado)");
      if (unstagedCode !== " ")
        changes.push(labels[unstagedCode][1] + " (sin preparar)");
      shortEntries.push([
        stagedCode + unstagedCode + " " + path,
        changes.join(", ") + ": " + path,
      ]);
    }
    if (index === 0 && working !== 0) untracked.push(path);
  }

  const lines: GitOutputLine[] = [];
  if (options.short) {
    if (options.showBranch) {
      lines.push(
        hasCommits
          ? ["## " + branch, "Rama: " + branch]
          : [
              "## No commits yet on " + branch,
              "Todavía no hay commits en " + branch,
            ],
      );
    }
    return [
      ...lines,
      ...shortEntries,
      ...untracked.map(
        (path): GitOutputLine => [
          "?? " + path,
          "Archivo sin seguimiento: " + path,
        ],
      ),
    ];
  }

  lines.push(["On branch " + branch, "En la rama " + branch]);
  if (!hasCommits) {
    lines.push(
      [""],
      options.forCommit
        ? ["Initial commit", "Primer commit"]
        : ["No commits yet", "Todavía no hay commits"],
    );
  }
  if (staged.length) {
    const unstage =
      options.forCommit || !hasCommits
        ? "git rm --cached <file>..."
        : "git restore --staged <file>...";
    lines.push(
      [""],
      [
        "Changes to be committed:",
        "Cambios preparados para el próximo commit:",
      ],
      [
        '  (use "' + unstage + '" to unstage)',
        '(Usa "' + unstage + '" para dejar de preparar los cambios.)',
      ],
      ...staged,
    );
  }
  if (unstaged.length) {
    lines.push(
      [""],
      [
        "Changes not staged for commit:",
        "Cambios aún sin preparar para el próximo commit:",
      ],
      [
        '  (use "git add <file>..." to update what will be committed)',
        '(Usa "git add <file>..." para preparar los cambios que quieres guardar.)',
      ],
      [
        '  (use "git restore <file>..." to discard changes in working directory)',
        '(Usa "git restore <file>..." para descartar cambios en tu carpeta de trabajo.)',
      ],
      ...unstaged,
    );
  }
  if (untracked.length) {
    lines.push(
      [""],
      ["Untracked files:", "Archivos sin seguimiento:"],
      [
        '  (use "git add <file>..." to include in what will be committed)',
        '(Usa "git add <file>..." para incluir estos archivos en el próximo commit.)',
      ],
      ...untracked.map((path): GitOutputLine => ["\t" + path]),
    );
  }
  if (!staged.length && unstaged.length) {
    lines.push(
      [""],
      [
        'no changes added to commit (use "git add" and/or "git commit -a")',
        'No hay cambios preparados para el commit. Usa "git add" y/o "git commit -a".',
      ],
    );
  } else if (!staged.length && untracked.length) {
    lines.push(
      [""],
      [
        'nothing added to commit but untracked files present (use "git add" to track)',
        'No hay cambios preparados y quedan archivos sin seguimiento. Usa "git add" para que Git los siga.',
      ],
    );
  } else if (staged.length) {
    lines.push([""]);
  } else if (!hasCommits) {
    lines.push(
      [""],
      [
        'nothing to commit (create/copy files and use "git add" to track)',
        'No hay nada que guardar. Crea o copia archivos y usa "git add" para que Git los siga.',
      ],
    );
  } else {
    lines.push([
      "nothing to commit, working tree clean",
      "No hay nada que guardar. Tu carpeta de trabajo está limpia.",
    ]);
  }
  return lines;
}

export function commitSubject(message: string) {
  return message
    .trim()
    .split(/\r?\n\s*\r?\n/, 1)[0]
    .replace(/\s+/g, " ");
}

const spanishDate = new Intl.DateTimeFormat("es-MX", {
  timeZone: "UTC",
  dateStyle: "full",
  timeStyle: "medium",
  hourCycle: "h23",
});

function formatGitDate({
  timestamp,
  timezoneOffset,
}: ReadCommitResult["commit"]["author"]): GitOutputLine {
  const date = new Date((timestamp - 60 * timezoneOffset) * 1000);
  const [weekday, day, month, year, time] = date.toUTCString().split(" ");
  const minutes = Math.abs(timezoneOffset);
  const offset =
    (timezoneOffset > 0 ? "-" : "+") +
    String(Math.floor(minutes / 60)).padStart(2, "0") +
    String(minutes % 60).padStart(2, "0");
  return [
    "Date:   " +
      [weekday.slice(0, -1), month, Number(day), time, year, offset].join(" "),
    "Fecha: " + spanishDate.format(date) + " " + offset,
  ];
}

export function formatLog(
  history: ReadCommitResult[],
  branch: string,
  oneline: boolean,
): GitOutputLine[] {
  const lines: GitOutputLine[] = [];
  for (const [index, { oid, commit }] of history.entries()) {
    const decoration = index === 0 ? " (HEAD -> " + branch + ")" : "";
    const translatedDecoration =
      index === 0 ? " (HEAD apunta a " + branch + ")" : "";
    if (oneline) {
      const shortOid = oid.slice(0, 7);
      const subject = commitSubject(commit.message);
      lines.push([
        shortOid + decoration + " " + subject,
        "Commit " + shortOid + translatedDecoration + ": " + subject,
      ]);
      continue;
    }

    if (index > 0) lines.push([""]);
    const author = commit.author.name + " <" + commit.author.email + ">";
    lines.push(
      [
        "commit " + oid + decoration,
        "Identificador del commit: " + oid + translatedDecoration,
      ],
      ["Author: " + author, "Autor: " + author],
      formatGitDate(commit.author),
      [""],
      ...commit.message
        .trimEnd()
        .split(/\r?\n/)
        .map((line): GitOutputLine => ["    " + line]),
    );
  }
  return lines;
}

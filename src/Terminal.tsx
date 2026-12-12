import { useId, useState, type FormEvent } from "react";
import type { TerminalResult } from "./gitSimulator";

export default function Terminal() {
  const titleId = useId();
  const [command, setCommand] = useState("");
  const [result, setResult] = useState<TerminalResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const submittedCommand = command.trim();
    if (!submittedCommand || isRunning) return;

    setIsRunning(true);
    try {
      const { runGitCommand } = await import("./gitSimulator");
      setResult(await runGitCommand(submittedCommand));
    } catch {
      setResult({
        command: submittedCommand,
        output: [
          [
            "No se pudo cargar la terminal de práctica. Vuelve a intentar el comando.",
          ],
        ],
        isError: true,
      });
    } finally {
      setCommand("");
      setIsRunning(false);
    }
  }

  return (
    <section aria-labelledby={titleId} className="mt-6">
      <h4 id={titleId} className="mb-2 font-semibold">
        Terminal de práctica
      </h4>

      <div
        data-theme="dark"
        className="mockup-code terminal-colors w-full min-w-0 border border-base-300 bg-base-200 text-base-content"
      >
        <div aria-live="polite">
          {result && (
            <>
              <pre
                data-prefix="$"
                className={
                  result.isError ? "mt-2 text-error" : "mt-2 text-success"
                }
              >
                {result.command}
              </pre>
              {result.output.length > 0 && (
                <div className="mt-2">
                  {result.output.map(([line, translation], index) => (
                    <div key={index}>
                      <pre
                        className="terminal-output px-4 empty:h-4"
                        lang={translation ? "en" : undefined}
                        aria-hidden={line === "" || undefined}
                      >
                        {line}
                      </pre>
                      {translation && (
                        <p
                          lang="es"
                          className="px-4 pb-1 text-[10px] wrap-break-word text-base-content/75"
                        >
                          {translation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <form onSubmit={handleSubmit} aria-busy={isRunning} className="mt-2">
          <pre
            data-prefix="$"
            className="grid grid-cols-[auto_minmax(0,1fr)] items-center pr-4"
          >
            <input
              aria-label="Comando de Git"
              className="input input-sm w-full min-w-0 font-mono focus-visible:outline-primary-content"
              placeholder="Escribe un comando"
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              readOnly={isRunning}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </pre>
        </form>
      </div>
    </section>
  );
}

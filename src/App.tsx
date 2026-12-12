import { useEffect, useRef, useState } from "react";
import Terminal from "./Terminal";

const modules = [
  {
    id: "primeros-pasos",
    title: "PRIMEROS PASOS",
    lessons: [
      {
        id: "home",
        title: "Bienvenido",
        explanation:
          "Git guarda un historial de tu proyecto. Piensa en una lista de compras en un archivo llamado README.md. Si guardas una versión cada vez que la actualizas, puedes ver cuándo agregaste algo. En los retos practicarás en una terminal, un espacio donde escribes instrucciones para Git.",
        example: {
          caption: "Dos versiones de la misma lista",
          before: { label: "Primera versión", text: "Leche" },
          action: "Guardas otra versión",
          after: { label: "Segunda versión", text: "Leche y pan" },
        },
        challenge: "",
      },
      {
        id: "init",
        title: "Inicia un repositorio",
        explanation:
          "Imagina que tu lista está en la carpeta Proyecto. Con git init, esa carpeta se convierte en un repositorio, el lugar donde Git puede guardar tu historial. «Initialized empty Git repository» confirma que el repositorio quedó listo.",
        example: {
          caption: "De carpeta a repositorio",
          before: { label: "Carpeta Proyecto", text: "Contiene README.md" },
          action: "git init",
          command: true,
          after: { label: "Repositorio Proyecto", text: "Listo para usar Git" },
        },
        challenge: "Escribe el comando que inicia un repositorio.",
      },
    ],
  },
  {
    id: "cambios-en-git",
    title: "CAMBIOS EN GIT",
    lessons: [
      {
        id: "status",
        title: "Revisa los cambios",
        explanation:
          "Con git status le preguntas a Git qué cambió en tu carpeta. Al empezar, README.md aparece bajo «Untracked files». Eso significa que Git encontró el archivo y aún no lo sigue.",
        example: {
          caption: "Lo que te muestra el estado del repositorio",
          before: { label: "En tu carpeta", text: "README.md" },
          action: "git status",
          command: true,
          after: { label: "Untracked files", text: "README.md" },
        },
        challenge: "Escribe el comando que muestra el estado del repositorio.",
      },
      {
        id: "add",
        title: "Prepara un archivo",
        explanation:
          "Con git add README.md preparas el archivo para la próxima versión. Cuando el comando funciona, Git vuelve al símbolo $ en silencio. Escribe git status para ver el archivo bajo «Changes to be committed».",
        example: {
          caption: "Cómo eliges qué incluir en la próxima versión",
          before: { label: "Archivo nuevo", text: "README.md" },
          action: "git add README.md",
          command: true,
          after: {
            label: "Archivo preparado",
            text: "README.md listo para guardar",
          },
        },
        challenge: "Prepara el archivo README.md.",
      },
    ],
  },
];

const firstLessonId = `lesson-${modules[0].lessons[0].id}`;

export default function App() {
  const [activeLessonId, setActiveLessonId] = useState(firstLessonId);
  const [progress, setProgress] = useState(0);
  const sidebarRef = useRef<HTMLElement>(null);
  const courseRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sidebar = sidebarRef.current;
    const course = courseRef.current;
    if (!sidebar || !course) return;

    const sections = Array.from(
      course.querySelectorAll<HTMLElement>(".course-lesson"),
    );
    let frame: number | undefined;

    function updateProgress() {
      frame = undefined;
      const readingLine =
        parseFloat(getComputedStyle(sections[0]).scrollMarginTop) + 16;
      const activeSection = sections.findLast(
        (section) => section.getBoundingClientRect().top <= readingLine,
      );

      const page = document.documentElement;
      const scrollDistance = page.scrollHeight - page.clientHeight;
      const scrollY = Math.max(0, window.scrollY);
      const percentage =
        scrollDistance - scrollY <= 1
          ? 100
          : Math.floor((scrollY / scrollDistance) * 100);

      setActiveLessonId(activeSection?.id ?? firstLessonId);
      setProgress(percentage);
    }

    function scheduleUpdate() {
      frame ??= requestAnimationFrame(updateProgress);
    }

    const updateHeader = () => {
      course.style.setProperty(
        "--course-header-height",
        `${sidebar.offsetHeight}px`,
      );
      scheduleUpdate();
    };

    updateHeader();
    const initialSection = sections.find(
      (section) => `#${section.id}` === window.location.hash,
    );
    initialSection?.scrollIntoView({ behavior: "instant" });

    const resizeObserver = new ResizeObserver(updateHeader);
    resizeObserver.observe(sidebar);
    resizeObserver.observe(course);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="grid min-h-screen bg-base-200 text-base-content md:grid-cols-[16rem_minmax(0,1fr)]">
      <aside
        ref={sidebarRef}
        className="border-b border-base-300 bg-base-100 max-md:sticky max-md:top-0 max-md:z-10 md:border-r md:border-b-0"
      >
        <div className="p-3 md:sticky md:top-0 md:max-h-dvh md:overflow-y-auto md:p-4">
          <h1 className="text-center font-heading text-xl md:mt-25 md:mb-10 md:text-3xl">
            Git Para Todos!
          </h1>

          <div className="mt-2 mb-2 md:mb-6">
            <div className="flex justify-between gap-2 text-xs">
              <label htmlFor="course-progress">Avance de lectura</label>
              <span aria-hidden="true">{progress}%</span>
            </div>
            <progress
              id="course-progress"
              className="progress progress-primary block w-full"
              value={progress}
              max={100}
            />
          </div>

          <nav aria-label="Módulos del curso">
            <ol className="grid grid-cols-2 gap-x-2 md:grid-cols-1 md:gap-5">
              {modules.map((module, index) => (
                <li key={module.id} className="min-w-0">
                  <div className="mb-1 text-xs font-semibold md:mb-2 md:text-sm">
                    {index + 1}. {module.title}
                  </div>
                  <ul className="grid gap-1 border-s border-base-300 ps-1 md:ps-2">
                    {module.lessons.map((lesson) => {
                      const sectionId = `lesson-${lesson.id}`;
                      const isActive = sectionId === activeLessonId;

                      return (
                        <li key={lesson.id}>
                          <a
                            href={`#${sectionId}`}
                            className={`btn h-auto min-h-8 w-full justify-start px-2 py-1 text-left text-xs whitespace-normal md:min-h-10 md:px-4 md:text-sm ${
                              isActive ? "btn-primary" : "btn-ghost"
                            }`}
                            aria-current={isActive ? "location" : undefined}
                          >
                            {lesson.title}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </aside>

      <main
        ref={courseRef}
        className="course min-w-0 space-y-6 p-4 md:space-y-8 md:pt-8 md:px-[max(2rem,calc((100%_-_54rem)/2))]"
      >
        {modules.map((module, index) => (
          <section
            key={module.id}
            aria-labelledby={`module-${module.id}`}
            className="course-module space-y-6 md:space-y-8"
          >
            {module.lessons.map((lesson, lessonIndex) => (
              <div
                key={lesson.id}
                id={`lesson-${lesson.id}`}
                tabIndex={-1}
                className="course-lesson"
              >
                {lessonIndex === 0 && (
                  <h2
                    id={`module-${module.id}`}
                    className="mb-3 text-xl font-bold md:text-2xl"
                  >
                    {index + 1}. {module.title}
                  </h2>
                )}
                <article
                  aria-labelledby={`title-${lesson.id}`}
                  className="card border border-base-300 bg-base-100 shadow-sm"
                >
                  <div className="card-body">
                    <h3 id={`title-${lesson.id}`} className="card-title">
                      {lesson.title}
                    </h3>
                    <p>{lesson.explanation}</p>
                    <figure className="lesson-example @container my-3 block border border-base-300 bg-base-200 p-3 sm:p-4">
                      <figcaption className="mb-3 text-sm font-semibold">
                        {lesson.example.caption}
                      </figcaption>
                      <div className="grid items-stretch gap-2 @min-[31rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                        <div className="border border-base-300 bg-base-100 px-3 py-2.5">
                          <div className="text-sm font-semibold">
                            {lesson.example.before.label}
                          </div>
                          <div>{lesson.example.before.text}</div>
                        </div>
                        <div className="flex items-center justify-center gap-2 text-center text-sm">
                          {lesson.example.command ? (
                            <code className="border border-primary/35 bg-primary/10 px-2 py-1 text-primary-content">
                              {lesson.example.action}
                            </code>
                          ) : (
                            <span>{lesson.example.action}</span>
                          )}
                          <span
                            aria-hidden="true"
                            className="text-lg text-primary-content"
                          >
                            <span className="@min-[31rem]:hidden">↓</span>
                            <span className="hidden @min-[31rem]:inline">
                              →
                            </span>
                          </span>
                        </div>
                        <div className="border border-primary/35 bg-primary/10 px-3 py-2.5">
                          <div className="text-sm font-semibold">
                            {lesson.example.after.label}
                          </div>
                          <div>{lesson.example.after.text}</div>
                        </div>
                      </div>
                    </figure>
                    {lesson.challenge && (
                      <>
                        <h4 className="mt-3 font-semibold">Tu reto</h4>
                        <p>{lesson.challenge}</p>
                        <Terminal />
                      </>
                    )}
                  </div>
                </article>
              </div>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
